import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { UserMenu } from '../components/auth/user-menu.tsx';
import { BrandLogo } from '../components/ui/brand-logo.tsx';
import { AppLaunchSplash } from '../components/ui/brand-splash.tsx';
import { ThemeToggle } from '../components/ui/theme-toggle.tsx';
import { ToastViewport } from '../components/ui/toast.tsx';
import { getCurrentUser } from '../features/auth/session.ts';
import {
  buildSoftwareApplicationJsonLd,
  getSiteUrl,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
} from '../lib/seo.ts';
import './styles.css';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: SITE_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  category: 'technology',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f7fb' },
    { media: '(prefers-color-scheme: dark)', color: '#0c0f15' },
  ],
};

const themeInitScript = `
(function() {
  try {
    var saved = window.localStorage.getItem('requisia-theme');
    if (saved === 'dark' || saved === 'light') {
      document.documentElement.dataset.theme = saved;
    } else {
      document.documentElement.dataset.theme = 'light';
    }
  } catch (e) {
    document.documentElement.dataset.theme = 'light';
  }
})();
`;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const jsonLd = buildSoftwareApplicationJsonLd();
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Inline on purpose: it must set the theme before the first paint. next/script's beforeInteractive
            queues it until Next loads (light flash for dark-mode users); React's dev-only "script tag" warning is harmless. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>
        <AppLaunchSplash />
        <header className="topbar">
          <Link href="/" className="brand" aria-label="Requisia, inicio">
            <BrandLogo size={30} />
            <span>Requisia</span>
          </Link>
          <div className="topbar-actions">
            <ThemeToggle />
            <UserMenu user={user} />
          </div>
        </header>
        {children}
        <ToastViewport />
      </body>
    </html>
  );
}
