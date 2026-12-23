'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { formatDateOnlyLocalidade, type Localidade } from '@/lib/localidade'
import type { Ticket, TicketMensagem } from '@/lib/suporte'

function formatarDataHora(iso: string, localidade: Localidade): string {
  const data = formatDateOnlyLocalidade(iso.slice(0, 10), localidade)
  const hora = new Date(iso).toLocaleTimeString(localidade === 'EUA' ? 'en-US' : 'pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: localidade === 'EUA' ? 'America/New_York' : 'America/Sao_Paulo',
  })
  return `${data} ${hora}`
}

function classeStatus(status: Ticket['status']) {
  if (status === 'respondido') return 'bg-emerald-100 text-emerald-700'
  if (status === 'fechado') return 'bg-zinc-100 text-zinc-600'
  return 'bg-amber-100 text-amber-800'
}

const FILTROS = ['todos', 'aberto', 'respondido', 'fechado'] as const

export function AdminSuporteContent({
  tickets,
  mensagens,
  nomesTenant,
}: {
  tickets: Ticket[]
  mensagens: TicketMensagem[]
  nomesTenant: Record<string, string>
}) {
  const router = useRouter()
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]>('todos')
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)
  const [resposta, setResposta] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const porTicket = useMemo(() => {
    const mapa = new Map<string, TicketMensagem[]>()
    for (const m of mensagens) {
      const lista = mapa.get(m.ticket_id) ?? []
      lista.push(m)
      mapa.set(m.ticket_id, lista)
    }
    return mapa
  }, [mensagens])

  const abertos = tickets.filter((t) => t.status === 'aberto').length
  const respondidos = tickets.filter((t) => t.status === 'respondido').length
  const fechados = tickets.filter((t) => t.status === 'fechado').length

  // Ao abrir a tela, as atividades já vistas somem do badge do menu.
  useEffect(() => {
    fetch('/api/suporte/vistos', { method: 'POST' })
      .then(() => window.dispatchEvent(new Event('dp:suporte')))
      .catch(() => {})
  }, [])

  const filtrados = tickets
    .filter((t) => filtro === 'todos' || t.status === filtro)
    .filter((t) => {
      if (!busca.trim()) return true
      const alvo = `${t.titulo} ${t.descricao} ${t.contato_email ?? ''} ${nomesTenant[t.tenant_id] ?? ''}`.toLowerCase()
      return alvo.includes(busca.toLowerCase())
    })

  async function responder(ticketId: string) {
    if (!resposta.trim()) return
    setErro(null)
    setEnviando(true)
    try {
      const res = await fetch('/api/suporte/mensagens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket_id: ticketId, mensagem: resposta }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErro(data.error || 'Erro ao responder.')
        return
      }
      setResposta('')
      router.refresh()
    } finally {
      setEnviando(false)
    }
  }

  async function mudarStatus(ticketId: string, status: Ticket['status']) {
    await fetch('/api/suporte/status', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket_id: ticketId, status }),
    })
    router.refresh()
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Suporte</h1>
        <p className="text-zinc-500 text-sm">
          Tickets de todos os clientes.{' '}
          <b className="text-amber-700">{abertos}</b> <span>aguardando</span>
          {' · '}
          <b className="text-emerald-700">{respondidos}</b> <span>respondidos</span>
          {' · '}
          <b className="text-zinc-500">{fechados}</b> <span>fechados</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por título, e-mail ou negócio"
          className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 flex-1 min-w-[220px]"
        />
        <div className="flex gap-1 flex-wrap">
          {FILTROS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFiltro(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                filtro === f
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
              }`}
            >
              {f === 'todos' ? 'Todos' : f === 'aberto' ? 'Aguardando' : f === 'respondido' ? 'Respondidos' : 'Fechados'}
            </button>
          ))}
        </div>
      </div>

      {erro && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-4">
          {erro}
        </div>
      )}

      {filtrados.length === 0 ? (
        <p className="text-sm text-zinc-500 text-center py-10">Nenhum ticket encontrado.</p>
      ) : (
        <div className="space-y-3">
          {filtrados.map((ticket) => {
            const thread = porTicket.get(ticket.id) ?? []
            const expandido = aberto === ticket.id
            const localidade: Localidade = 'BR'
            return (
              <div key={ticket.id} className="bg-white rounded-xl border border-zinc-200/80 shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => { setAberto(expandido ? null : ticket.id); setResposta('') }}
                  className="w-full text-left p-4 hover:bg-zinc-50 transition-colors"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${classeStatus(ticket.status)}`}>
                      {ticket.status}
                    </span>
                    <span className="text-xs font-medium text-zinc-700">
                      {nomesTenant[ticket.tenant_id] ?? 'Cliente'}
                    </span>
                    <span className="text-xs text-zinc-400">{formatarDataHora(ticket.atualizado_em, localidade)}</span>
                  </div>
                  <p className="text-sm font-semibold text-zinc-900 mt-1.5 truncate">{ticket.titulo}</p>
                  {!expandido && <p className="text-xs text-zinc-500 mt-0.5 truncate">{ticket.descricao}</p>}
                </button>

                {expandido && (
                  <div className="border-t border-zinc-100 p-4 space-y-3">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                      <span>📧 {ticket.contato_email ?? 'sem e-mail'}</span>
                      <span>📱 {ticket.contato_telefone ?? 'sem telefone'}</span>
                      <span>Aberto em {formatarDataHora(ticket.criado_em, localidade)}</span>
                    </div>

                    <div className="rounded-xl bg-zinc-50 border border-zinc-100 p-3">
                      <p className="text-[11px] text-zinc-400 mb-1">Cliente · {formatarDataHora(ticket.criado_em, localidade)}</p>
                      <p className="text-sm text-zinc-800 whitespace-pre-wrap">{ticket.descricao}</p>
                    </div>

                    {thread.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl p-3 border ${
                          m.autor_tipo === 'super'
                            ? 'bg-emerald-50 border-emerald-100'
                            : 'bg-zinc-50 border-zinc-100'
                        }`}
                      >
                        <p className="text-[11px] text-zinc-400 mb-1">
                          {m.autor_tipo === 'super' ? 'Suporte' : 'Cliente'} · {formatarDataHora(m.criado_em, localidade)}
                        </p>
                        <p className="text-sm text-zinc-800 whitespace-pre-wrap">{m.mensagem}</p>
                      </div>
                    ))}

                    <div className="pt-2 border-t border-zinc-100 space-y-2">
                      <textarea
                        value={resposta}
                        onChange={(e) => setResposta(e.target.value)}
                        rows={3}
                        maxLength={4000}
                        placeholder="Responder ao cliente..."
                        disabled={enviando}
                        className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <div className="flex flex-wrap justify-between gap-2">
                        <label className="flex items-center gap-1.5 text-xs text-zinc-500">
                          <span>Status</span>
                          <select
                            value={ticket.status}
                            onChange={(e) => mudarStatus(ticket.id, e.target.value as Ticket['status'])}
                            className="h-8 rounded-lg border border-zinc-300 bg-white px-2 text-xs text-zinc-800"
                          >
                            <option value="aberto">Aguardando suporte</option>
                            <option value="respondido">Aguardando cliente</option>
                            <option value="fechado">Fechado</option>
                          </select>
                        </label>
                        <Button size="sm" variant="brand" onClick={() => responder(ticket.id)} disabled={enviando || !resposta.trim()}>
                          {enviando ? 'Enviando...' : 'Responder'}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
