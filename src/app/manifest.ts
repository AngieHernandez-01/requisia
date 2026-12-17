import type { MetadataRoute } from 'next';
import { SITE_DESCRIPTION, SITE_NAME } from '../lib/seo.ts';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} · Gestión de requisitos y especificación SRS`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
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
