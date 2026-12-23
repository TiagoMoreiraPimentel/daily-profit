'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function CancelarAssinatura() {
  const router = useRouter()
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function cancelar() {
    if (!confirm('Cancelar a assinatura? Você mantém o acesso até o vencimento e não haverá novas cobranças.')) {
      return
    }
    setCarregando(true)
    setErro(null)
    try {
      const res = await fetch('/api/assinatura/cancelar', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErro(data.error || 'Erro ao cancelar a assinatura.')
        return
      }
      router.refresh()
    } catch {
      setErro('Erro de conexão ao cancelar.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={cancelar}
        disabled={carregando}
        className="text-xs text-green-800 underline hover:text-green-950 disabled:opacity-50"
      >
        {carregando ? 'Cancelando...' : 'Cancelar assinatura'}
      </button>
      {erro && <p className="text-[11px] text-red-600 mt-1">{erro}</p>}
    </div>
  )
}
