import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Requisia · Gestión educativa de requisitos',
    short_name: 'Requisia',
    description: 'Transforma problemas difusos en requisitos trazables, verificables y priorizados con MoSCoW.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f6f7fb',
    theme_color: '#4f46e5',
    lang: 'es',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
