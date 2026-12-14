import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase-server'
import { LandingPage } from '@/components/landing-page'
import { getLocalidadeDoRequest } from '@/lib/localidade-servidor'
import { formatMoneyLocalidade, type Localidade } from '@/lib/localidade'
import { PRECO_PRO_MENSAL } from '@/lib/precos'
import './landing-page.css'

// Preço anual exibido apenas na landing; o fluxo de cobrança do app é mensal via WhatsApp.
const PRECO_ANUAL = 97.9

function textoPrecos(localidade: Localidade) {
  const locale = localidade === 'EUA' ? 'en' : 'pt-BR'
  const money = (value: number) => formatMoneyLocalidade(value, localidade, locale)
  return { mensal: money(PRECO_PRO_MENSAL), anual: money(PRECO_ANUAL) }
}

export async function generateMetadata(): Promise<Metadata> {
  const localidade = await getLocalidadeDoRequest()
  const { mensal, anual } = textoPrecos(localidade)
  const canonical = '/'

  if (localidade === 'EUA') {
    const pageTitle = 'Daily Profit — See what really made money'
    const pageDescription = `For individuals and businesses, B2B + B2C. Record income and expenses in 5 seconds, separate personal and business, and see what is left. 7-day trial; monthly ${mensal} or annual ${anual}.`
    return {
      title: { absolute: pageTitle },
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
      alternates: { canonical },
      openGraph: {
        type: 'website',
        locale: 'en_US',
        url: 'https://dailyprofit.com.br',
        siteName: 'Daily Profit',
        title: pageTitle,
        description: `Individuals and businesses, B2B + B2C. See what is really left. 7-day trial; monthly ${mensal} or annual ${anual}.`,
      },
      twitter: {
        card: 'summary_large_image',
        title: pageTitle,
        description: `Individuals and businesses, B2B + B2C. See what is really left. 7-day trial; monthly ${mensal} or annual ${anual}.`,
      },
    }
  }

  const pageTitle = 'Daily Profit — Veja quanto você lucrou de verdade'
  const pageDescription = `Para pessoas e empresas, B2B + B2C. Registre entradas e saídas em 5 segundos, separe pessoal e negócio e veja o que sobrou. 7 dias de teste; mensal ${mensal} ou anual ${anual}.`
  return {
    title: { absolute: pageTitle },
    description: pageDescription,
    keywords: [
      'finanças pessoais',
      'pequenas empresas',
      'B2B',
      'B2C',
      'autônomos',
      'MEI',
      'controle financeiro',
      'lucro diário',
      'Daily Profit',
    ],
    alternates: { canonical },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      url: 'https://dailyprofit.com.br',
      siteName: 'Daily Profit',
      title: pageTitle,
      description: `Pessoas e empresas, B2B + B2C. Veja o que sobrou de verdade. 7 dias de teste; mensal ${mensal} ou anual ${anual}.`,
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: `Pessoas e empresas, B2B + B2C. Veja o que sobrou de verdade. 7 dias de teste; mensal ${mensal} ou anual ${anual}.`,
    },
  }
}

type AuthRedirectParams = Promise<{ code?: string; error?: string; error_code?: string }>

async function HomeContent({ searchParams }: { searchParams: AuthRedirectParams }) {
  await connection()

  // Links antigos de confirmação caíam na landing; manda para o login.
  const params = (await searchParams) ?? {}
  if (params.code || params.error || params.error_code) {
    const qs = new URLSearchParams()
    if (params.code) qs.set('code', params.code)
    if (params.error) qs.set('error', params.error)
    if (params.error_code) qs.set('error_code', params.error_code)
    redirect(`/login?${qs.toString()}`)
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const logado = !!user
  const localidade = await getLocalidadeDoRequest()
  const { mensal, anual } = textoPrecos(localidade)
  const moeda = localidade === 'EUA' ? 'USD' : 'BRL'
  const ehEUA = localidade === 'EUA'

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Daily Profit',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web',
    inLanguage: ehEUA ? 'en-US' : 'pt-BR',
    description: ehEUA
      ? 'Simple finance for individuals and businesses, B2B and B2C, freelancers, sole proprietors, small businesses, retail, and services. Record income and expenses, separate personal and business, manage wallets, import OFX, track recurring entries, set financial goals, see forecasts, run period reports, and export CSV.'
      : 'Finanças simples para pessoas e empresas, B2B e B2C, autônomos, MEIs, pequenos negócios, comércio e serviços. Registre entradas e saídas, separe pessoal e negócio, gerencie carteiras, importe OFX, acompanhe recorrências, defina metas financeiras, veja previsões, gere relatórios por período e exporte CSV.',
    audience: ehEUA
      ? [
          { '@type': 'Audience', audienceType: 'Individuals / B2C' },
          { '@type': 'Audience', audienceType: 'Small businesses / B2B' },
          { '@type': 'Audience', audienceType: 'Freelancers, sole proprietors, retail, services' },
        ]
      : [
          { '@type': 'Audience', audienceType: 'Pessoas físicas / B2C' },
          { '@type': 'Audience', audienceType: 'Pequenos negócios / B2B' },
          { '@type': 'Audience', audienceType: 'Autônomos, MEIs, comércio e serviços' },
        ],
    offers: [
      {
        '@type': 'Offer',
        name: ehEUA ? 'Monthly' : 'Mensal',
        price: PRECO_PRO_MENSAL.toFixed(2),
        priceCurrency: moeda,
        description: ehEUA
          ? `Monthly billing at ${mensal} per month; 7-day trial first.`
          : `Cobrança mensal de ${mensal} por mês; 7 dias de teste antes.`,
      },
      {
        '@type': 'Offer',
        name: ehEUA ? 'Annual' : 'Anual',
        price: PRECO_ANUAL.toFixed(2),
        priceCurrency: moeda,
        description: ehEUA
          ? `Annual billing at ${anual} per year; 7-day trial first.`
          : `Cobrança anual de ${anual} por ano; 7 dias de teste antes.`,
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
      <LandingPage logado={logado} localidade={localidade} />
    </>
  )
}

export default function Home({ searchParams }: { searchParams: AuthRedirectParams }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <p className="text-sm text-zinc-500">Loading...</p>
        </div>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  )
}
