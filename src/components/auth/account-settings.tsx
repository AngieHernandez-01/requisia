'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import type { AuthUserProfile } from '../../features/auth/session.ts';
import { FormError, SubmitButton } from '../ui/form-feedback.tsx';
import { showToast } from '../ui/toast.tsx';
import { useFormMutation } from '../ui/use-form-mutation.ts';

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

export function AccountSettings({ profile }: { readonly profile: AuthUserProfile }) {
  const router = useRouter();
  const [name, setName] = useState(profile.name);
  const [hasPassword, setHasPassword] = useState(profile.hasPassword);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [revokingAll, setRevokingAll] = useState(false);

  const nameMutation = useFormMutation();
  const passwordMutation = useFormMutation();

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await nameMutation.mutate({
      url: '/api/auth/me',
      method: 'PATCH',
      body: { name },
      fallbackError: 'No se pudo actualizar tu nombre.',
      toastMessage: 'Nombre actualizado.',
      onSuccess: () => {
        router.refresh();
      },
    });
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await passwordMutation.mutate({
      url: '/api/auth/password',
      method: 'POST',
      body: { currentPassword, newPassword },
      fallbackError: 'No se pudo actualizar la contraseña.',
      toastMessage: hasPassword ? 'Contraseña actualizada.' : 'Contraseña creada.',
      onSuccess: () => {
        setHasPassword(true);
        setCurrentPassword('');
        setNewPassword('');
        router.refresh();
      },
    });
  }

  async function logoutAllDevices() {
    setRevokingAll(true);
    try {
      const response = await fetch('/api/auth/logout-all', { method: 'POST' });
      if (response.ok) {
        showToast('Se cerraron todas las sesiones activas.');
        router.push('/login');
        router.refresh();
      } else {
        showToast('No se pudieron cerrar las sesiones.');
      }
    } finally {
      setRevokingAll(false);
    }
  }

  return (
    <div className="account-grid">
      <section className="account-card" aria-labelledby="account-profile-heading">
        <div className="account-card-header">
          <div className="account-avatar-large" aria-hidden="true">
            {initialsFor(name || profile.name)}
          </div>
          <div className="account-identity">
            <h2 id="account-profile-heading">Perfil</h2>
            <p className="muted">{profile.email}</p>
            <div className="account-badges">
              {profile.hasGoogle && <span className="account-badge">Google conectado</span>}
              {hasPassword && <span className="account-badge">Correo y contraseña</span>}
            </div>
          </div>
        </div>

        <form className="auth-form-fields" onSubmit={saveName}>
          <div className="auth-field">
            <label htmlFor="account-name">Nombre visible</label>
            <input
              id="account-name"
              type="text"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              placeholder="Tu nombre"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="account-email">Correo electrónico</label>
            <input
              id="account-email"
              type="email"
              value={profile.email}
              disabled
              readOnly
            />
          </div>

          <FormError error={nameMutation.error} errorRef={nameMutation.errorRef} id="account-name-error" />

          <div className="account-actions">
            <SubmitButton
              pending={nameMutation.pending}
              label="Guardar nombre"
              pendingLabel="Guardando…"
            />
          </div>
        </form>
      </section>

      <section className="account-card" aria-labelledby="account-security-heading">
        <div className="account-section-title">
          <h2 id="account-security-heading">Seguridad</h2>
          <p className="muted">
            {hasPassword
              ? 'Actualiza tu contraseña cuando lo necesites.'
              : 'Crea una contraseña opcional si también deseas iniciar sesión sin Google.'}
          </p>
        </div>

        <form className="auth-form-fields" onSubmit={savePassword}>
          {hasPassword && (
            <div className="auth-field">
              <label htmlFor="account-current-password">Contraseña actual</label>
              <input
                id="account-current-password"
                type={showPasswords ? 'text' : 'password'}
                name="currentPassword"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
                maxLength={128}
                autoComplete="current-password"
                placeholder="Tu contraseña actual"
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="account-new-password">
              {hasPassword ? 'Nueva contraseña' : 'Crear contraseña'}
            </label>
            <input
              id="account-new-password"
              type={showPasswords ? 'text' : 'password'}
              name="newPassword"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
            />
          </div>

          <label className="account-show-passwords">
            <input
              type="checkbox"
              checked={showPasswords}
              onChange={(event) => setShowPasswords(event.target.checked)}
            />
            Mostrar contraseñas
          </label>

          <FormError error={passwordMutation.error} errorRef={passwordMutation.errorRef} id="account-password-error" />

          <div className="account-actions">
            <SubmitButton
              pending={passwordMutation.pending}
              label={hasPassword ? 'Cambiar contraseña' : 'Crear contraseña'}
              pendingLabel="Guardando…"
            />
          </div>
        </form>

        <div className="account-sessions-footer">
          <div>
            <h3>Sesiones activas</h3>
            <p className="muted">Cierra tu sesión en este y cualquier otro dispositivo donde hayas entrado.</p>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={logoutAllDevices}
            disabled={revokingAll}
          >
            {revokingAll ? 'Cerrando sesiones…' : 'Cerrar sesión en todos los dispositivos'}
          </button>
        </div>
      </section>
    </div>
  );
}
