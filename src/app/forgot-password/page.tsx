import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ForgotPasswordForm } from '../../components/auth/password-reset-forms.tsx';
import { getCurrentUser } from '../../features/auth/session.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Recuperar contraseña',
  description: 'Solicita un enlace seguro para restablecer la contraseña de tu cuenta en Requisia.',
  alternates: { canonical: '/forgot-password' },
};

export default async function ForgotPasswordPage() {
  const user = await getCurrentUser();
  if (user) redirect('/');
  return (
    <main className="shell auth-shell">
      <ForgotPasswordForm />
    </main>
  );
}
