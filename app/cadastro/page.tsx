import { Suspense } from 'react'
import { connection } from 'next/server'
import type { Metadata } from 'next'
import { CadastroForm } from './form'

export const metadata: Metadata = {
  title: 'Criar conta grátis',
  description:
    'Crie sua conta grátis no Daily Profit e comece a ver seu lucro real por dia. Sem cartão de crédito.',
  alternates: {
    canonical: '/cadastro',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: 'https://dailyprofit.com.br/cadastro',
    siteName: 'Daily Profit',
    title: 'Criar conta grátis — Daily Profit',
    description:
      'Comece a ver seu lucro real por dia. Grátis, sem cartão de crédito.',
  },
}

export default function CadastroPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <CadastroContent />
    </Suspense>
  )
}

async function CadastroContent() {
  await connection()

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <CadastroForm />
    </div>
  )
}

function AuthSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md h-[520px] bg-white rounded-xl border border-zinc-200/80 animate-pulse" />
    </div>
  )
}