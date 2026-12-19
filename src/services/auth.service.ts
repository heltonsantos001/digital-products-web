import axios from 'axios';
import { api, setAccessToken, setRefreshToken, clearAuthTokens } from './api';
import { ApiResponse, ApiValidationError, AuthSession, AdminUser } from '../types';

export type PasswordRecoveryErrorKind =
  | 'invalid_token'
  | 'validation'
  | 'rate_limit'
  | 'server'
  | 'network'
  | 'unknown';

export interface PasswordRecoveryResult {
  message: string;
}

export class PasswordRecoveryApiError extends Error {
  public readonly status?: number;
  public readonly kind: PasswordRecoveryErrorKind;
  public readonly errors: ApiValidationError[];

  constructor(
    message: string,
    options: {
      status?: number;
      kind: PasswordRecoveryErrorKind;
      errors?: ApiValidationError[];
    }
  ) {
    super(message);
    this.name = 'PasswordRecoveryApiError';
    this.status = options.status;
    this.kind = options.kind;
    this.errors = options.errors ?? [];
  }
}

const PUBLIC_JSON_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
};

function isValidationErrorArray(value: unknown): value is ApiValidationError[] {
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

function normalizePasswordRecoveryError(
  error: unknown,
  context: 'forgot' | 'reset'
): PasswordRecoveryApiError {
  if (error instanceof PasswordRecoveryApiError) {
    return error;
  }

  const fallbackServerMessage =
    context === 'forgot'
      ? 'O serviço está temporariamente indisponível. Tente novamente em alguns instantes.'
      : 'Não foi possível redefinir sua senha no momento. Tente novamente em alguns instantes.';

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const body = error.response?.data as Partial<ApiResponse<null>> | undefined;
    const errors = isValidationErrorArray(body?.errors) ? body.errors : [];

    if (!error.response) {
      return new PasswordRecoveryApiError(
        'Não foi possível conectar ao servidor. Verifique sua conexão com a internet e tente novamente.',
        { kind: 'network' }
      );
    }

    if (status === 400 && context === 'reset') {
      return new PasswordRecoveryApiError(
        body?.message ||
          'Este link de recuperação é inválido, expirou ou já foi utilizado. Solicite um novo link.',
        { status, kind: 'invalid_token', errors }
      );
    }

    if (status === 422) {
      return new PasswordRecoveryApiError(
        errors.length > 0
          ? 'Revise os campos destacados e tente novamente.'
          : 'Os dados informados são inválidos. Revise e tente novamente.',
        { status, kind: 'validation', errors }
      );
    }

    if (status === 429) {
      return new PasswordRecoveryApiError(
        body?.message ||
          'Muitas tentativas realizadas. Aguarde alguns minutos antes de tentar novamente.',
        { status, kind: 'rate_limit', errors }
      );
    }

    if (status && status >= 500) {
      return new PasswordRecoveryApiError(fallbackServerMessage, {
        status,
        kind: 'server',
        errors,
      });
    }

    return new PasswordRecoveryApiError(
      body?.message || fallbackServerMessage,
      { status, kind: 'unknown', errors }
    );
  }

  return new PasswordRecoveryApiError(fallbackServerMessage, { kind: 'unknown' });
}

export function clearLocalAuthSession(): void {
  clearAuthTokens();
  window.dispatchEvent(new Event('auth:unauthorized'));
}

export const authService = {
  async login(email: string, password: string): Promise<AuthSession> {
    const response = await api.post<ApiResponse<AuthSession>>('/auth/login', {
      email,
      password,
    });
    const session = response.data.data;
    setAccessToken(session.accessToken);
    setRefreshToken(session.refreshToken);
    sessionStorage.setItem('dpa_user', JSON.stringify(session.admin));
    return session;
  },

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem('dpa_refresh_token');
    try {
      await api.post<ApiResponse<null>>('/auth/logout', { refreshToken });
    } catch {
      // Ignora falha de rede ao deslogar
    } finally {
      clearAuthTokens();
    }
  },

  async getMe(): Promise<AdminUser> {
    const response = await api.get<ApiResponse<AdminUser>>('/auth/me');
    const admin = response.data.data;
    sessionStorage.setItem('dpa_user', JSON.stringify(admin));
    return admin;
  },

  async forgotPassword(email: string): Promise<PasswordRecoveryResult> {
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const response = await api.post<ApiResponse<null>>(
        '/auth/forgot-password',
        { email: normalizedEmail },
        { headers: PUBLIC_JSON_HEADERS }
      );

      const body = response.data;
      if (response.status !== 200 || !body || body.success !== true) {
        throw new PasswordRecoveryApiError(
          'O serviço está temporariamente indisponível. Tente novamente em alguns instantes.',
          {
            status: response.status,
            kind: 'server',
            errors: isValidationErrorArray(body?.errors) ? body.errors : [],
          }
        );
      }

      return {
        message:
          body.message ||
          'Se o e-mail estiver cadastrado, as instruções foram enviadas',
      };
    } catch (error) {
      throw normalizePasswordRecoveryError(error, 'forgot');
    }
  },

  async resetPassword(token: string, password: string): Promise<PasswordRecoveryResult> {
    const trimmedToken = token.trim();

    try {
      const response = await api.post<ApiResponse<null>>(
        '/auth/reset-password',
        {
          token: trimmedToken,
          password,
        },
        { headers: PUBLIC_JSON_HEADERS }
      );

      const body = response.data;
      if (response.status !== 200 || !body || body.success !== true) {
        throw new PasswordRecoveryApiError(
          'Não foi possível redefinir sua senha no momento. Tente novamente em alguns instantes.',
          {
            status: response.status,
            kind: 'server',
            errors: isValidationErrorArray(body?.errors) ? body.errors : [],
          }
        );
      }

      clearLocalAuthSession();

      return {
        message:
          body.message ||
          'Senha redefinida com sucesso. Faça login com suas novas credenciais',
      };
    } catch (error) {
      throw normalizePasswordRecoveryError(error, 'reset');
    }
  },

  getStoredUser(): AdminUser | null {
    const stored = sessionStorage.getItem('dpa_user');
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  }
};
