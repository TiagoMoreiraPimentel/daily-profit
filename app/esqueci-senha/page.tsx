import { Suspense } from 'react'
import { connection } from 'next/server'
import type { Metadata } from 'next'
import { EsqueciSenhaForm } from './form'
import { getLocalidadeDoRequest } from '@/lib/localidade-servidor'
import { authLocale, getEsqueciSenhaCopy } from '@/lib/auth-copy'

export async function generateMetadata(): Promise<Metadata> {
  const localidade = await getLocalidadeDoRequest()
  const c = getEsqueciSenhaCopy(localidade)
  return {
    title: c.title,
    description: c.description,
    robots: { index: false, follow: true },
  }
}

export default function EsqueciSenhaPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4"><p className="text-sm text-zinc-500">Loading...</p></div>}>
      <EsqueciSenhaContent />
    </Suspense>
  )
}

async function EsqueciSenhaContent() {
  await connection()
  const localidade = await getLocalidadeDoRequest()
  return (
    <div data-page-locale={authLocale(localidade)}>
      <EsqueciSenhaForm localidade={localidade} />
    </div>
  )
}
