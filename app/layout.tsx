import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { LanguageProvider } from '@/lib/i18n'
import { TourProvider } from '@/components/onboarding/tour-provider'
import { TemaSync } from '@/components/tema-sync'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

// Metadata padrão (PT): a landing sobrescreve com a versão da região em
// app/page.tsx. Aqui fica estático para o layout raiz continuar pré-renderizável.
export const metadata: Metadata = {
  metadataBase: new URL('https://dailyprofit.com.br'),
  title: {
    default: 'Daily Profit: descubra seu lucro real por dia',
    template: '%s | Daily Profit',
  },
  description:
    'Controle financeiro para autônomos, MEIs e pequenos negócios. Registre entradas e saídas em 5 segundos e veja quanto sobrou de verdade. 7 dias grátis.',
  keywords: ['controle financeiro autônomo', 'app lucro diário', 'controle financeiro MEI', 'app para autônomo'],
  authors: [{ name: 'Daily Profit' }],
  // App instalável: ícone e modo tela cheia no iPhone ("Adicionar à Tela de Início").
  icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Daily Profit', statusBarStyle: 'default' },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: 'https://dailyprofit.com.br',
    siteName: 'Daily Profit',
    title: 'Daily Profit: descubra seu lucro real por dia',
    description: 'Veja quanto sobrou de verdade, no negócio e no pessoal. 7 dias grátis.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Daily Profit: descubra seu lucro real por dia',
    description: 'Veja quanto sobrou de verdade, no negócio e no pessoal. 7 dias grátis.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${inter.variable} antialiased`}
    >
      <head>
        {/* SOX 22/12: aplica o tema salvo antes de desenhar a tela. Antes o escuro só ligava
            com Configurações > Aparência aberta, e ao reabrir o app voltava para o claro.
            A página inicial (/) fica sempre clara. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(location.pathname!=='/'&&localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}",
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen font-sans bg-zinc-50 text-zinc-900"
      >
        <TemaSync />
        <LanguageProvider>
          <TourProvider>{children}</TourProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
