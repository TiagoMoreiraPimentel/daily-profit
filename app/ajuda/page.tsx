import { Suspense } from 'react'
import { connection } from 'next/server'
import { getLocale } from '@/lib/i18n-server'
import { ARTIGOS_AJUDA, type IdiomaAjuda } from '@/lib/ajuda-conteudo'

// SOX 22/12: título da aba por tela (vira "Ajuda | Daily Profit"; o tradutor do app passa para inglês)
export const metadata = { title: 'Ajuda' }

export default function AjudaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 p-8 text-center text-sm text-zinc-500">
          Carregando...
        </div>
      }
    >
      <AjudaContent />
    </Suspense>
  )
}

async function AjudaContent() {
  await connection()
  const locale = await getLocale()
  const idioma: IdiomaAjuda = locale === 'en' ? 'en' : 'pt-BR'

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
      <div data-tour="ajuda" className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Ajuda</h1>
        <p className="text-zinc-500 text-sm">
          Guias curtos por tela. Abra o botão ? em qualquer página para ver o guia dela.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ARTIGOS_AJUDA.map((artigo) => (
          <section
            key={artigo.id}
            id={artigo.id}
            data-no-translate
            className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-5 scroll-mt-6"
          >
            <p className="text-sm font-semibold text-zinc-900">
              {artigo.icone} {artigo.titulo[idioma]}
            </p>
            <p className="text-xs text-zinc-500 mt-1">{artigo.resumo[idioma]}</p>
            <div className="mt-4 space-y-4">
              {artigo.topicos.map((topico, i) => (
                <div key={i}>
                  <p className="text-sm font-medium text-zinc-800">{topico.titulo[idioma]}</p>
                  <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                    {topico.texto[idioma]}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
