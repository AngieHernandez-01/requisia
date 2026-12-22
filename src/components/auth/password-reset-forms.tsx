'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { BrandLogo } from '../ui/brand-logo.tsx';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

function EyeIcon({ visible }: { readonly visible: boolean }) {
  if (visible) {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function ForgotPasswordForm() {
  const { pending, error, errorRef, mutate } = useFormMutation();
  const [sentMessage, setSentMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    await mutate<{ ok: boolean; message?: string }>({
      url: '/api/auth/forgot-password',
      method: 'POST',
      body: { email: data.get('email') },
      fallbackError: 'No se pudo enviar el enlace de recuperación.',
      onSuccess: (result) => {
        setSentMessage(
          result?.message ||
            'Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu contraseña.',
        );
      },
    });
  }

  return (
    <section className="auth-card auth-single-card" aria-labelledby="forgot-heading">
      <header className="auth-header">
        <BrandLogo size={34} />
        <h1 id="forgot-heading">Recuperar contraseña</h1>
        <p className="muted">
          Ingresa tu correo y te enviaremos un enlace válido por 30 minutos para elegir una nueva contraseña.
        </p>
      </header>

      {sentMessage ? (
        <div className="auth-status-box" role="status">
          <p>{sentMessage}</p>
          <p className="muted">Revisa también tu carpeta de correo no deseado (spam).</p>
        </div>
      ) : (
        <form className="auth-form-fields" onSubmit={submit}>
          <div className="auth-field">
            <label htmlFor="forgot-email">Correo electrónico</label>
            <input
              id="forgot-email"
              type="email"
              name="email"
              required
              maxLength={160}
              autoComplete="email"
              placeholder="nombre@correo.com"
            />
          </div>

          <FormError error={error} errorRef={errorRef} id="forgot-error" />

          <div className="auth-submit-wrap">
            <SubmitButton pending={pending} label="Enviar enlace" pendingLabel="Enviando…" />
          </div>
        </form>
      )}

      <p className="auth-switch">
        <Link href="/login">Volver a iniciar sesión</Link>
      </p>
    </section>
  );
}

export function ResetPasswordForm({ token }: { readonly token: string }) {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError('');
    const data = new FormData(event.currentTarget);
    const newPassword = String(data.get('newPassword') ?? '');
    const confirmPassword = String(data.get('confirmPassword') ?? '');

    if (newPassword !== confirmPassword) {
      setLocalError('Las contraseñas no coinciden.');
      return;
    }

    await mutate({
      url: '/api/auth/reset-password',
      method: 'POST',
      body: { token, newPassword },
      fallbackError: 'No se pudo restablecer la contraseña.',
      toastMessage: 'Contraseña actualizada. Ahora inicia sesión.',
      keepPendingOnSuccess: true,
      onSuccess: () => {
        router.push('/login');
        router.refresh();
      },
    });
  }

  return (
    <section className="auth-card auth-single-card" aria-labelledby="reset-heading">
      <header className="auth-header">
        <BrandLogo size={34} />
        <h1 id="reset-heading">Nueva contraseña</h1>
        <p className="muted">Elige una contraseña segura de al menos 8 caracteres.</p>
      </header>

      {!token ? (
        <div className="auth-status-box" role="alert">
          <p>Este enlace de recuperación no es válido o está incompleto.</p>
          <p className="muted">
            <Link href="/forgot-password">Solicita un enlace nuevo aquí</Link>.
          </p>
        </div>
      ) : (
        <form className="auth-form-fields" onSubmit={submit}>
          <div className="auth-field">
            <label htmlFor="reset-password">Nueva contraseña</label>
            <div className="auth-password-wrap">
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                name="newPassword"
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                aria-pressed={showPassword}
              >
                <EyeIcon visible={showPassword} />
              </button>
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="reset-password-confirm">Confirmar nueva contraseña</label>
            <input
              id="reset-password-confirm"
              type={showPassword ? 'text' : 'password'}
              name="confirmPassword"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="Repite tu nueva contraseña"
            />
          </div>

          {localError && <p className="form-error" role="alert">{localError}</p>}
          <FormError error={error} errorRef={errorRef} id="reset-error" />

          <div className="auth-submit-wrap">
            <SubmitButton pending={pending} label="Guardar contraseña" pendingLabel="Guardando…" />
          </div>
        </form>
      )}

      <p className="auth-switch">
        <Link href="/login">Volver a iniciar sesión</Link>
      </p>
    </section>
  );
}
