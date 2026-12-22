import type { MetadataRoute } from 'next'

// App instalável (PWA): "Adicionar à tela inicial" no Android e no iPhone abre o painel em tela cheia.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Daily Profit',
    short_name: 'Daily Profit',
    description: 'See what you really made today. / Veja quanto sobrou de verdade.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#fafafa',
    theme_color: '#059669',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
