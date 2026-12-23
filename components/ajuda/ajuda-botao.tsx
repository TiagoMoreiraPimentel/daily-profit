'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLanguage } from '@/lib/i18n'
import { AJUDA_UI, artigoDaRota, type IdiomaAjuda } from '@/lib/ajuda-conteudo'

// SOX 22/12: no celular o botão "?" flutuante tampava o conteúdo. Lá a ajuda abre pelo menu "Mais".
const EVENTO_ABRIR_AJUDA = 'dp:abrir-ajuda'

export function abrirAjudaDaTela() {
  window.dispatchEvent(new Event(EVENTO_ABRIR_AJUDA))
}

export function AjudaBotao() {
  const pathname = usePathname()
  const { locale } = useLanguage()
  const idioma: IdiomaAjuda = locale === 'en' ? 'en' : 'pt-BR'
  const [aberto, setAberto] = useState(false)
  const artigo = artigoDaRota(pathname)

  useEffect(() => {
    const abrir = () => setAberto(true)
    window.addEventListener(EVENTO_ABRIR_AJUDA, abrir)
    return () => window.removeEventListener(EVENTO_ABRIR_AJUDA, abrir)
  }, [])

  useEffect(() => {
    if (!aberto) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [aberto])

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label={AJUDA_UI.abrir[idioma]}
        title={AJUDA_UI.abrir[idioma]}
        data-no-translate
        className="fixed left-6 bottom-6 z-40 w-11 h-11 rounded-full bg-white border border-zinc-200 text-zinc-500 shadow-lg hover:text-emerald-600 hover:border-emerald-300 transition-colors hidden md:flex items-center justify-center text-lg font-bold"
      >
        ?
      </button>

      {aberto && (
        <div className="fixed inset-0 z-[65]" role="dialog" aria-modal="true" aria-label={AJUDA_UI.titulo[idioma]}>
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setAberto(false)}
          />
          <aside
            data-no-translate
            className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col"
          >
            <header className="flex items-start justify-between gap-3 px-5 py-4 border-b border-zinc-100">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wide text-zinc-400">
                  {AJUDA_UI.titulo[idioma]}
                </p>
                <p className="text-base font-semibold text-zinc-900 truncate">
                  {artigo ? `${artigo.icone} ${artigo.titulo[idioma]}` : AJUDA_UI.titulo[idioma]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAberto(false)}
                aria-label={AJUDA_UI.fechar[idioma]}
                className="text-zinc-400 hover:text-zinc-700 text-2xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-zinc-100"
              >
                ×
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {artigo ? (
                <>
                  <p className="text-sm text-zinc-500">{artigo.resumo[idioma]}</p>
                  {artigo.topicos.map((topico, i) => (
                    <div key={i}>
                      <p className="text-sm font-semibold text-zinc-900">
                        {topico.titulo[idioma]}
                      </p>
                      <p className="text-sm text-zinc-600 mt-1 leading-relaxed">
                        {topico.texto[idioma]}
                      </p>
                    </div>
                  ))}
                </>
              ) : (
                <p className="text-sm text-zinc-500">{AJUDA_UI.semArtigo[idioma]}</p>
              )}
            </div>

            <footer className="px-5 py-4 border-t border-zinc-100 flex items-center justify-between gap-3">
              <Link
                href="/ajuda"
                onClick={() => setAberto(false)}
                className="text-sm font-medium text-emerald-600 hover:underline"
              >
                {AJUDA_UI.central[idioma]} →
              </Link>
              <Link
                href="/novidades"
                onClick={() => setAberto(false)}
                className="text-sm text-zinc-500 hover:text-zinc-900 hover:underline"
              >
                {AJUDA_UI.novidades[idioma]}
              </Link>
            </footer>
          </aside>
        </div>
      )}
    </>
  )
}
