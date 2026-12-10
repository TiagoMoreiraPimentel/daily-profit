import { Suspense } from 'react'
import { connection } from 'next/server'
import type { Metadata } from 'next'
import { CadastroForm } from './form'
import { getLocalidadeDoRequest } from '@/lib/localidade-servidor'
import { authLocale, getCadastroCopy } from '@/lib/auth-copy'

export async function generateMetadata(): Promise<Metadata> {
  const localidade = await getLocalidadeDoRequest()
  const c = getCadastroCopy(localidade)
  const ehEUA = localidade === 'EUA'

  return {
    title: c.title,
    description: c.description,
    alternates: {
      canonical: '/cadastro',
    },
    openGraph: {
      type: 'website',
      locale: ehEUA ? 'en_US' : 'pt_BR',
      url: 'https://dailyprofit.com.br/cadastro',
      siteName: 'Daily Profit',
      title: `${c.title} — Daily Profit`,
      description: c.description,
    },
  }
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
  const localidade = await getLocalidadeDoRequest()

  return (
    <div
      data-page-locale={authLocale(localidade)}
      className="min-h-screen bg-zinc-50 flex items-center justify-center p-4"
    >
      <CadastroForm localidadeDetectada={localidade} />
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
