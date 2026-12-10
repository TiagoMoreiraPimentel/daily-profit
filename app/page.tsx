import { Suspense } from 'react'
import { connection } from 'next/server'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase-server'
import { LandingPage } from '@/components/landing-page'
import './landing-page.css'

const pageTitle = 'Daily Profit — See what really made money'
const pageDescription =
  'For individuals and businesses, B2B + B2C. Record income and expenses in 5 seconds, separate personal and business, and see what is left. 7-day trial; monthly $19.90 or annual $97.90.'

export const metadata: Metadata = {
  title: {
    absolute: pageTitle,
  },
  description: pageDescription,
  keywords: [
    'individual finance',
    'small businesses',
    'B2B',
    'B2C',
    'freelancers',
    'sole proprietors',
    'personal finance',
    'business finance',
    'daily profit',
    'Daily Profit',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://dailyprofit.com.br',
    siteName: 'Daily Profit',
    title: pageTitle,
    description:
      'Individuals and businesses, B2B + B2C. See what is really left. 7-day trial; monthly $19.90 or annual $97.90.',
  },
  twitter: {
    card: 'summary_large_image',
    title: pageTitle,
    description:
      'Individuals and businesses, B2B + B2C. See what is really left. 7-day trial; monthly $19.90 or annual $97.90.',
  },
}

async function HomeContent() {
  await connection()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const logado = !!user

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Daily Profit',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web',
    inLanguage: 'en',
    description:
      'Simple finance for individuals and businesses, B2B and B2C, freelancers, sole proprietors, small businesses, retail, and services. Record income and expenses, separate personal and business, manage wallets, import OFX, track recurring entries, see forecasts, run period reports, and export CSV.',
    audience: [
      { '@type': 'Audience', audienceType: 'Individuals / B2C' },
      { '@type': 'Audience', audienceType: 'Small businesses / B2B' },
      { '@type': 'Audience', audienceType: 'Freelancers, sole proprietors, retail, services' },
    ],
    offers: [
      {
        '@type': 'Offer',
        name: 'Monthly',
        price: '19.90',
        priceCurrency: 'USD',
        description: 'Monthly billing at $19.90 per month; 7-day trial first.',
      },
      {
        '@type': 'Offer',
        name: 'Annual',
        price: '97.90',
        priceCurrency: 'USD',
        description: 'Annual billing at $97.90 per year; 7-day trial first.',
      },
    ],
    url: 'https://dailyprofit.com.br',
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPage logado={logado} />
    </>
  )
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <p className="text-sm text-zinc-500">Loading...</p>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  )
}
