import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authService, PasswordRecoveryApiError } from '../../services/auth.service';
import { Mail, ArrowLeft, Loader2, CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';

const forgotSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail')
    .email('Informe um e-mail válido'),
});

type ForgotData = z.infer<typeof forgotSchema>;

export const AdminForgotPasswordPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ForgotData>({
    resolver: zodResolver(forgotSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (data: ForgotData) => {
    if (submittingRef.current || sent) return;

    submittingRef.current = true;
    setLoading(true);
    setErrorMsg(null);

    try {
      const normalizedEmail = data.email.trim().toLowerCase();
      const result = await authService.forgotPassword(normalizedEmail);
      setSuccessMsg(result.message);
      setSent(true);
    } catch (err) {
      if (err instanceof PasswordRecoveryApiError) {
        if (err.kind === 'validation' && err.errors.length > 0) {
          let hasEmailFieldError = false;
          const unmappedMessages: string[] = [];

          for (const fieldError of err.errors) {
            if (fieldError.field === 'email') {
              setError('email', {
                type: 'server',
                message: fieldError.message,
              });
              hasEmailFieldError = true;
            } else if (fieldError.message) {
              unmappedMessages.push(fieldError.message);
            }
          }

          if (unmappedMessages.length > 0) {
            setErrorMsg(unmappedMessages.join(' '));
          } else if (!hasEmailFieldError) {
            setErrorMsg(err.message);
          }
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg(
          'O serviço está temporariamente indisponível. Tente novamente em alguns instantes.'
        );
      }
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-brand-purple-light text-brand-purple flex items-center justify-center mx-auto">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-brand-navy">Recuperar Senha</h1>
          <p className="text-xs text-slate-500 font-semibold">
            Informe seu e-mail administrativo para solicitar as instruções de redefinição
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {sent ? (
          <div
            role="status"
            className="p-6 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-3"
          >
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <h3 className="font-extrabold text-sm text-emerald-900">Solicitação Processada</h3>
            <p className="text-xs text-emerald-800 font-semibold leading-relaxed">
              {successMsg}
            </p>
            <p className="text-xs text-emerald-700 font-medium leading-relaxed">
              Verifique sua caixa de entrada e também a pasta de spam ou lixo eletrônico.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                E-mail Cadastrado
              </label>
              <div className="relative">
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  disabled={loading}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'forgot-email-error' : undefined}
                  {...register('email')}
                  placeholder="admin@platform.com"
                  className="w-full px-4 pr-11 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-pink/50 text-sm font-semibold disabled:bg-slate-50 disabled:text-slate-500"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute right-4 top-3.5 pointer-events-none" />
              </div>
              {errors.email && (
                <p
                  id="forgot-email-error"
                  role="alert"
                  className="text-rose-600 text-xs font-bold mt-1"
                >
                  {errors.email.message}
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
                  <span>Enviando...</span>
                </>
              ) : (
                <span>Enviar Instruções</span>
              )}
            </button>
          </form>
        )}

        <div className="text-center pt-2">
          <Link
            to="/admin/login"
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
