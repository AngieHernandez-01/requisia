'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { BrandLogo } from '../ui/brand-logo.tsx';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Google OAuth aún no está configurado en .env. Puedes iniciar sesión con correo y contraseña.',
  google_invalid_state: 'La sesión de verificación con Google expiró. Inténtalo nuevamente.',
  google_token_failed: 'No se pudo completar el acceso con Google. Verifica tus credenciales OAuth.',
  google_profile_failed: 'Google no devolvió el perfil de correo necesario para iniciar sesión.',
  google_error: 'Ocurrió un error al conectar con Google. Inténtalo nuevamente.',
};

const SHOWCASE_PILLARS = [
  {
    title: 'Estándares internacionales',
    detail: 'Plantillas alineadas con ISO/IEC/IEEE 29148, IEEE 830, ISO 25010:2023 e IREB.',
  },
  {
    title: 'Trazabilidad de extremo a extremo',
    detail: 'Conecta fuentes, preguntas, requisitos, dependencias, riesgos y planos adjuntos.',
  },
  {
    title: 'Entregables listos para presentar',
    detail: 'Exporta tu especificación SRS y matriz RTM en PDF, Markdown y CSV.',
  },
] as const;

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

function EyeIcon({ visible }: { readonly visible: boolean }) {
  if (visible) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function CheckBadgeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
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
  const [showPassword, setShowPassword] = useState(false);
  const oauthError = initialErrorCode ? GOOGLE_ERROR_MESSAGES[initialErrorCode] ?? '' : '';
  const isRegister = mode === 'register';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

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
    <div className="auth-layout">
      <aside className="auth-showcase" aria-label="Acerca de Requisia">
        <div className="auth-showcase-top">
          <div className="auth-showcase-brand">
            <BrandLogo size={36} />
            <div>
              <span className="auth-showcase-name">Requisia</span>
              <span className="auth-showcase-tag">Ingeniería de requisitos</span>
            </div>
          </div>

          <h2 className="auth-showcase-headline">
            De ideas difusas a especificaciones SRS trazables y verificables.
          </h2>
          <p className="auth-showcase-copy">
            Organiza todo el análisis de tu proyecto en un solo espacio privado, guiado paso a paso y listo para entregar.
          </p>

          <ul className="auth-showcase-list">
            {SHOWCASE_PILLARS.map((item) => (
              <li key={item.title} className="auth-showcase-item">
                <span className="auth-showcase-check" aria-hidden="true">
                  <CheckBadgeIcon />
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="auth-showcase-footer">
          <span className="auth-showcase-pill">ISO/IEC/IEEE 29148</span>
          <span className="auth-showcase-pill">MoSCoW · RICE · RAG</span>
          <span className="auth-showcase-pill">Espacio privado</span>
        </div>
      </aside>

      <section className="auth-panel" aria-labelledby="auth-heading">
        <div className="auth-mobile-brand">
          <BrandLogo size={34} />
          <span>Requisia</span>
        </div>

        <nav className="auth-tabs" aria-label="Modo de acceso">
          <Link href="/login" className={`auth-tab${!isRegister ? ' is-active' : ''}`} aria-current={!isRegister ? 'page' : undefined}>
            Iniciar sesión
          </Link>
          <Link href="/register" className={`auth-tab${isRegister ? ' is-active' : ''}`} aria-current={isRegister ? 'page' : undefined}>
            Crear cuenta
          </Link>
        </nav>

        <div className="auth-header">
          <h1 id="auth-heading">{isRegister ? 'Crea tu cuenta gratis' : 'Bienvenido de nuevo'}</h1>
          <p className="muted">
            {isRegister
              ? 'Guarda tus proyectos, requisitos y exportaciones SRS en tu espacio privado.'
              : 'Ingresa para continuar con tus proyectos y especificaciones guardadas.'}
          </p>
        </div>

        {googleConfigured && (
          <>
            <a href="/api/auth/google" className="google-auth-button">
              <GoogleIcon />
              <span>Continuar con Google</span>
            </a>

            <div className="auth-divider" role="separator">
              <span>o continúa con tu correo</span>
            </div>
          </>
        )}

        {oauthError && <p className="form-error" role="alert">{oauthError}</p>}

        <form className="auth-form-fields" onSubmit={submit}>
          {isRegister && (
            <label className="auth-field">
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
          <label className="auth-field">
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
          <div className="auth-field">
            <label htmlFor="auth-password">Contraseña</label>
            <div className="auth-password-wrap">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                required
                minLength={isRegister ? 8 : 1}
                maxLength={128}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                placeholder={isRegister ? 'Mínimo 8 caracteres' : 'Ingresa tu contraseña'}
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
            {isRegister && (
              <span className="auth-field-hint">Usa al menos 8 caracteres para proteger tu cuenta.</span>
            )}
          </div>

          <FormError error={error} errorRef={errorRef} id="auth-error" />

          <div className="auth-submit-wrap">
            <SubmitButton
              pending={pending}
              label={isRegister ? 'Crear cuenta' : 'Iniciar sesión'}
              pendingLabel={isRegister ? 'Creando cuenta…' : 'Ingresando…'}
            />
          </div>
        </form>

        <p className="auth-security-note">
          Tus proyectos son privados y solo tú puedes acceder a ellos con tu cuenta.
        </p>
      </section>
    </div>
  );
}
