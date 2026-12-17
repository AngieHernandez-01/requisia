import { redirect } from 'next/navigation';
import { AuthForm } from '../../components/auth/auth-form.tsx';
import { getCurrentUser, isGoogleOAuthConfigured } from '../../features/auth/session.ts';

export const dynamic = 'force-dynamic';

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
