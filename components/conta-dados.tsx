'use client'

import { useState } from 'react'

/** "Seus dados": baixar tudo em JSON e excluir a conta (com confirmação digitada). */
export function ContaDados() {
  const [abrindo, setAbrindo] = useState(false)
  const [texto, setTexto] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const ok = ['EXCLUIR', 'DELETE'].includes(texto.trim().toUpperCase())

  async function excluir() {
    setSalvando(true)
    setErro(null)
    const res = await fetch('/api/conta/excluir', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmacao: texto }),
    })
    const data = await res.json().catch(() => ({}))
    setSalvando(false)
    if (!res.ok) {
      setErro(data.error || 'Erro ao excluir a conta.')
      return
    }
    window.location.href = '/'
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 mt-6 max-w-2xl">
      <h2 className="text-lg font-semibold text-zinc-900 mb-1">Seus dados</h2>
      <p className="text-sm text-zinc-600 mb-4">Baixe uma cópia de tudo o que você registrou ou exclua a sua conta.</p>
      <div className="flex flex-wrap gap-2">
        <a
          href="/api/conta/exportar"
          className="text-sm font-medium px-4 py-2 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
        >
          Baixar meus dados
        </a>
        {!abrindo && (
          <button
            type="button"
            onClick={() => setAbrindo(true)}
            className="text-sm font-medium px-4 py-2 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
          >
            Excluir minha conta
          </button>
        )}
      </div>
      {abrindo && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800 font-medium mb-1">Isso apaga todos os seus lançamentos, carteiras, metas e o seu login. Não dá para desfazer.</p>
          <p className="text-xs text-red-700 mb-3">Para confirmar, digite EXCLUIR abaixo.</p>
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-label="Confirmação"
            autoComplete="off"
            className="w-full h-10 rounded-lg border border-red-300 bg-white px-3 text-sm mb-3"
          />
          {erro && <p className="text-xs text-red-700 mb-2">{erro}</p>}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => { setAbrindo(false); setTexto('') }} className="text-sm px-4 py-2 rounded-lg border border-zinc-200 bg-white">
              Cancelar
            </button>
            <button
              type="button"
              disabled={!ok || salvando}
              onClick={excluir}
              className="text-sm font-semibold px-4 py-2 rounded-lg bg-red-600 text-white disabled:opacity-40"
            >
              {salvando ? 'Excluindo...' : 'Excluir conta'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
