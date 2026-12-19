import React, { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Loader2, Mail, Send, X } from 'lucide-react';
import { contactService, ContactApiError } from '../../services/contact.service';
import { CONTACT_FIELD_LIMITS, ContactFieldName } from '../../types';

const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'O nome é obrigatório')
    .min(
      CONTACT_FIELD_LIMITS.name.min,
      `O nome deve ter no mínimo ${CONTACT_FIELD_LIMITS.name.min} caracteres`
    )
    .max(
      CONTACT_FIELD_LIMITS.name.max,
      `O nome deve ter no máximo ${CONTACT_FIELD_LIMITS.name.max} caracteres`
    ),
  email: z
    .string()
    .trim()
    .min(1, 'O e-mail é obrigatório')
    .max(
      CONTACT_FIELD_LIMITS.email.max,
      `O e-mail deve ter no máximo ${CONTACT_FIELD_LIMITS.email.max} caracteres`
    )
    .email('Informe um endereço de e-mail válido'),
  message: z
    .string()
    .trim()
    .min(1, 'A mensagem é obrigatória')
    .min(
      CONTACT_FIELD_LIMITS.message.min,
      `A mensagem deve ter no mínimo ${CONTACT_FIELD_LIMITS.message.min} caracteres`
    )
    .max(
      CONTACT_FIELD_LIMITS.message.max,
      `A mensagem deve ter no máximo ${CONTACT_FIELD_LIMITS.message.max} caracteres`
    ),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

const VALID_CONTACT_FIELDS = new Set<ContactFieldName>(['name', 'email', 'message']);

function isContactFieldName(field: string): field is ContactFieldName {
  return VALID_CONTACT_FIELDS.has(field as ContactFieldName);
}

const DEFAULT_VALUES: ContactFormValues = {
  name: '',
  email: '',
  message: '',
};

const BASE_INPUT_CLASS =
  'w-full rounded-xl border bg-white px-3.5 py-2.5 text-xs sm:text-sm text-[#2B221B] placeholder-[#A39284] outline-none transition-all disabled:opacity-65 disabled:cursor-not-allowed';

const NORMAL_INPUT_BORDER_CLASS =
  'border-[#DDCFC0] focus:border-[#8C6D46] focus:ring-2 focus:ring-[#8C6D46]/20';

const ERROR_INPUT_BORDER_CLASS =
  'border-[#C84B31] focus:border-[#C84B31] focus:ring-2 focus:ring-[#C84B31]/15';

export const StoreContactForm: React.FC = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    watch,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: DEFAULT_VALUES,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const messageValue = watch('message') ?? '';
  const messageLength = messageValue.length;
  const isMessageOverLimit = messageLength > CONTACT_FIELD_LIMITS.message.max;

  const onSubmit = async (values: ContactFormValues) => {
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    setIsSubmitting(true);
    setSuccessMessage(null);
    setFormError(null);

    try {
      const result = await contactService.sendMessage({
        name: values.name.trim(),
        email: values.email.trim(),
        message: values.message.trim(),
      });

      reset(DEFAULT_VALUES);
      setSuccessMessage(result.message);
    } catch (error) {
      if (error instanceof ContactApiError) {
        let mappedCount = 0;
        let firstInvalidField: ContactFieldName | null = null;
        const unmappedMessages: string[] = [];

        if (error.kind === 'validation' && error.fieldErrors.length > 0) {
          for (const fieldError of error.fieldErrors) {
            if (isContactFieldName(fieldError.field)) {
              setError(fieldError.field, {
                type: 'server',
                message: fieldError.message,
              });
              if (!firstInvalidField) {
                firstInvalidField = fieldError.field;
              }
              mappedCount += 1;
            } else {
              unmappedMessages.push(fieldError.message);
            }
          }

          if (firstInvalidField) {
            setFocus(firstInvalidField);
          }
        }

        if (mappedCount === 0) {
          setFormError(error.message);
        } else if (unmappedMessages.length > 0) {
          setFormError(unmappedMessages.join(' '));
        }
      } else {
        setFormError(
          'Não foi possível enviar sua mensagem no momento. Tente novamente mais tarde.'
        );
      }
    } finally {
      inFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const clearBannerOnEdit = () => {
    if (formError) {
      setFormError(null);
    }
  };

  const nameField = register('name', { onChange: clearBannerOnEdit });
  const emailField = register('email', { onChange: clearBannerOnEdit });
  const messageField = register('message', { onChange: clearBannerOnEdit });

  return (
    <section
      aria-labelledby="contact-form-heading"
      className="bg-[#FAF8F5] border border-[#E5DDD2] rounded-3xl p-6 sm:p-9 mb-12 shadow-sm overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Coluna Esquerda — Informações */}
        <div className="lg:col-span-5 space-y-3 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-black tracking-wider uppercase text-[#7A5B35] bg-white px-3 py-1 rounded-full border border-[#E5DDD2] shadow-sm">
            <Mail className="w-3.5 h-3.5 text-[#8C6D46] shrink-0" aria-hidden="true" />
            <span>Atendimento &amp; Contato</span>
          </div>

          <h2
            id="contact-form-heading"
            className="font-black text-xl sm:text-2xl text-[#1e192c] tracking-tight leading-tight"
          >
            Envie uma mensagem direta para a nossa equipe
          </h2>

          <p className="text-xs sm:text-sm text-[#6C5B4E] leading-relaxed max-w-sm">
            Dúvidas sobre os materiais para recortar, sugestões de novos temas ou suporte? Preencha os campos e fale com a gente por e-mail.
          </p>

          <div className="pt-2 text-[11px] sm:text-xs text-[#8C7A6B] flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full bg-[#10b981] shrink-0"
              aria-hidden="true"
            />
            <span>Canal direto com o e-mail oficial da empresa</span>
          </div>
        </div>

        {/* Coluna Direita — Formulário */}
        <div className="lg:col-span-7 min-w-0">
          {successMessage && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 flex items-start gap-3 bg-[#F0F7F2] border border-[#CCE3D2] rounded-2xl p-4 text-[#1E4D2B]"
            >
              <CheckCircle2
                className="w-5 h-5 text-[#2E7D46] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="flex-1 text-xs sm:text-sm font-semibold leading-relaxed">
                {successMessage}
              </p>
              <button
                type="button"
                onClick={() => setSuccessMessage(null)}
                aria-label="Fechar mensagem de confirmação"
                className="text-[#3E6D4B] hover:text-[#1E4D2B] p-1 rounded-lg hover:bg-[#DCECE0] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              aria-live="assertive"
              className="mb-4 flex items-start gap-3 bg-[#FDF2F0] border border-[#F2C6BC] rounded-2xl p-4 text-[#8A2C1B]"
            >
              <AlertCircle
                className="w-5 h-5 text-[#C84B31] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="flex-1 text-xs sm:text-sm font-semibold leading-relaxed">
                {formError}
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            aria-busy={isSubmitting}
            className="space-y-3.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="min-w-0">
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-extrabold text-[#4A3B2C] mb-1.5"
                >
                  Seu Nome
                </label>
                <input
                  id="contact-name"
                  type="text"
                  autoComplete="name"
                  disabled={isSubmitting}
                  placeholder="Digite seu nome completo"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'contact-name-error' : undefined}
                  className={`${BASE_INPUT_CLASS} ${
                    errors.name ? ERROR_INPUT_BORDER_CLASS : NORMAL_INPUT_BORDER_CLASS
                  }`}
                  {...nameField}
                />
                {errors.name && (
                  <p
                    id="contact-name-error"
                    role="alert"
                    className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#B43C24]"
                  >
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-extrabold text-[#4A3B2C] mb-1.5"
                >
                  Seu E-mail
                </label>
                <input
                  id="contact-email"
                  type="email"
                  autoComplete="email"
                  disabled={isSubmitting}
                  placeholder="seuemail@exemplo.com"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'contact-email-error' : undefined}
                  className={`${BASE_INPUT_CLASS} ${
                    errors.email ? ERROR_INPUT_BORDER_CLASS : NORMAL_INPUT_BORDER_CLASS
                  }`}
                  {...emailField}
                />
                {errors.email && (
                  <p
                    id="contact-email-error"
                    role="alert"
                    className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#B43C24]"
                  >
                    {errors.email.message}
                  </p>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-extrabold text-[#4A3B2C]"
                >
                  Mensagem ou Dúvida
                </label>
                <span
                  aria-live="polite"
                  className={`text-[10px] sm:text-[11px] font-semibold tabular-nums ${
                    isMessageOverLimit ? 'text-[#B43C24]' : 'text-[#8C7A6B]'
                  }`}
                >
                  {messageLength}/{CONTACT_FIELD_LIMITS.message.max}
                </span>
              </div>
              <textarea
                id="contact-message"
                rows={3}
                disabled={isSubmitting}
                placeholder="Escreva aqui o que você gostaria de nos dizer..."
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? 'contact-message-error' : undefined}
                className={`${BASE_INPUT_CLASS} resize-none ${
                  errors.message ? ERROR_INPUT_BORDER_CLASS : NORMAL_INPUT_BORDER_CLASS
                }`}
                {...messageField}
              />
              {errors.message && (
                <p
                  id="contact-message-error"
                  role="alert"
                  className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#B43C24]"
                >
                  {errors.message.message}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-[10px] sm:text-[11px] text-[#8C7A6B] leading-snug">
                * Campos para envio direto ao e-mail de atendimento da empresa.
              </span>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#2B221B] hover:bg-[#1C1510] active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm shadow-sm hover:shadow-md transition-all cursor-pointer shrink-0 disabled:opacity-75 disabled:cursor-not-allowed disabled:hover:bg-[#2B221B] disabled:hover:shadow-sm disabled:active:scale-100"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                    <span>Enviando...</span>
                  </>
                ) : (
                  <>
                    <span>Enviar Mensagem</span>
                    <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
