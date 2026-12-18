import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccountSettings } from '../../components/auth/account-settings.tsx';
import { Breadcrumbs } from '../../components/ui/breadcrumbs.tsx';
import { getCurrentUserProfile } from '../../features/auth/session.ts';
import { PRIVATE_PAGE_ROBOTS } from '../../lib/seo.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Mi cuenta',
  robots: PRIVATE_PAGE_ROBOTS,
};

export default async function AccountPage() {
  const profile = await getCurrentUserProfile();
  if (!profile) {
    redirect('/login');
  }

  return (
    <main className="shell account-shell">
      <Breadcrumbs items={[{ label: 'Tus proyectos', href: '/' }, { label: 'Mi cuenta' }]} />
      <section className="intro detail-intro" aria-labelledby="page-title">
        <p className="eyebrow">CUENTA</p>
        <h1 id="page-title" className="detail-title">Mi cuenta</h1>
        <p className="lead">Administra tu nombre visible, tu contraseña y tus sesiones activas.</p>
      </section>
      <AccountSettings profile={profile} />
    </main>
  );
}
