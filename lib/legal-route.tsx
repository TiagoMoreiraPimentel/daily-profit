import { Suspense } from 'react'
import { connection } from 'next/server'
import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal-page'
import { getLocalidadeDoRequest } from '@/lib/localidade-servidor'
import { localeDaLocalidade } from '@/lib/deteccao-localidade'
import type { LegalDoc, LegalLocale } from '@/lib/legal-copy'

/** Cria metadata + página de um documento legal na língua da região do visitante. */
export function criarPaginaLegal(docs: Record<LegalLocale, LegalDoc>, caminho: string) {
  async function generateMetadata(): Promise<Metadata> {
    const locale = localeDaLocalidade(await getLocalidadeDoRequest())
    const doc = docs[locale]
    return {
      title: doc.titulo,
      description: doc.descricao,
      alternates: { canonical: caminho },
    }
  }

  async function Conteudo() {
    await connection()
    const locale = localeDaLocalidade(await getLocalidadeDoRequest())
    return <LegalPage doc={docs[locale]} locale={locale} />
  }

  function Pagina() {
    return (
      <Suspense fallback={<div className="min-h-screen bg-white" />}>
        <Conteudo />
      </Suspense>
    )
  }

  return { generateMetadata, Pagina }
}
