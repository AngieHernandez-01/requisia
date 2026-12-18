import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '../../components/auth/auth-form.tsx';
import { getCurrentUser, isGoogleOAuthConfigured } from '../../features/auth/session.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Crear cuenta',
  description: 'Crea tu cuenta en Requisia para estructurar el análisis de tus proyectos con ISO/IEC/IEEE 29148 y exportar SRS.',
  alternates: { canonical: '/register' },
};

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect('/');
  return (
    <main className="shell auth-shell">
      <AuthForm mode="register" googleConfigured={isGoogleOAuthConfigured()} />
    </main>
  );
}
