import { redirect } from 'next/navigation';
import { AuthForm } from '../../components/auth/auth-form.tsx';
import { getCurrentUser, isGoogleOAuthConfigured } from '../../features/auth/session.ts';

export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect('/');
  return (
    <main className="shell auth-shell">
      <AuthForm mode="register" googleConfigured={isGoogleOAuthConfigured()} />
    </main>
  );
}
