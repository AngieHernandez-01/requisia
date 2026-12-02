import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { BrandLogo } from '../components/ui/brand-logo.tsx';
import { ThemeToggle } from '../components/ui/theme-toggle.tsx';
import { ToastViewport } from '../components/ui/toast.tsx';
import './styles.css';

export const metadata: Metadata = {
  title: 'Requisia · Gestión de requisitos',
  description: 'Organiza el levantamiento, la evidencia, los requisitos trazables y la priorización MoSCoW.',
  applicationName: 'Requisia',
  appleWebApp: {
    capable: true,
    title: 'Requisia',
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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <header className="topbar">
          <Link href="/" className="brand" aria-label="Requisia, inicio">
            <BrandLogo size={30} />
            <span>Requisia</span>
          </Link>
          <div className="topbar-actions">
            <Link href="/#projects" className="topbar-link">Tus proyectos</Link>
            <ThemeToggle />
          </div>
        </header>
        {children}
        <ToastViewport />
      </body>
    </html>
  );
}
