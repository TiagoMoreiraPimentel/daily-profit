import { Suspense } from 'react'
import { connection } from 'next/server'
import type { Metadata } from 'next'
import { CadastroForm } from './form'

export const metadata: Metadata = {
  title: 'Create free account',
  description:
    'Create your free Daily Profit account and start seeing your real profit per day. No credit card required.',
  alternates: {
    canonical: '/cadastro',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://dailyprofit.com.br/cadastro',
    siteName: 'Daily Profit',
    title: 'Create free account — Daily Profit',
    description:
      'Start seeing your real profit per day. Free, no credit card required.',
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