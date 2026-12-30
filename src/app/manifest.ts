/** Web app manifest with the brand colours from the design tokens. */
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'EQUIP',
    short_name: 'EQUIP',
    description: 'Private GPUs for private AI, paid with tokenized AI equities. Hold AI equity. Run private AI.',
    start_url: '/',
    display: 'standalone',
    background_color: '#091016',
    theme_color: '#091016',
    icons: [
      { src: '/brand/logo-equip-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand/logo-equip-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
