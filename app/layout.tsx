import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { LanguageProvider } from '@/lib/i18n'
import { TourProvider } from '@/components/onboarding/tour-provider'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://dailyprofit.com.br'),
  title: {
    default: 'Daily Profit — Descubra seu lucro real por dia',
    template: '%s | Daily Profit',
  },
  description:
    'Sistema para pessoas físicas e empresas, B2B e B2C, autônomos, MEIs e pequenos negócios. Registre entradas e saídas em 5 segundos. 7 dias grátis; após, assinatura obrigatória.',
  keywords: [
    'pessoa física',
    'pequenas empresas',
    'B2B',
    'B2C',
    'controle financeiro autônomo',
    'app lucro diário',
    'controle financeiro MEI',
    'calculadora lucro autônomo',
    'app para autônomo',
  ],
  authors: [{ name: 'Daily Profit' }],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: 'https://dailyprofit.com.br',
    siteName: 'Daily Profit',
    title: 'Daily Profit — Descubra seu lucro real por dia',
    description:
      'Pessoas físicas e empresas, B2B + B2C. Veja quanto sobrou de verdade. 7 dias grátis.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Daily Profit — Descubra seu lucro real por dia',
    description:
      'Pessoas físicas e empresas, B2B + B2C. Veja quanto sobrou de verdade. 7 dias grátis.',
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
      <body
        suppressHydrationWarning
        className="min-h-screen font-sans bg-zinc-50 text-zinc-900"
      >
        <LanguageProvider>
          <TourProvider>{children}</TourProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}