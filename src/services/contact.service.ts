import axios from 'axios';
import { api } from './api';
import {
  ApiResponse,
  ContactApiResponse,
  ContactErrorKind,
  ContactFieldError,
  ContactRequest,
} from '../types';

export interface ContactServiceResult {
  message: string;
  sentAt: string;
}

export class ContactApiError extends Error {
  public readonly status?: number;
  public readonly kind: ContactErrorKind;
  public readonly fieldErrors: ContactFieldError[];

  constructor(
    message: string,
    options: {
      status?: number;
      kind: ContactErrorKind;
      fieldErrors?: ContactFieldError[];
    }
  ) {
    super(message);
    this.name = 'ContactApiError';
    this.status = options.status;
    this.kind = options.kind;
    this.fieldErrors = options.fieldErrors ?? [];
  }
}

function isContactFieldErrorArray(value: unknown): value is ContactFieldError[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as { field?: unknown }).field === 'string' &&
        typeof (item as { message?: unknown }).message === 'string'
    )
  );
}

function normalizeContactError(error: unknown): ContactApiError {
  if (error instanceof ContactApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const body = error.response?.data as Partial<ApiResponse> | undefined;
    const fieldErrors = isContactFieldErrorArray(body?.errors) ? body.errors : [];

    if (!error.response) {
      return new ContactApiError(
        'Não foi possível conectar ao servidor. Verifique sua conexão com a internet e tente novamente.',
        { kind: 'network' }
      );
    }

    if (status === 422) {
      const hasFieldErrors = fieldErrors.length > 0;
      return new ContactApiError(
        hasFieldErrors
          ? 'Revise os campos destacados abaixo e tente novamente.'
          : body?.message || 'Dados inválidos. Revise os campos e tente novamente.',
        { status, kind: 'validation', fieldErrors }
      );
    }

    if (status === 429) {
      return new ContactApiError(
        body?.message ||
          'Muitas mensagens enviadas em um curto período. Aguarde alguns minutos e tente novamente.',
        { status, kind: 'rate_limit', fieldErrors }
      );
    }

    if (status === 503) {
      return new ContactApiError(
        body?.message ||
          'Serviço de e-mail temporariamente indisponível. Tente novamente mais tarde.',
        { status, kind: 'unavailable', fieldErrors }
      );
    }

    if (status && status >= 500) {
      return new ContactApiError(
        body?.message ||
          'Não foi possível enviar sua mensagem no momento. Tente novamente mais tarde.',
        { status, kind: 'server', fieldErrors }
      );
    }

    return new ContactApiError(
      body?.message || 'Não foi possível enviar sua mensagem. Tente novamente.',
      { status, kind: 'unknown', fieldErrors }
    );
  }

  return new ContactApiError(
    'Não foi possível enviar sua mensagem no momento. Tente novamente mais tarde.',
    { kind: 'unknown' }
  );
}

/**
 * Sends a public contact message to POST /api/v1/contact using the shared Axios client.
 */
export const contactService = {
  async sendMessage(input: ContactRequest): Promise<ContactServiceResult> {
    const payload: ContactRequest = {
      name: input.name.trim(),
      email: input.email.trim(),
      message: input.message.trim(),
    };

    try {
      const response = await api.post<ContactApiResponse>('/contact', payload, {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      });

      const isHttpOk = response.status >= 200 && response.status < 300;
      const body = response.data;

      if (!isHttpOk || !body || body.success !== true || body.data?.sent !== true) {
        throw new ContactApiError(
          body?.message || 'Não foi possível confirmar o envio da sua mensagem. Tente novamente.',
          {
            status: response.status,
            kind: 'server',
            fieldErrors: isContactFieldErrorArray(body?.errors) ? body.errors : [],
          }
        );
      }

      return {
        message: body.message || 'Mensagem enviada com sucesso! Em breve entraremos em contato.',
        sentAt: body.data.sentAt,
      };
    } catch (error) {
      throw normalizeContactError(error);
    }
  },
};
