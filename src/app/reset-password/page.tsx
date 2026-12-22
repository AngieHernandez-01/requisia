import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ResetPasswordForm } from '../../components/auth/password-reset-forms.tsx';
import { getCurrentUser } from '../../features/auth/session.ts';
import { PRIVATE_PAGE_ROBOTS } from '../../lib/seo.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Restablecer contraseña',
  robots: PRIVATE_PAGE_ROBOTS,
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect('/');
  const params = await searchParams;
  return (
    <main className="shell auth-shell">
      <ResetPasswordForm token={params.token?.trim() ?? ''} />
    </main>
  );
}
