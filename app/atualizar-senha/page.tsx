import { Suspense } from 'react'
import { connection } from 'next/server'
import type { Metadata } from 'next'
import { AtualizarSenhaForm } from './form'
import { getLocalidadeDoRequest } from '@/lib/localidade-servidor'
import { authLocale, getAtualizarSenhaCopy } from '@/lib/auth-copy'

export async function generateMetadata(): Promise<Metadata> {
  const localidade = await getLocalidadeDoRequest()
  const c = getAtualizarSenhaCopy(localidade)
  return {
    title: c.title,
    description: c.description,
    robots: { index: false, follow: true },
  }
}

type SearchParams = Promise<{ code?: string; error?: string; error_code?: string }>

export default function AtualizarSenhaPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4"><p className="text-sm text-zinc-500">Loading...</p></div>}>
      <AtualizarSenhaContent searchParams={searchParams} />
    </Suspense>
  )
}

async function AtualizarSenhaContent({ searchParams }: { searchParams: SearchParams }) {
  await connection()
  const localidade = await getLocalidadeDoRequest()
  const params = (await searchParams) ?? {}

  return (
    <div data-page-locale={authLocale(localidade)}>
      <AtualizarSenhaForm
        localidade={localidade}
        codigo={params.code}
        erroLink={!!params.error || !!params.error_code}
      />
    </div>
  )
}
