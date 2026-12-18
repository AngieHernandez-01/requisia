'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import type { AuthUser } from '../../features/auth/session.ts';
import { showToast } from '../ui/toast.tsx';

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

export function UserMenu({ user }: { readonly user: AuthUser | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);

  if (!user) {
    if (pathname === '/login' || pathname === '/register') {
      return null;
    }
    return (
      <Link href="/login" className="topbar-link auth-topbar-link">
        Iniciar sesión
      </Link>
    );
  }

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      showToast('Sesión cerrada.');
      router.push('/login');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="user-menu">
      <Link href="/account" className="user-pill" title="Mi cuenta y perfil">
        <span className="user-avatar" aria-hidden="true">{initialsFor(user.name)}</span>
        <span className="user-name">{user.name}</span>
      </Link>
      <button type="button" className="topbar-link logout-btn" onClick={logout} disabled={busy}>
        {busy ? 'Saliendo…' : 'Salir'}
      </button>
    </div>
  );
}
