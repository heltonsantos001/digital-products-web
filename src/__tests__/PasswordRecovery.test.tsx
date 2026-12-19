import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  AxiosError,
  AxiosHeaders,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { api, setAccessToken, setRefreshToken, clearAuthTokens } from '../services/api';
import { authService } from '../services/auth.service';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { AdminForgotPasswordPage } from '../pages/auth/AdminForgotPasswordPage';
import { AdminResetPasswordPage } from '../pages/auth/AdminResetPasswordPage';
import { AppRoutes } from '../routes/AppRoutes';

const VALID_HEX_TOKEN = 'a'.repeat(64);

function makeAxiosResponse<T>(data: T, status = 200): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: {},
    config: { headers: new AxiosHeaders() },
  };
}

function makeAxiosHttpError(
  status: number,
  data: unknown,
  url = '/auth/reset-password'
): AxiosError {
  const config = {
    url,
    headers: new AxiosHeaders(),
  } as InternalAxiosRequestConfig;
  const response: AxiosResponse = {
    data,
    status,
    statusText: 'Error',
    headers: {},
    config,
  };
  return new AxiosError(
    `Request failed with status code ${status}`,
    'ERR_BAD_RESPONSE',
    config,
    {},
    response
  );
}

const AuthStatusProbe: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  return (
    <div data-testid="auth-probe">
      {isAuthenticated ? `authenticated:${user?.email}` : 'unauthenticated'}
    </div>
  );
};

describe('Admin Password Recovery Flow', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAuthTokens();
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    clearAuthTokens();
  });

  describe('API interceptor (public recovery endpoints)', () => {
    it('não envia Authorization em /auth/forgot-password e /auth/reset-password mesmo com sessão ativa', async () => {
      setAccessToken('stale-access-token');
      setRefreshToken('stale-refresh-token');

      const originalAdapter = api.defaults.adapter;
      const capturedConfigs: InternalAxiosRequestConfig[] = [];

      api.defaults.adapter = async (config) => {
        capturedConfigs.push(config);
        return makeAxiosResponse(
          {
            success: true,
            message: 'OK',
            data: null,
            meta: null,
          },
          200
        );
      };

      try {
        await authService.forgotPassword('  Admin@Exemplo.COM  ');
        await authService.resetPassword(`  ${VALID_HEX_TOKEN}  `, 'NovaSenhaForte@2026');

        expect(capturedConfigs).toHaveLength(2);

        const forgotConfig = capturedConfigs[0];
        expect(forgotConfig.url).toBe('/auth/forgot-password');
        expect(JSON.parse(forgotConfig.data as string)).toEqual({
          email: 'admin@exemplo.com',
        });
        expect(forgotConfig.headers.get('Authorization')).toBeUndefined();
        expect(forgotConfig.headers.get('Content-Type')).toBe('application/json');
        expect(forgotConfig.headers.get('Accept')).toBe('application/json');

        const resetConfig = capturedConfigs[1];
        expect(resetConfig.url).toBe('/auth/reset-password');
        expect(JSON.parse(resetConfig.data as string)).toEqual({
          token: VALID_HEX_TOKEN,
          password: 'NovaSenhaForte@2026',
        });
        expect(resetConfig.headers.get('Authorization')).toBeUndefined();
        expect(resetConfig.headers.get('Content-Type')).toBe('application/json');
        expect(resetConfig.headers.get('Accept')).toBe('application/json');
      } finally {
        api.defaults.adapter = originalAdapter;
      }
    });

    it('não tenta renovar token (/auth/refresh) quando endpoints públicos de recuperação retornam 401', async () => {
      setAccessToken('old-access-token');
      setRefreshToken('old-refresh-token');

      const originalAdapter = api.defaults.adapter;
      const calledUrls: string[] = [];

      api.defaults.adapter = async (config) => {
        calledUrls.push(config.url ?? '');
        throw makeAxiosHttpError(
          401,
          { success: false, message: 'Unauthorized', errors: [] },
          config.url
        );
      };

      try {
        await expect(authService.forgotPassword('admin@exemplo.com')).rejects.toThrow();
        await expect(
          authService.resetPassword(VALID_HEX_TOKEN, 'NovaSenhaForte@2026')
        ).rejects.toThrow();

        expect(calledUrls).toEqual(['/auth/forgot-password', '/auth/reset-password']);
        expect(calledUrls).not.toContain('/auth/refresh');
      } finally {
        api.defaults.adapter = originalAdapter;
      }
    });
  });

  describe('AdminForgotPasswordPage', () => {
    it('valida e-mail vazio e inválido sem disparar requisição', async () => {
      const user = userEvent.setup();
      const postSpy = vi.spyOn(api, 'post');

      render(
        <MemoryRouter initialEntries={['/admin/forgot-password']}>
          <AdminForgotPasswordPage />
        </MemoryRouter>
      );

      await user.click(screen.getByRole('button', { name: /Enviar Instruções/i }));
      expect(await screen.findByText('Informe seu e-mail')).toBeInTheDocument();
      expect(postSpy).not.toHaveBeenCalled();

      const emailInput = screen.getByLabelText('E-mail Cadastrado');
      await user.type(emailInput, 'email-invalido');
      await user.click(screen.getByRole('button', { name: /Enviar Instruções/i }));
      expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument();
      expect(postSpy).not.toHaveBeenCalled();
    });

    it('envia e-mail normalizado, bloqueia cliques duplicados e exibe mensagem 200 com orientação de spam', async () => {
      const user = userEvent.setup();
      let resolveRequest!: (value: AxiosResponse) => void;
      const pending = new Promise<AxiosResponse>((resolve) => {
        resolveRequest = resolve;
      });
      const postSpy = vi.spyOn(api, 'post').mockReturnValue(pending);

      render(
        <MemoryRouter initialEntries={['/admin/forgot-password']}>
          <AdminForgotPasswordPage />
        </MemoryRouter>
      );

      const emailInput = screen.getByLabelText('E-mail Cadastrado') as HTMLInputElement;
      await user.type(emailInput, '  ADMIN@Exemplo.COM  ');
      await user.click(screen.getByRole('button', { name: /Enviar Instruções/i }));

      const loadingBtn = await screen.findByRole('button', { name: /Enviando.../i });
      expect(loadingBtn).toBeDisabled();
      expect(emailInput).toBeDisabled();
      await user.click(loadingBtn);
      expect(postSpy).toHaveBeenCalledTimes(1);

      expect(postSpy).toHaveBeenCalledWith(
        '/auth/forgot-password',
        { email: 'admin@exemplo.com' },
        {
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
        }
      );

      resolveRequest(
        makeAxiosResponse({
          success: true,
          message: 'Se o e-mail estiver cadastrado, as instruções foram enviadas',
          data: null,
          meta: null,
        })
      );

      expect(
        await screen.findByText(
          'Se o e-mail estiver cadastrado, as instruções foram enviadas'
        )
      ).toBeInTheDocument();
      expect(screen.getByText(/caixa de entrada/i)).toBeInTheDocument();
      expect(screen.getByText(/pasta de spam/i)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Enviar Instruções/i })).not.toBeInTheDocument();
    });

    it('mapeia erro HTTP 422 no campo de e-mail e preserva o valor preenchido', async () => {
      const user = userEvent.setup();
      vi.spyOn(api, 'post').mockRejectedValueOnce(
        makeAxiosHttpError(
          422,
          {
            success: false,
            message: 'Erro de validaÃ§Ã£o',
            errors: [{ field: 'email', message: 'E-mail inválido' }],
          },
          '/auth/forgot-password'
        )
      );

      render(
        <MemoryRouter initialEntries={['/admin/forgot-password']}>
          <AdminForgotPasswordPage />
        </MemoryRouter>
      );

      const emailInput = screen.getByLabelText('E-mail Cadastrado') as HTMLInputElement;
      await user.type(emailInput, 'admin@exemplo.com');
      await user.click(screen.getByRole('button', { name: /Enviar Instruções/i }));

      expect(await screen.findByText('E-mail inválido')).toBeInTheDocument();
      expect(emailInput.value).toBe('admin@exemplo.com');
    });

    it('trata HTTP 429 e HTTP 500 preservando o e-mail preenchido', async () => {
      const scenarios = [
        {
          error: makeAxiosHttpError(
            429,
            {
              success: false,
              message:
                'Muitas tentativas de autenticação. Tente novamente em alguns minutos.',
              errors: [],
            },
            '/auth/forgot-password'
          ),
          expected: 'Muitas tentativas de autenticação. Tente novamente em alguns minutos.',
        },
        {
          error: makeAxiosHttpError(
            500,
            {
              success: false,
              message: 'Internal database error stack',
              errors: [],
            },
            '/auth/forgot-password'
          ),
          expected:
            'O serviço está temporariamente indisponível. Tente novamente em alguns instantes.',
        },
      ];

      for (const scenario of scenarios) {
        const user = userEvent.setup();
        vi.spyOn(api, 'post').mockRejectedValueOnce(scenario.error);

        const { unmount } = render(
          <MemoryRouter initialEntries={['/admin/forgot-password']}>
            <AdminForgotPasswordPage />
          </MemoryRouter>
        );

        const emailInput = screen.getByLabelText('E-mail Cadastrado') as HTMLInputElement;
        await user.type(emailInput, 'admin@exemplo.com');
        await user.click(screen.getByRole('button', { name: /Enviar Instruções/i }));

        expect(await screen.findByRole('alert')).toHaveTextContent(scenario.expected);
        expect(emailInput.value).toBe('admin@exemplo.com');
        unmount();
      }
    });
  });

  describe('AdminResetPasswordPage', () => {
    it('exibe mensagem de link inválido e oculta formulário quando token está ausente ou incompleto', () => {
      const getSpy = vi.spyOn(api, 'get');
      const postSpy = vi.spyOn(api, 'post');

      for (const path of ['/auth/reset-password', '/auth/reset-password?token=123456789']) {
        const { unmount } = render(
          <MemoryRouter initialEntries={[path]}>
            <AdminResetPasswordPage />
          </MemoryRouter>
        );

        expect(screen.getByText(/Link inválido ou expirado/i)).toBeInTheDocument();
        expect(
          screen.getByRole('link', { name: /Solicitar novo link/i })
        ).toHaveAttribute('href', '/admin/forgot-password');
        expect(screen.queryByLabelText(/Nova Senha/i)).not.toBeInTheDocument();
        expect(getSpy).not.toHaveBeenCalled();
        expect(postSpy).not.toHaveBeenCalled();
        unmount();
      }
    });

    it('não armazena nem registra o token no console ou storage ao abrir a página', () => {
      const consoleLogSpy = vi.spyOn(console, 'log');
      const consoleWarnSpy = vi.spyOn(console, 'warn');
      const consoleErrorSpy = vi.spyOn(console, 'error');
      const getSpy = vi.spyOn(api, 'get');

      render(
        <MemoryRouter initialEntries={[`/auth/reset-password?token=${VALID_HEX_TOKEN}`]}>
          <AdminResetPasswordPage />
        </MemoryRouter>
      );

      expect(screen.getByLabelText(/^Nova Senha/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Confirmar Nova Senha/i)).toBeInTheDocument();
      expect(getSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).not.toHaveBeenCalled();
      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
      expect(localStorage.length).toBe(0);
      expect(sessionStorage.length).toBe(0);
    });

    it('valida tamanho mínimo, máximo, apenas espaços e divergência de confirmação', async () => {
      const user = userEvent.setup();
      const postSpy = vi.spyOn(api, 'post');

      render(
        <MemoryRouter initialEntries={[`/auth/reset-password?token=${VALID_HEX_TOKEN}`]}>
          <AdminResetPasswordPage />
        </MemoryRouter>
      );

      const passwordInput = screen.getByLabelText(/^Nova Senha/i);
      const confirmInput = screen.getByLabelText(/Confirmar Nova Senha/i);
      const submitBtn = screen.getByRole('button', { name: /Atualizar Senha/i });

      // Menor que 15 caracteres
      await user.type(passwordInput, '12345678901234');
      await user.type(confirmInput, '12345678901234');
      await user.click(submitBtn);
      expect(
        await screen.findByText('A nova senha deve ter no mínimo 15 caracteres')
      ).toBeInTheDocument();

      // Maior que 128 caracteres
      await user.clear(passwordInput);
      await user.clear(confirmInput);
      const longPassword = 'A'.repeat(129);
      await user.click(passwordInput);
      await user.paste(longPassword);
      await user.click(confirmInput);
      await user.paste(longPassword);
      await user.click(submitBtn);
      expect(
        await screen.findByText('A nova senha deve ter no máximo 128 caracteres')
      ).toBeInTheDocument();

      // Apenas espaços
      await user.clear(passwordInput);
      await user.clear(confirmInput);
      await user.type(passwordInput, '               ');
      await user.type(confirmInput, '               ');
      await user.click(submitBtn);
      expect(
        await screen.findByText('A nova senha não pode conter apenas espaços')
      ).toBeInTheDocument();

      // Confirmação diferente
      await user.clear(passwordInput);
      await user.clear(confirmInput);
      await user.type(passwordInput, 'NovaSenhaForte@2026');
      await user.type(confirmInput, 'OutraSenhaForte@2026');
      await user.click(submitBtn);
      expect(await screen.findByText('As senhas não coincidem')).toBeInTheDocument();

      expect(postSpy).not.toHaveBeenCalled();
    });

    it('permite visualizar e ocultar os campos de senha', async () => {
      const user = userEvent.setup();

      render(
        <MemoryRouter initialEntries={[`/auth/reset-password?token=${VALID_HEX_TOKEN}`]}>
          <AdminResetPasswordPage />
        </MemoryRouter>
      );

      const passwordInput = screen.getByLabelText(/^Nova Senha/i) as HTMLInputElement;
      const confirmInput = screen.getByLabelText(/Confirmar Nova Senha/i) as HTMLInputElement;

      expect(passwordInput.type).toBe('password');
      expect(confirmInput.type).toBe('password');

      await user.click(screen.getByRole('button', { name: 'Mostrar senha' }));
      await user.click(screen.getByRole('button', { name: 'Mostrar confirmação de senha' }));

      expect(passwordInput.type).toBe('text');
      expect(confirmInput.type).toBe('text');

      await user.click(screen.getByRole('button', { name: 'Ocultar senha' }));
      await user.click(screen.getByRole('button', { name: 'Ocultar confirmação de senha' }));

      expect(passwordInput.type).toBe('password');
      expect(confirmInput.type).toBe('password');
    });

    it('envia exatamente { token, password }, limpa tokens e sessão no 200 e redireciona para /admin/login', async () => {
      const user = userEvent.setup();
      setAccessToken('old-access-token');
      setRefreshToken('old-refresh-token');
      sessionStorage.setItem(
        'dpa_user',
        JSON.stringify({
          id: 1,
          uuid: 'admin-uuid',
          name: 'Admin',
          email: 'admin@exemplo.com',
          is_super_admin: true,
          roles: ['super_admin'],
          permissions: [],
        })
      );

      vi.spyOn(api, 'get').mockResolvedValue(
        makeAxiosResponse({
          success: true,
          message: 'OK',
          data: {
            id: 1,
            uuid: 'admin-uuid',
            name: 'Admin',
            email: 'admin@exemplo.com',
            is_super_admin: true,
            roles: ['super_admin'],
            permissions: [],
          },
          meta: null,
        })
      );

      let resolvePost!: (value: AxiosResponse) => void;
      const pending = new Promise<AxiosResponse>((resolve) => {
        resolvePost = resolve;
      });
      const postSpy = vi.spyOn(api, 'post').mockReturnValue(pending);

      render(
        <AuthProvider>
          <AuthStatusProbe />
          <MemoryRouter initialEntries={[`/auth/reset-password?token=${VALID_HEX_TOKEN}`]}>
            <Routes>
              <Route path="/auth/reset-password" element={<AdminResetPasswordPage />} />
              <Route path="/admin/login" element={<div data-testid="login-screen">Login</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('auth-probe')).toHaveTextContent(
          'authenticated:admin@exemplo.com'
        );
      });

      const passwordInput = screen.getByLabelText(/^Nova Senha/i);
      const confirmInput = screen.getByLabelText(/Confirmar Nova Senha/i);

      await user.type(passwordInput, 'NovaSenhaForte@2026');
      await user.type(confirmInput, 'NovaSenhaForte@2026');
      await user.click(screen.getByRole('button', { name: /Atualizar Senha/i }));

      const loadingBtn = await screen.findByRole('button', { name: /Atualizando senha.../i });
      expect(loadingBtn).toBeDisabled();
      expect(passwordInput).toBeDisabled();
      expect(confirmInput).toBeDisabled();

      await user.click(loadingBtn);
      expect(postSpy).toHaveBeenCalledTimes(1);

      expect(postSpy).toHaveBeenCalledWith(
        '/auth/reset-password',
        {
          token: VALID_HEX_TOKEN,
          password: 'NovaSenhaForte@2026',
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
        }
      );

      await act(async () => {
        resolvePost(
          makeAxiosResponse({
            success: true,
            message: 'Senha redefinida com sucesso. Faça login com suas novas credenciais',
            data: null,
            meta: null,
          })
        );
      });

      expect(
        await screen.findByText(
          'Senha redefinida com sucesso. Faça login com suas novas credenciais'
        )
      ).toBeInTheDocument();

      // Sessão e tokens antigos limpos
      expect(sessionStorage.getItem('dpa_access_token')).toBeNull();
      expect(localStorage.getItem('dpa_refresh_token')).toBeNull();
      expect(sessionStorage.getItem('dpa_user')).toBeNull();
      expect(screen.getByTestId('auth-probe')).toHaveTextContent('unauthenticated');

      // Aguarda redirecionamento automático para login
      expect(await screen.findByTestId('login-screen', {}, { timeout: 4000 })).toBeInTheDocument();
    });

    it('trata HTTP 400 (token expirado ou já utilizado) oferecendo botão para solicitar novo link', async () => {
      for (const message of [
        'O token de recuperação expirou',
        'Este token de recuperação já foi utilizado',
      ]) {
        const user = userEvent.setup();
        vi.spyOn(api, 'post').mockRejectedValueOnce(
          makeAxiosHttpError(400, {
            success: false,
            message,
            errors: [],
          })
        );

        const { unmount } = render(
          <MemoryRouter initialEntries={[`/auth/reset-password?token=${VALID_HEX_TOKEN}`]}>
            <AdminResetPasswordPage />
          </MemoryRouter>
        );

        await user.type(screen.getByLabelText(/^Nova Senha/i), 'NovaSenhaForte@2026');
        await user.type(screen.getByLabelText(/Confirmar Nova Senha/i), 'NovaSenhaForte@2026');
        await user.click(screen.getByRole('button', { name: /Atualizar Senha/i }));

        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(
          screen.getByRole('link', { name: /Solicitar novo link/i })
        ).toHaveAttribute('href', '/admin/forgot-password');
        unmount();
      }
    });

    it('mapeia HTTP 422 (password e token) e trata HTTP 429 e HTTP 500 preservando campos', async () => {
      // 422 password
      {
        const user = userEvent.setup();
        vi.spyOn(api, 'post').mockRejectedValueOnce(
          makeAxiosHttpError(422, {
            success: false,
            message: 'Erro de validaÃ§Ã£o',
            errors: [{ field: 'password', message: 'Senha recusada pela API' }],
          })
        );

        const { unmount } = render(
          <MemoryRouter initialEntries={[`/auth/reset-password?token=${VALID_HEX_TOKEN}`]}>
            <AdminResetPasswordPage />
          </MemoryRouter>
        );

        const passwordInput = screen.getByLabelText(/^Nova Senha/i) as HTMLInputElement;
        await user.type(passwordInput, 'NovaSenhaForte@2026');
        await user.type(screen.getByLabelText(/Confirmar Nova Senha/i), 'NovaSenhaForte@2026');
        await user.click(screen.getByRole('button', { name: /Atualizar Senha/i }));

        expect(await screen.findByText('Senha recusada pela API')).toBeInTheDocument();
        expect(passwordInput.value).toBe('NovaSenhaForte@2026');
        unmount();
      }

      // 422 token
      {
        const user = userEvent.setup();
        vi.spyOn(api, 'post').mockRejectedValueOnce(
          makeAxiosHttpError(422, {
            success: false,
            message: 'Erro de validaÃ§Ã£o',
            errors: [{ field: 'token', message: 'Token de recuperação inválido' }],
          })
        );

        const { unmount } = render(
          <MemoryRouter initialEntries={[`/auth/reset-password?token=${VALID_HEX_TOKEN}`]}>
            <AdminResetPasswordPage />
          </MemoryRouter>
        );

        await user.type(screen.getByLabelText(/^Nova Senha/i), 'NovaSenhaForte@2026');
        await user.type(screen.getByLabelText(/Confirmar Nova Senha/i), 'NovaSenhaForte@2026');
        await user.click(screen.getByRole('button', { name: /Atualizar Senha/i }));

        expect(await screen.findByText('Token de recuperação inválido')).toBeInTheDocument();
        expect(
          screen.getByRole('link', { name: /Solicitar novo link/i })
        ).toHaveAttribute('href', '/admin/forgot-password');
        unmount();
      }

      // 429 and 500
      for (const scenario of [
        {
          status: 429,
          body: {
            success: false,
            message: 'Muitas tentativas de autenticação. Tente novamente em alguns minutos.',
            errors: [],
          },
          expected: 'Muitas tentativas de autenticação. Tente novamente em alguns minutos.',
        },
        {
          status: 500,
          body: { success: false, message: 'DB error', errors: [] },
          expected:
            'Não foi possível redefinir sua senha no momento. Tente novamente em alguns instantes.',
        },
      ]) {
        const user = userEvent.setup();
        vi.spyOn(api, 'post').mockRejectedValueOnce(
          makeAxiosHttpError(scenario.status, scenario.body)
        );

        const { unmount } = render(
          <MemoryRouter initialEntries={[`/auth/reset-password?token=${VALID_HEX_TOKEN}`]}>
            <AdminResetPasswordPage />
          </MemoryRouter>
        );

        const passwordInput = screen.getByLabelText(/^Nova Senha/i) as HTMLInputElement;
        await user.type(passwordInput, 'NovaSenhaForte@2026');
        await user.type(screen.getByLabelText(/Confirmar Nova Senha/i), 'NovaSenhaForte@2026');
        await user.click(screen.getByRole('button', { name: /Atualizar Senha/i }));

        expect(await screen.findByRole('alert')).toHaveTextContent(scenario.expected);
        expect(passwordInput.value).toBe('NovaSenhaForte@2026');
        unmount();
      }
    });
  });

  describe('React Router integration', () => {
    it('renderiza a página de redefinição em /auth/reset-password e mantém /admin/login funcionando', async () => {
      render(
        <AuthProvider>
          <MemoryRouter initialEntries={[`/auth/reset-password?token=${VALID_HEX_TOKEN}`]}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      );

      expect(
        await screen.findByRole('heading', { name: /Redefinir Senha/i })
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/^Nova Senha/i)).toBeInTheDocument();

      const user = userEvent.setup();
      await user.click(screen.getByRole('link', { name: /Voltar ao login/i }));

      expect(
        await screen.findByRole('heading', { name: /Painel Administrativo/i })
      ).toBeInTheDocument();
    });
  });
});
