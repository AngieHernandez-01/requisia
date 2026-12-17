'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent } from 'react';
import { BrandLogo } from '../ui/brand-logo.tsx';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Google OAuth aún no está configurado en .env (agrega GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET). Mientras tanto puedes usar correo y contraseña.',
  google_invalid_state: 'La sesión de verificación con Google expiró. Inténtalo nuevamente.',
  google_token_failed: 'No se pudo completar el acceso con Google. Verifica tus credenciales OAuth.',
  google_profile_failed: 'Google no devolvió el perfil de correo necesario para iniciar sesión.',
  google_error: 'Ocurrió un error al conectar con Google. Inténtalo nuevamente.',
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export function AuthForm({
  mode,
  googleConfigured,
  initialErrorCode,
}: {
  readonly mode: 'login' | 'register';
  readonly googleConfigured: boolean;
  readonly initialErrorCode?: string;
}) {
  const router = useRouter();
  const { pending, error, errorRef, mutate } = useFormMutation();
  const oauthError = initialErrorCode ? GOOGLE_ERROR_MESSAGES[initialErrorCode] ?? '' : '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const isRegister = mode === 'register';

    await mutate({
      url: isRegister ? '/api/auth/register' : '/api/auth/login',
      method: 'POST',
      body: isRegister
        ? { name: data.get('name'), email: data.get('email'), password: data.get('password') }
        : { email: data.get('email'), password: data.get('password') },
      fallbackError: isRegister ? 'No se pudo crear la cuenta.' : 'No se pudo iniciar sesión.',
      toastMessage: isRegister ? 'Cuenta creada. ¡Bienvenido a Requisia!' : 'Sesión iniciada.',
      keepPendingOnSuccess: true,
      onSuccess: () => {
        router.push('/');
        router.refresh();
      },
    });
  }

  return (
    <section className="auth-card" aria-labelledby="auth-heading">
      <div className="auth-header">
        <BrandLogo size={38} />
        <h1 id="auth-heading">{mode === 'register' ? 'Crea tu cuenta en Requisia' : 'Inicia sesión en Requisia'}</h1>
        <p className="muted">
          {mode === 'register'
            ? 'Guarda tus proyectos, requisitos y exportaciones en tu espacio privado.'
            : 'Accede a tus proyectos y especificaciones guardadas.'}
        </p>
      </div>

      <a
        href="/api/auth/google"
        className="secondary-button google-auth-button"
        title={googleConfigured ? 'Acceder con tu cuenta de Google' : 'Requiere GOOGLE_CLIENT_ID en .env'}
      >
        <GoogleIcon />
        <span>Continuar con Google</span>
      </a>

      <div className="auth-divider" role="separator">
        <span>o con tu correo</span>
      </div>

      {oauthError && <p className="form-error" role="alert">{oauthError}</p>}

      <form className="auth-form-fields" onSubmit={submit}>
        {mode === 'register' && (
          <label>
            <span>Nombre completo</span>
            <input
              type="text"
              name="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              placeholder="Ej. Angie Hernández"
            />
          </label>
        )}
        <label>
          <span>Correo electrónico</span>
          <input
            type="email"
            name="email"
            required
            maxLength={160}
            autoComplete="email"
            placeholder="tu@correo.com"
          />
        </label>
        <label>
          <span>Contraseña</span>
          <input
            type="password"
            name="password"
            required
            minLength={mode === 'register' ? 8 : 1}
            maxLength={128}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            placeholder={mode === 'register' ? 'Mínimo 8 caracteres' : '••••••••'}
          />
        </label>

        <FormError error={error} errorRef={errorRef} id="auth-error" />
        <SubmitButton
          pending={pending}
          label={mode === 'register' ? 'Crear cuenta' : 'Iniciar sesión'}
          pendingLabel={mode === 'register' ? 'Creando cuenta…' : 'Ingresando…'}
        />
      </form>

      <p className="auth-switch">
        {mode === 'register' ? (
          <>
            ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
          </>
        ) : (
          <>
            ¿Aún no tienes cuenta? <Link href="/register">Crea una gratis</Link>
          </>
        )}
      </p>
    </section>
  );
}
