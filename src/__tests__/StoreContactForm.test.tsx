import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders, AxiosResponse } from 'axios';
import { api } from '../services/api';
import { StoreContactForm } from '../components/storefront/StoreContactForm';
import { StoreFooter } from '../components/storefront/StoreFooter';

function makeAxiosResponse<T>(data: T, status = 200): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: {},
    config: { headers: new AxiosHeaders() },
  };
}

function makeAxiosHttpError(status: number, data: unknown): AxiosError {
  const response = makeAxiosResponse(data, status);
  return new AxiosError(
    `Request failed with status code ${status}`,
    'ERR_BAD_RESPONSE',
    response.config,
    {},
    response
  );
}

describe('StoreContactForm & contactService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renderiza estado inicial com campos vazios, botão habilitado e contador zerado', () => {
    render(<StoreContactForm />);

    expect(screen.getByText(/Atendimento & Contato/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Envie uma mensagem direta para a nossa equipe/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Canal direto com o e-mail oficial da empresa/i)).toBeInTheDocument();

    const nameInput = screen.getByLabelText('Seu Nome') as HTMLInputElement;
    const emailInput = screen.getByLabelText('Seu E-mail') as HTMLInputElement;
    const messageInput = screen.getByLabelText('Mensagem ou Dúvida') as HTMLTextAreaElement;
    const submitBtn = screen.getByRole('button', { name: /Enviar Mensagem/i });

    expect(nameInput.value).toBe('');
    expect(emailInput.value).toBe('');
    expect(messageInput.value).toBe('');
    expect(submitBtn).toBeEnabled();
    expect(screen.getByText('0/2000')).toBeInTheDocument();
  });

  it('valida campos obrigatórios e ignora espaços em branco antes de enviar', async () => {
    const user = userEvent.setup();
    const postSpy = vi.spyOn(api, 'post');

    render(<StoreContactForm />);

    await user.type(screen.getByLabelText('Seu Nome'), '   ');
    await user.type(screen.getByLabelText('Seu E-mail'), '   ');
    await user.type(screen.getByLabelText('Mensagem ou Dúvida'), '   ');
    await user.click(screen.getByRole('button', { name: /Enviar Mensagem/i }));

    expect(await screen.findByText('O nome é obrigatório')).toBeInTheDocument();
    expect(screen.getByText('O e-mail é obrigatório')).toBeInTheDocument();
    expect(screen.getByText('A mensagem é obrigatória')).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('valida tamanhos mínimos, máximos e formato de e-mail', async () => {
    const user = userEvent.setup();
    const postSpy = vi.spyOn(api, 'post');

    render(<StoreContactForm />);

    await user.type(screen.getByLabelText('Seu Nome'), 'A');
    await user.type(screen.getByLabelText('Seu E-mail'), 'email-invalido');
    await user.type(screen.getByLabelText('Mensagem ou Dúvida'), 'Oi');
    await user.click(screen.getByRole('button', { name: /Enviar Mensagem/i }));

    expect(await screen.findByText('O nome deve ter no mínimo 2 caracteres')).toBeInTheDocument();
    expect(screen.getByText('Informe um endereço de e-mail válido')).toBeInTheDocument();
    expect(screen.getByText('A mensagem deve ter no mínimo 5 caracteres')).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();

    // Testa limites máximos
    const nameInput = screen.getByLabelText('Seu Nome') as HTMLInputElement;
    const emailInput = screen.getByLabelText('Seu E-mail') as HTMLInputElement;
    const messageInput = screen.getByLabelText('Mensagem ou Dúvida') as HTMLTextAreaElement;

    await user.clear(nameInput);
    await user.paste('N'.repeat(121));
    await user.clear(emailInput);
    await user.paste(`${'a'.repeat(245)}@exemplo.com`);
    await user.clear(messageInput);
    await user.paste('M'.repeat(2001));
    await user.click(screen.getByRole('button', { name: /Enviar Mensagem/i }));

    expect(await screen.findByText('O nome deve ter no máximo 120 caracteres')).toBeInTheDocument();
    expect(screen.getByText('O e-mail deve ter no máximo 254 caracteres')).toBeInTheDocument();
    expect(screen.getByText('A mensagem deve ter no máximo 2000 caracteres')).toBeInTheDocument();
    expect(screen.getByText('2001/2000')).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it('envia payload exato com trim, mostra estado de carregamento, previne múltiplos envios e limpa campos no sucesso', async () => {
    const user = userEvent.setup();
    let resolveRequest!: (value: AxiosResponse) => void;
    const pendingPromise = new Promise<AxiosResponse>((resolve) => {
      resolveRequest = resolve;
    });

    const postSpy = vi.spyOn(api, 'post').mockReturnValue(pendingPromise);

    render(<StoreContactForm />);

    const nameInput = screen.getByLabelText('Seu Nome') as HTMLInputElement;
    const emailInput = screen.getByLabelText('Seu E-mail') as HTMLInputElement;
    const messageInput = screen.getByLabelText('Mensagem ou Dúvida') as HTMLTextAreaElement;

    await user.type(nameInput, '  João da Silva  ');
    await user.type(emailInput, '  joao@email.com  ');
    await user.type(messageInput, '  Gostaria de tirar uma dúvida sobre um produto.  ');

    const submitBtn = screen.getByRole('button', { name: /Enviar Mensagem/i });
    await user.click(submitBtn);

    // Estado durante envio
    const loadingBtn = await screen.findByRole('button', { name: /Enviando.../i });
    expect(loadingBtn).toBeDisabled();
    expect(nameInput).toBeDisabled();
    expect(emailInput).toBeDisabled();
    expect(messageInput).toBeDisabled();

    // Tenta clicar novamente durante requisição em andamento
    await user.click(loadingBtn);
    expect(postSpy).toHaveBeenCalledTimes(1);

    // Verifica URL, payload exato (sem propriedades adicionais) e headers
    expect(postSpy).toHaveBeenCalledWith(
      '/contact',
      {
        name: 'João da Silva',
        email: 'joao@email.com',
        message: 'Gostaria de tirar uma dúvida sobre um produto.',
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      }
    );

    // Conclui envio com resposta real do backend
    resolveRequest(
      makeAxiosResponse(
        {
          success: true,
          message: 'Mensagem enviada com sucesso! Em breve entraremos em contato.',
          data: {
            sent: true,
            sentAt: '2026-12-19T20:54:51.000Z',
          },
          meta: null,
        },
        200
      )
    );

    expect(
      await screen.findByText('Mensagem enviada com sucesso! Em breve entraremos em contato.')
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(nameInput.value).toBe('');
      expect(emailInput.value).toBe('');
      expect(messageInput.value).toBe('');
      expect(screen.getByRole('button', { name: /Enviar Mensagem/i })).toBeEnabled();
      expect(screen.getByText('0/2000')).toBeInTheDocument();
    });
  });

  it('não simula sucesso quando HTTP 200 retorna data.sent !== true', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'post').mockResolvedValue(
      makeAxiosResponse(
        {
          success: true,
          message: 'Resposta incompleta',
          data: { sent: false, sentAt: '' },
          meta: null,
        },
        200
      )
    );

    render(<StoreContactForm />);

    const nameInput = screen.getByLabelText('Seu Nome') as HTMLInputElement;
    const emailInput = screen.getByLabelText('Seu E-mail') as HTMLInputElement;
    const messageInput = screen.getByLabelText('Mensagem ou Dúvida') as HTMLTextAreaElement;

    await user.type(nameInput, 'Maria Souza');
    await user.type(emailInput, 'maria@email.com');
    await user.type(messageInput, 'Tenho uma dúvida importante.');
    await user.click(screen.getByRole('button', { name: /Enviar Mensagem/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Resposta incompleta');
    expect(nameInput.value).toBe('Maria Souza');
    expect(emailInput.value).toBe('maria@email.com');
    expect(messageInput.value).toBe('Tenho uma dúvida importante.');
  });

  it('mapeia erros de validação HTTP 422 diretamente nos campos e preserva os dados', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'post').mockRejectedValue(
      makeAxiosHttpError(422, {
        success: false,
        message: 'Erro de validaÃ§Ã£o dos dados de entrada',
        errors: [
          { field: 'name', message: 'Nome recusado pelo servidor' },
          { field: 'email', message: 'E-mail recusado pelo servidor' },
          { field: 'message', message: 'Mensagem recusada pelo servidor' },
        ],
      })
    );

    render(<StoreContactForm />);

    const nameInput = screen.getByLabelText('Seu Nome') as HTMLInputElement;
    const emailInput = screen.getByLabelText('Seu E-mail') as HTMLInputElement;
    const messageInput = screen.getByLabelText('Mensagem ou Dúvida') as HTMLTextAreaElement;

    await user.type(nameInput, 'Carlos Teste');
    await user.type(emailInput, 'carlos@email.com');
    await user.type(messageInput, 'Mensagem de teste para validação.');
    await user.click(screen.getByRole('button', { name: /Enviar Mensagem/i }));

    expect(await screen.findByText('Nome recusado pelo servidor')).toBeInTheDocument();
    expect(screen.getByText('E-mail recusado pelo servidor')).toBeInTheDocument();
    expect(screen.getByText('Mensagem recusada pelo servidor')).toBeInTheDocument();

    expect(nameInput.value).toBe('Carlos Teste');
    expect(emailInput.value).toBe('carlos@email.com');
    expect(messageInput.value).toBe('Mensagem de teste para validação.');
  });

  it('trata HTTP 429, 503, 500 e falha de rede preservando os campos preenchidos', async () => {
    const scenarios = [
      {
        error: makeAxiosHttpError(429, {
          success: false,
          message: 'Muitas mensagens enviadas deste IP. Aguarde alguns minutos e tente novamente.',
          errors: [],
        }),
        expected: 'Muitas mensagens enviadas deste IP. Aguarde alguns minutos e tente novamente.',
      },
      {
        error: makeAxiosHttpError(503, {
          success: false,
          message: 'Serviço de e-mail temporariamente indisponível. Tente novamente mais tarde.',
          errors: [],
        }),
        expected: 'Serviço de e-mail temporariamente indisponível. Tente novamente mais tarde.',
      },
      {
        error: makeAxiosHttpError(500, {
          success: false,
          message: 'Não foi possível enviar sua mensagem no momento. Tente novamente mais tarde.',
          errors: [],
        }),
        expected: 'Não foi possível enviar sua mensagem no momento. Tente novamente mais tarde.',
      },
      {
        error: new AxiosError('Network Error', 'ERR_NETWORK'),
        expected:
          'Não foi possível conectar ao servidor. Verifique sua conexão com a internet e tente novamente.',
      },
    ];

    for (const scenario of scenarios) {
      const user = userEvent.setup();
      vi.spyOn(api, 'post').mockRejectedValueOnce(scenario.error);

      const { unmount } = render(<StoreContactForm />);

      const nameInput = screen.getByLabelText('Seu Nome') as HTMLInputElement;
      const emailInput = screen.getByLabelText('Seu E-mail') as HTMLInputElement;
      const messageInput = screen.getByLabelText('Mensagem ou Dúvida') as HTMLTextAreaElement;

      await user.type(nameInput, 'Ana Clara');
      await user.type(emailInput, 'ana@email.com');
      await user.type(messageInput, 'Quero saber mais sobre os kits.');
      await user.click(screen.getByRole('button', { name: /Enviar Mensagem/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent(scenario.expected);
      expect(nameInput.value).toBe('Ana Clara');
      expect(emailInput.value).toBe('ana@email.com');
      expect(messageInput.value).toBe('Quero saber mais sobre os kits.');

      unmount();
    }
  });

  it('mantém funcionalidades existentes do StoreFooter ao lado do formulário de contato', async () => {
    const user = userEvent.setup();
    render(<StoreFooter />);

    expect(
      screen.getByRole('heading', { name: /Envie uma mensagem direta para a nossa equipe/i })
    ).toBeInTheDocument();
    expect(screen.getByText('© 2026 Meu Mundo de Recortes')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Instagram/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Condições de uso' }));
    expect(await screen.findByText('Condições de Uso')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Entendi e Fechar' }));
    expect(screen.queryByText('Condições de Uso')).not.toBeInTheDocument();
  });
});
