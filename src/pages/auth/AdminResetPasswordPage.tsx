import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authService, PasswordRecoveryApiError } from '../../services/auth.service';
import {
  Lock,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Link2Off,
} from 'lucide-react';

const MIN_TOKEN_LENGTH = 10;

const resetSchema = z
  .object({
    password: z
      .string()
      .min(15, 'A nova senha deve ter no mínimo 15 caracteres')
      .max(128, 'A nova senha deve ter no máximo 128 caracteres')
      .refine((value) => value.trim().length > 0, {
        message: 'A nova senha não pode conter apenas espaços',
      }),
    confirmPassword: z.string().min(1, 'Confirme a nova senha'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem',
    path: ['confirmPassword'],
  });

type ResetData = z.infer<typeof resetSchema>;

export const AdminResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const hasValidTokenParam = token.length >= MIN_TOKEN_LENGTH;

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [invalidTokenError, setInvalidTokenError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const submittingRef = useRef(false);
  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ResetData>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    setErrorMsg(null);
    setInvalidTokenError(null);
    setSuccess(false);
    setSuccessMsg('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    reset({ password: '', confirmPassword: '' });
  }, [token, reset]);

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current);
      }
    };
  }, []);

  const onSubmit = async (data: ResetData) => {
    if (submittingRef.current || success) return;

    if (!hasValidTokenParam) {
      setInvalidTokenError(
        'O link de recuperação é inválido ou está incompleto. Solicite um novo link.'
      );
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setErrorMsg(null);

    try {
      const result = await authService.resetPassword(token, data.password);
      reset({ password: '', confirmPassword: '' });
      setShowPassword(false);
      setShowConfirmPassword(false);
      setErrorMsg(null);
      setInvalidTokenError(null);
      setSuccessMsg(result.message);
      setSuccess(true);

      redirectTimeoutRef.current = setTimeout(() => {
        navigate('/admin/login', { replace: true });
      }, 2500);
    } catch (err) {
      if (err instanceof PasswordRecoveryApiError) {
        if (err.kind === 'invalid_token') {
          setInvalidTokenError(err.message);
        } else if (err.kind === 'validation' && err.errors.length > 0) {
          let hasPasswordError = false;
          let hasTokenError = false;
          const tokenMessages: string[] = [];
          const unmappedMessages: string[] = [];

          for (const fieldError of err.errors) {
            if (fieldError.field === 'password') {
              setError('password', {
                type: 'server',
                message: fieldError.message,
              });
              hasPasswordError = true;
            } else if (fieldError.field === 'token') {
              hasTokenError = true;
              tokenMessages.push(fieldError.message);
            } else if (fieldError.message) {
              unmappedMessages.push(fieldError.message);
            }
          }

          if (hasTokenError && !hasPasswordError) {
            setInvalidTokenError(
              tokenMessages.join(' ') ||
                'O link de recuperação é inválido ou está incompleto. Solicite um novo link.'
            );
          } else {
            const messages = [...tokenMessages, ...unmappedMessages];
            if (messages.length > 0) {
              setErrorMsg(messages.join(' '));
            } else if (!hasPasswordError) {
              setErrorMsg(err.message);
            }
          }
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg(
          'Não foi possível redefinir sua senha no momento. Tente novamente em alguns instantes.'
        );
      }
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const tokenProblemMessage =
    invalidTokenError ||
    (!hasValidTokenParam
      ? 'O link de recuperação é inválido ou está incompleto. Solicite um novo link para redefinir sua senha.'
      : null);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-brand-pink-light text-brand-pink flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-brand-navy">Redefinir Senha</h1>
          <p className="text-xs text-slate-500 font-semibold">
            {success
              ? 'Sua senha foi atualizada com sucesso'
              : tokenProblemMessage
                ? 'Não foi possível validar o link informado'
                : 'Defina uma nova senha para acessar o painel administrativo'}
          </p>
        </div>

        {errorMsg && !success && !tokenProblemMessage && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {success ? (
          <div
            role="status"
            className="p-6 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-3"
          >
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <h3 className="font-extrabold text-sm text-emerald-900">
              Senha Alterada com Sucesso!
            </h3>
            <p className="text-xs text-emerald-800 font-medium leading-relaxed">
              {successMsg}
            </p>
            <p className="text-xs text-emerald-700 font-medium">
              Redirecionando para a tela de login em alguns instantes...
            </p>
            <Link
              to="/admin/login"
              replace
              className="inline-block mt-2 text-xs font-bold text-brand-navy underline"
            >
              Fazer login agora
            </Link>
          </div>
        ) : tokenProblemMessage ? (
          <div
            role="alert"
            className="p-6 bg-rose-50 rounded-2xl border border-rose-200 text-center space-y-4"
          >
            <Link2Off className="w-8 h-8 text-rose-600 mx-auto" />
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-sm text-rose-900">
                Link inválido ou expirado
              </h3>
              <p className="text-xs text-rose-800 font-medium leading-relaxed">
                {tokenProblemMessage}
              </p>
            </div>
            <Link
              to="/admin/forgot-password"
              className="candy-button inline-flex items-center justify-center w-full bg-brand-yellow hover:bg-brand-yellow-hover text-brand-navy font-black text-sm py-3 rounded-full transition-all"
            >
              Solicitar novo link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="reset-password"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Nova Senha (mínimo 15 caracteres)
              </label>
              <div className="relative">
                <input
                  id="reset-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  disabled={loading}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'reset-password-error' : undefined}
                  {...register('password')}
                  placeholder="••••••••"
                  className="w-full px-4 pr-11 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-pink/50 text-sm font-semibold disabled:bg-slate-50 disabled:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-brand-navy transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p
                  id="reset-password-error"
                  role="alert"
                  className="text-rose-600 text-xs font-bold mt-1"
                >
                  {errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Confirmar Nova Senha
              </label>
              <div className="relative">
                <input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  disabled={loading}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? 'reset-confirm-password-error' : undefined
                  }
                  {...register('confirmPassword')}
                  placeholder="••••••••"
                  className="w-full px-4 pr-11 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-pink/50 text-sm font-semibold disabled:bg-slate-50 disabled:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? 'Ocultar confirmação de senha'
                      : 'Mostrar confirmação de senha'
                  }
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-brand-navy transition-colors"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p
                  id="reset-confirm-password-error"
                  role="alert"
                  className="text-rose-600 text-xs font-bold mt-1"
                >
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="candy-button w-full bg-brand-yellow hover:bg-brand-yellow-hover text-brand-navy font-black text-sm py-3.5 rounded-full flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Atualizando senha...</span>
                </>
              ) : (
                <span>Atualizar Senha</span>
              )}
            </button>
          </form>
        )}

        <div className="text-center pt-2">
          <Link
            to="/admin/login"
            replace
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-navy transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao login</span>
          </Link>
        </div>

      </div>
    </div>
  );
};
