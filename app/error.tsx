'use client'

// SOX 22/12: tela de erro amigável (antes aparecia a tela genérica do Next).
// O texto em português passa pelo tradutor do app, então a conta em inglês vê em inglês.

import Link from 'next/link'
import { useEffect } from 'react'

export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6">
      <div className="max-w-sm w-full text-center bg-white border border-zinc-200 rounded-2xl p-8 shadow-sm">
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-xl font-bold">
          !
        </div>
        <h1 className="text-lg font-semibold text-zinc-900">Algo deu errado</h1>
        <p className="text-sm text-zinc-500 mt-2">
          Não conseguimos carregar esta tela. Seus dados estão seguros. Tente de novo em alguns segundos.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold py-2.5 transition-colors"
          >
            Tentar de novo
          </button>
          <Link
            href="/dashboard"
            className="w-full rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-50 text-sm font-medium py-2.5 transition-colors"
          >
            Voltar para o início
          </Link>
        </div>
        {error.digest && <p className="text-[11px] text-zinc-400 mt-4" data-no-translate>{error.digest}</p>}
      </div>
    </div>
  )
}
