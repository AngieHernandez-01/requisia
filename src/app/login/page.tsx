import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '../../components/auth/auth-form.tsx';
import { getCurrentUser, isGoogleOAuthConfigured } from '../../features/auth/session.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Iniciar sesión',
  description: 'Accede a tu cuenta de Requisia para gestionar tus proyectos, requisitos trazables y especificaciones SRS.',
  alternates: { canonical: '/login' },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect('/');
  const params = await searchParams;
  return (
    <main className="shell auth-shell">
      <AuthForm mode="login" googleConfigured={isGoogleOAuthConfigured()} initialErrorCode={params.error} />
    </main>
  );
}
