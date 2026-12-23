import { Suspense } from 'react'
import { connection } from 'next/server'
import type { Metadata } from 'next'
import { LoginForm } from './form'
import { getLocalidadeDoRequest } from '@/lib/localidade-servidor'
import { authLocale, getLoginCopy } from '@/lib/auth-copy'
import { VersaoApp } from '@/components/versao-app'

type SearchParams = Promise<{ code?: string; error?: string; error_code?: string }>

export async function generateMetadata(): Promise<Metadata> {
  const localidade = await getLocalidadeDoRequest()
  const c = getLoginCopy(localidade)

  return {
    title: c.signIn,
    description: c.description,
    alternates: {
      canonical: '/login',
    },
    robots: {
      index: false,
      follow: true,
    },
  }
}

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  )
}

async function LoginContent({ searchParams }: { searchParams: SearchParams }) {
  await connection()
  const localidade = await getLocalidadeDoRequest()
  const params = (await searchParams) ?? {}

  // O link de confirmação do Supabase volta para cá com ?code=... (sucesso)
  // ou ?error=...&error_code=... (link expirado/já usado).
  const emailConfirmado = !!params.code && !params.error && !params.error_code
  const linkExpirado = !!params.error || !!params.error_code

  return (
    <div
      data-page-locale={authLocale(localidade)}
      className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center gap-4 p-4"
    >
      <LoginForm
        localidade={localidade}
        emailConfirmado={emailConfirmado}
        linkExpirado={linkExpirado}
      />
      <VersaoApp comLink={false} />
    </div>
  )
}

function AuthSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md h-96 bg-white rounded-xl border border-zinc-200/80 animate-pulse" />
    </div>
  )
}
