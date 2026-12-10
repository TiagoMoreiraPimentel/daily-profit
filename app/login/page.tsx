import { Suspense } from 'react'
import { connection } from 'next/server'
import type { Metadata } from 'next'
import { LoginForm } from './form'
import { getLocalidadeDoRequest } from '@/lib/localidade-servidor'
import { authLocale, getLoginCopy } from '@/lib/auth-copy'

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

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <LoginContent />
    </Suspense>
  )
}

async function LoginContent() {
  await connection()
  const localidade = await getLocalidadeDoRequest()

  return (
    <div
      data-page-locale={authLocale(localidade)}
      className="min-h-screen bg-zinc-50 flex items-center justify-center p-4"
    >
      <LoginForm localidade={localidade} />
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
