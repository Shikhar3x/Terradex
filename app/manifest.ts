import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TerraDex',
    short_name: 'TerraDex',
    description: 'The world is yours to discover.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff9ea',
    theme_color: '#fff9ea',
    icons: [192, 512].map((n) => ({
      src: '/icon-' + n + '.png',
      sizes: n + 'x' + n,
      type: 'image/png',
    })),
  }
}
