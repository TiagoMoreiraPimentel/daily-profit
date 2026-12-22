'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Props =
  | { modo: 'convite'; pctPadrao: number }
  | { modo: 'ajustar'; pct: number }
  | { modo: 'pagar'; chave: string; pago: boolean }
  | { modo: 'mei'; atividade: string; chave: string; pago: boolean }

async function salvar(corpo: Record<string, unknown>) {
  const res = await fetch('/api/perfil', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  })
  return res.ok
}

export function ReservaImpostoAcoes(props: Props) {
  const router = useRouter()
  const [salvando, setSalvando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [pct, setPct] = useState(props.modo === 'ajustar' ? String(props.pct) : '')

  async function enviar(corpo: Record<string, unknown>) {
    setSalvando(true)
    const ok = await salvar(corpo)
    setSalvando(false)
    if (ok) {
      setEditando(false)
      router.refresh()
    }
  }

  const botao = 'text-xs font-medium px-3 py-2 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-50'

  if (props.modo === 'convite') {
    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={salvando}
          onClick={() => enviar({ reserva_pct: props.pctPadrao })}
          className="text-sm font-semibold px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <span>Guardar</span> <span>{props.pctPadrao}%</span> <span>do lucro</span>
        </button>
        <button type="button" disabled={salvando} onClick={() => enviar({ reserva_pct: 0 })} className={botao}>
          Agora não
        </button>
      </div>
    )
  }

  if (props.modo === 'ajustar') {
    if (!editando) {
      return (
        <button type="button" onClick={() => setEditando(true)} className={botao}>
          <span>{props.pct}%</span> <span>· Ajustar</span>
        </button>
      )
    }
    return (
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void enviar({ reserva_pct: Number(pct.replace(',', '.')) })
        }}
      >
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={50}
          step={1}
          value={pct}
          onChange={(e) => setPct(e.target.value)}
          className="w-16 text-sm border border-zinc-300 rounded-lg px-2 py-1.5"
          aria-label="Percentual da reserva"
        />
        <span className="text-sm text-zinc-500">%</span>
        <button type="submit" disabled={salvando} className={botao}>Salvar</button>
      </form>
    )
  }

  if (props.modo === 'pagar') {
    return (
      <button
        type="button"
        disabled={salvando}
        onClick={() => enviar({ imposto_pago: { chave: props.chave, pago: true } })}
        className={botao}
      >
        Marcar como pago
      </button>
    )
  }

  // MEI: atividade + DAS pago
  return (
    <div className="flex items-center gap-2">
      <select
        value={props.atividade}
        disabled={salvando}
        onChange={(e) => void enviar({ mei_atividade: e.target.value })}
        className="text-xs border border-zinc-200 rounded-lg px-2 py-2 bg-white text-zinc-700"
        aria-label="Atividade do MEI"
      >
        <option value="servicos">Serviços</option>
        <option value="comercio">Comércio</option>
        <option value="ambos">Comércio e serviços</option>
      </select>
      {props.pago ? (
        <button
          type="button"
          disabled={salvando}
          onClick={() => enviar({ imposto_pago: { chave: props.chave, pago: false } })}
          className="text-xs font-semibold px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200"
        >
          <span className="whitespace-nowrap">DAS pago ✓</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={salvando}
          onClick={() => enviar({ imposto_pago: { chave: props.chave, pago: true } })}
          className={botao}
        >
          <span className="whitespace-nowrap">Marcar DAS pago</span>
        </button>
      )}
    </div>
  )
}
