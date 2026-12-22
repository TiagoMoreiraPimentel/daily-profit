'use client'

import { useState } from 'react'
import { NovaTransacaoModal } from './nova-transacao-modal'

export function BotoesTransacao({
  tenantId,
  dataSelecionada,
}: {
  tenantId: string
  dataSelecionada: string
}) {
  const [modal, setModal] = useState<'entrada' | 'saida' | null>(null)
  const [menu, setMenu] = useState(false)

  return (
    <>
      {/* Um botão só (antes eram dois, + e −, cobrindo os valores no celular). Toque abre a escolha. */}
      <div data-tour="nova-transacao" className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-40 flex flex-col items-end gap-2">
        {menu && (
          <>
            <button
              type="button"
              onClick={() => { setMenu(false); setModal('entrada') }}
              className="flex items-center gap-2 pl-4 pr-5 h-12 rounded-full bg-emerald-600 text-white shadow-lg text-sm font-semibold active:scale-95"
            >
              <span className="text-lg leading-none">↑</span> Entrada
            </button>
            <button
              type="button"
              onClick={() => { setMenu(false); setModal('saida') }}
              className="flex items-center gap-2 pl-4 pr-5 h-12 rounded-full bg-red-600 text-white shadow-lg text-sm font-semibold active:scale-95"
            >
              <span className="text-lg leading-none">↓</span> Saída
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setMenu((m) => !m)}
          className={`w-14 h-14 rounded-full text-white shadow-lg transition-all flex items-center justify-center text-3xl font-light active:scale-95 ${menu ? 'bg-zinc-800 rotate-45' : 'bg-emerald-600 shadow-emerald-600/30 hover:bg-emerald-700'}`}
          title="Novo lançamento"
          aria-label="Novo lançamento"
          aria-expanded={menu}
        >
          +
        </button>
      </div>

      {modal && (
        <NovaTransacaoModal
          tenantId={tenantId}
          tipoInicial={modal}
          dataSelecionada={dataSelecionada}
          onFechar={() => setModal(null)}
        />
      )}
    </>
  )
}