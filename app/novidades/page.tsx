import { Suspense } from 'react'
import { connection } from 'next/server'
import { getLocale, getLocalidade } from '@/lib/i18n-server'
import { formatDateOnlyLocalidade } from '@/lib/localidade'
import { NOVIDADES, ULTIMA_VERSAO, type IdiomaNovidade } from '@/lib/novidades'
import { VERSAO_COMPLETA } from '@/lib/versao'
import { MarcarVersaoVista } from './marcar-versao-vista'

export default function NovidadesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 p-8 text-center text-sm text-zinc-500">
          Carregando...
        </div>
      }
    >
      <NovidadesContent />
    </Suspense>
  )
}

async function NovidadesContent() {
  await connection()
  const [locale, localidade] = await Promise.all([getLocale(), getLocalidade()])
  const idioma: IdiomaNovidade = locale === 'en' ? 'en' : 'pt-BR'
  const subtitulo =
    idioma === 'en'
      ? `What changed in Daily Profit. You are on version ${VERSAO_COMPLETA}.`
      : `O que mudou no Daily Profit. Você está na versão ${VERSAO_COMPLETA}.`

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
      <MarcarVersaoVista versao={ULTIMA_VERSAO} />

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">
          {idioma === 'en' ? "What's new" : 'Novidades'}
        </h1>
        <p className="text-zinc-500 text-sm">{subtitulo}</p>
      </div>

      <div className="space-y-4">
        {NOVIDADES.map((entrada) => (
          <article
            key={entrada.versao}
            className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-5"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                v{entrada.versao}
              </span>
              <h2 className="text-sm font-semibold text-zinc-900">{entrada.titulo[idioma]}</h2>
              <span className="text-xs text-zinc-400 ml-auto">
                {formatDateOnlyLocalidade(entrada.data, localidade)}
              </span>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-zinc-600 list-disc pl-5">
              {entrada.itens.map((item, i) => (
                <li key={i}>{item[idioma]}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  )
}
