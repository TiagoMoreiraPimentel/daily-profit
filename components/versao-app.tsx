'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ULTIMA_VERSAO } from '@/lib/novidades'
import { VERSAO, VERSAO_COMPLETA } from '@/lib/versao'

export function VersaoApp({ comLink = true }: { comLink?: boolean }) {
  const [temNovidade, setTemNovidade] = useState(false)

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        setTemNovidade(localStorage.getItem('dp-versao-vista') !== ULTIMA_VERSAO)
      } catch {
        // noop
      }
    }, 0)
    return () => window.clearTimeout(id)
  }, [])

  const conteudo = (
    <>
      <span>v{VERSAO}</span>
      {temNovidade && (
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
      )}
    </>
  )

  const classes = 'inline-flex items-center gap-1.5 text-[11px] text-zinc-400'

  if (!comLink) return <span className={classes}>{conteudo}</span>

  return (
    <Link
      href="/novidades"
      className={`${classes} hover:text-zinc-700 transition-colors`}
      title={temNovidade ? 'Novidades' : VERSAO_COMPLETA}
    >
      {conteudo}
    </Link>
  )
}
