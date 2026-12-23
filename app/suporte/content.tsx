'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/empty-state'
import { formatDate, useLanguage } from '@/lib/i18n'
import type { Ticket, TicketMensagem } from '@/lib/suporte'

function classeStatus(status: Ticket['status']) {
  if (status === 'respondido') return 'bg-emerald-100 text-emerald-700'
  if (status === 'fechado') return 'bg-zinc-100 text-zinc-600'
  return 'bg-amber-100 text-amber-800'
}

function rotuloStatus(status: Ticket['status']) {
  if (status === 'respondido') return 'Respondido'
  if (status === 'fechado') return 'Fechado'
  return 'Aguardando suporte'
}

export function SuporteContent({
  tickets,
  mensagens,
}: {
  tickets: Ticket[]
  mensagens: TicketMensagem[]
}) {
  const router = useRouter()
  const { locale, localidade } = useLanguage()
  const formatarData = (iso: string) =>
    formatDate(iso, locale, { dateStyle: 'short', timeStyle: 'short' }, localidade)

  const [novoAberto, setNovoAberto] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const [aberto, setAberto] = useState<string | null>(null)
  const [resposta, setResposta] = useState('')
  const [respondendo, setRespondendo] = useState(false)

  const porTicket = useMemo(() => {
    const mapa = new Map<string, TicketMensagem[]>()
    for (const m of mensagens) {
      const lista = mapa.get(m.ticket_id) ?? []
      lista.push(m)
      mapa.set(m.ticket_id, lista)
    }
    return mapa
  }, [mensagens])

  // Ao abrir a tela, as atividades já vistas somem do badge do menu.
  useEffect(() => {
    fetch('/api/suporte/vistos', { method: 'POST' })
      .then(() => window.dispatchEvent(new Event('dp:suporte')))
      .catch(() => {})
  }, [])

  async function abrirTicket(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      const res = await fetch('/api/suporte/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titulo, descricao }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErro(data.error || 'Erro ao abrir o ticket.')
        return
      }
      setTitulo('')
      setDescricao('')
      setNovoAberto(false)
      router.refresh()
    } finally {
      setEnviando(false)
    }
  }

  async function responder(ticketId: string) {
    if (!resposta.trim()) return
    setErro(null)
    setRespondendo(true)
    try {
      const res = await fetch('/api/suporte/mensagens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket_id: ticketId, mensagem: resposta }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErro(data.error || 'Erro ao enviar a mensagem.')
        return
      }
      setResposta('')
      router.refresh()
    } finally {
      setRespondendo(false)
    }
  }

  async function mudarStatus(ticketId: string, status: 'aberto' | 'fechado') {
    await fetch('/api/suporte/status', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket_id: ticketId, status }),
    })
    router.refresh()
  }

  async function fecharTicket(ticketId: string) {
    if (!confirm('Fechar este ticket? Você pode abrir outro se precisar.')) return
    await mudarStatus(ticketId, 'fechado')
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 mb-2">Suporte</h1>
          <p className="text-zinc-500 text-sm">
            Abra um ticket e converse com a equipe por aqui. Nós respondemos dentro do app.
          </p>
        </div>
        <Button variant="brand" onClick={() => setNovoAberto((v) => !v)}>
          + Abrir ticket
        </Button>
      </div>

      {erro && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-4">
          {erro}
        </div>
      )}

      {novoAberto && (
        <form onSubmit={abrirTicket} className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-5 mb-6 space-y-3">
          <div className="space-y-2">
            <Label htmlFor="ticketTitulo">Título</Label>
            <Input
              id="ticketTitulo"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Erro ao importar extrato"
              maxLength={120}
              required
              disabled={enviando}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ticketDescricao">Descrição</Label>
            <textarea
              id="ticketDescricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Conte o que aconteceu, em qual tela e o que você esperava."
              rows={4}
              maxLength={4000}
              required
              disabled={enviando}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setNovoAberto(false)} disabled={enviando}>
              Cancelar
            </Button>
            <Button type="submit" variant="brand" disabled={enviando}>
              {enviando ? 'Enviando...' : 'Abrir ticket'}
            </Button>
          </div>
        </form>
      )}

      {tickets.length === 0 ? (
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm">
          <EmptyState
            icone="💬"
            titulo="Nenhum ticket ainda."
            descricao="Precisa de ajuda? Abra um ticket e a equipe responde por aqui."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => {
            const thread = porTicket.get(ticket.id) ?? []
            const expandido = aberto === ticket.id
            return (
              <div key={ticket.id} className="bg-white rounded-xl border border-zinc-200/80 shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => { setAberto(expandido ? null : ticket.id); setResposta('') }}
                  className="w-full text-left p-4 hover:bg-zinc-50 transition-colors"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${classeStatus(ticket.status)}`}>
                      {rotuloStatus(ticket.status)}
                    </span>
                    <span className="text-xs text-zinc-400">{formatarData(ticket.atualizado_em)}</span>
                  </div>
                  <p className="text-sm font-semibold text-zinc-900 mt-1.5 truncate">{ticket.titulo}</p>
                  {!expandido && (
                    <p className="text-xs text-zinc-500 mt-0.5 truncate">{ticket.descricao}</p>
                  )}
                </button>

                {expandido && (
                  <div className="border-t border-zinc-100 p-4 space-y-3">
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-emerald-600 text-white px-4 py-2.5">
                        <p className="text-[11px] opacity-80 mb-0.5">Você · {formatarData(ticket.criado_em)}</p>
                        <p className="text-sm whitespace-pre-wrap">{ticket.descricao}</p>
                      </div>
                    </div>

                    {thread.map((m) => (
                      <div key={m.id} className={`flex ${m.autor_tipo === 'usuario' ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${
                            m.autor_tipo === 'usuario'
                              ? 'rounded-br-sm bg-emerald-600 text-white'
                              : 'rounded-bl-sm bg-zinc-100 text-zinc-800'
                          }`}
                        >
                          <p className="text-[11px] opacity-80 mb-0.5">
                            {m.autor_tipo === 'usuario' ? 'Você' : 'Suporte'} · {formatarData(m.criado_em)}
                          </p>
                          <p className="text-sm whitespace-pre-wrap">{m.mensagem}</p>
                        </div>
                      </div>
                    ))}

                    {ticket.status !== 'fechado' ? (
                      <div className="pt-2 border-t border-zinc-100 space-y-2">
                        <textarea
                          value={resposta}
                          onChange={(e) => setResposta(e.target.value)}
                          rows={3}
                          maxLength={4000}
                          placeholder="Escreva uma resposta..."
                          disabled={respondendo}
                          className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <div className="flex justify-between gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => fecharTicket(ticket.id)}
                          >
                            Fechar ticket
                          </Button>
                          <Button
                            size="sm"
                            variant="brand"
                            onClick={() => responder(ticket.id)}
                            disabled={respondendo || !resposta.trim()}
                          >
                            {respondendo ? 'Enviando...' : 'Responder'}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-zinc-500">Este ticket foi fechado.</p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => mudarStatus(ticket.id, 'aberto')}
                        >
                          Reabrir ticket
                        </Button>
                      </div>
                    )}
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
