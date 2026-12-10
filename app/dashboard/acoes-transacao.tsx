'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { NovaTransacaoModal } from './nova-transacao-modal'

type Transacao = {
  id: string
  tipo: 'entrada' | 'saida'
  valor: number
  descricao: string | null
  natureza: 'negocio' | 'pessoal'
  categoria: string | null
  carteira_id: string | null
  data: string
}

export function AcoesTransacao({
  transacao,
  tenantId,
}: {
  transacao: Transacao
  tenantId: string
}) {
  const router = useRouter()
  const [editando, setEditando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)

  async function excluir() {
    const confirmar = confirm(
      `Excluir esta transação${transacao.descricao ? ` "${transacao.descricao}"` : ''}?`
    )
    if (!confirmar) return

    setExcluindo(true)
    try {
      const res = await fetch('/api/transactions/excluir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: transacao.id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        console.error('Erro ao excluir:', data)
        alert(data.error || 'Erro ao excluir. Tente novamente.')
        setExcluindo(false)
        return
      }
    } catch (e) {
      console.error('Erro ao excluir:', e)
      alert('Erro ao excluir. Tente novamente.')
      setExcluindo(false)
      return
    }

    router.refresh()
    setExcluindo(false)
  }

  return (
    <>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setEditando(true)}
          disabled={excluindo}
          className="text-zinc-300 hover:text-blue-600 transition-colors p-1 disabled:opacity-50"
          title="Editar transação"
        >
          ✏️
        </button>
        <button
          type="button"
          onClick={excluir}
          disabled={excluindo}
          className="text-zinc-300 hover:text-red-600 transition-colors p-1 disabled:opacity-50"
          title="Excluir transação"
        >
          {excluindo ? '...' : '🗑️'}
        </button>
      </div>

      {editando && (
        <NovaTransacaoModal
          tenantId={tenantId}
          tipoInicial={transacao.tipo}
          dataSelecionada={transacao.data}
          transacaoExistente={transacao}
          onFechar={() => setEditando(false)}
        />
      )}
    </>
  )
}