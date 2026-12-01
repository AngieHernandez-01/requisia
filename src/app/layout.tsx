import type { Metadata } from 'next';
import Link from 'next/link';
import './styles.css';

export const metadata: Metadata = {
  title: 'Requisia · Descubrimiento',
  description: 'Registra el contexto del proyecto y las preguntas abiertas.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <header className="topbar">
          <Link href="/" className="brand" aria-label="Requisia, inicio">
            <span className="brand-mark" aria-hidden="true">R</span>
            <span>Requisia</span>
          </Link>
          <Link href="/#projects" className="topbar-link">Tus proyectos</Link>
        </header>
        {children}
      </body>
    </html>
  );
}
