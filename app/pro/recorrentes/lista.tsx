'use client'

import { useEffect, useState, useImperativeHandle, forwardRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import { Button } from '@/components/ui/button'
import { getHojeBR } from '@/lib/date'

type Recorrente = {
  id: string
  descricao: string
  valor: number
  tipo: 'entrada' | 'saida'
  dia_do_mes: number
  ativo: boolean
  frequencia?: 'mensal' | 'parcelado' | 'unico' | null
  data_inicio?: string | null
  total_parcelas?: number | null
  parcelas_pagas?: number | null
}

export type RecorrentesListaHandle = {
  recarregar: () => void
}

type Carteira = { id: string; nome: string }
type Categoria = { id: string; nome: string }

function formatarMoeda(valor: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor)
}

function formatarDataBR(iso?: string | null) {
  if (!iso) return null
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

function descricaoFrequencia(r: Recorrente) {
  const freq = r.frequencia ?? 'mensal'
  if (freq === 'unico') {
    return `Uma vez em ${formatarDataBR(r.data_inicio) ?? `dia ${r.dia_do_mes}`}`
  }
  if (freq === 'parcelado') {
    const total = r.total_parcelas ?? 0
    const pagas = r.parcelas_pagas ?? 0
    const inicio = formatarDataBR(r.data_inicio)
    return `Parcelado ${pagas}/${total} ? dia ${r.dia_do_mes}${inicio ? ` ? início ${inicio}` : ''}`
  }
  return `Todo dia ${r.dia_do_mes}`
}

export const RecorrentesLista = forwardRef<
  RecorrentesListaHandle,
  { tenantId: string; carteiras: Carteira[]; categorias: Categoria[] }
>(function RecorrentesLista({ tenantId, carteiras, categorias }, ref) {
  const router = useRouter()
  const supabase = createClient()
  const [recorrentes, setRecorrentes] = useState<Recorrente[]>([])
  const [loading, setLoading] = useState(true)
  const [registrandoId, setRegistrandoId] = useState<string | null>(null)
  const [modal, setModal] = useState<Recorrente | null>(null)
  const [dataLanc, setDataLanc] = useState('')
  const [natureza, setNatureza] = useState<'negocio' | 'pessoal'>('negocio')
  const [carteiraId, setCarteiraId] = useState('')
  const [categoria, setCategoria] = useState('')
  const [erroModal, setErroModal] = useState<string | null>(null)

  async function carregar() {
    setLoading(true)
    const { data, error } = await supabase
      .from('recurring')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('criado_em', { ascending: false })

    if (!error) setRecorrentes((data ?? []) as Recorrente[])
    setLoading(false)
  }

  useImperativeHandle(ref, () => ({
    recarregar: carregar,
  }))

  useEffect(() => {
    carregar()
  }, [tenantId])

  async function remover(id: string) {
    if (!confirm('Remover este lançamento?')) return
    await supabase.from('recurring').delete().eq('id', id)
    carregar()
    router.refresh()
  }

  async function toggleAtivo(id: string, ativo: boolean) {
    await supabase.from('recurring').update({ ativo: !ativo }).eq('id', id)
    carregar()
    router.refresh()
  }

  function abrirRegistro(r: Recorrente) {
    setModal(r)
    setDataLanc(getHojeBR())
    setNatureza('negocio')
    setCarteiraId('')
    setCategoria('')
    setErroModal(null)
  }

  async function confirmarRegistro() {
    if (!modal) return
    setRegistrandoId(modal.id)
    setErroModal(null)
    try {
      const res = await fetch('/api/pro/recorrentes/registrar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: modal.id,
          data: dataLanc,
          natureza,
          carteira_id: carteiraId || null,
          categoria: categoria || null,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErroModal(data.error || 'Erro ao registrar lançamento.')
        return
      }
      setModal(null)
      await carregar()
      router.refresh()
    } finally {
      setRegistrandoId(null)
    }
  }

  if (loading) {
    return <p className="text-sm text-zinc-500 text-center py-4">Carregando...</p>
  }

  if (recorrentes.length === 0) {
    return (
      <p className="text-sm text-zinc-500 text-center py-4">
        Nenhum lançamento futuro cadastrado ainda.
      </p>
    )
  }

  return (
    <>
      <ul className="divide-y divide-zinc-100">
        {recorrentes.map((r) => {
          const freq = r.frequencia ?? 'mensal'
          const concluido =
            !r.ativo && freq !== 'mensal' && (r.parcelas_pagas ?? 0) >= (r.total_parcelas ?? (freq === 'unico' ? 1 : 0))

          return (
            <li key={r.id} className="py-3 flex items-center justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-900 truncate">
                  {r.descricao}
                  {!r.ativo && (
                    <span className="ml-2 text-xs text-zinc-400">
                      ({concluido ? 'concluído' : 'inativo'})
                    </span>
                  )}
                </p>
                <p className="text-xs text-zinc-500">
                  {descricaoFrequencia(r)} ?{' '}
                  <span className={r.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'}>
                    {r.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(Number(r.valor))}
                  </span>
                </p>
              </div>
              <div className="flex gap-1 flex-wrap justify-end">
                {r.ativo && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => abrirRegistro(r)}
                    disabled={registrandoId === r.id}
                    title="Registrar no histórico agora"
                  >
                    {registrandoId === r.id ? '...' : 'Lan?ar'}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleAtivo(r.id, r.ativo)}
                  title={r.ativo ? 'Desativar' : 'Ativar'}
                >
                  {r.ativo ? 'Pausar' : 'Ativar'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => remover(r.id)}
                  title="Remover"
                >
                  Remover
                </Button>
              </div>
            </li>
          )
        })}
      </ul>

      {modal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => !registrandoId && setModal(null)}>
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">Registrar no histórico</h3>
                <p className="text-xs text-zinc-500 mt-1 truncate">
                  {modal.descricao} ? {modal.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(Number(modal.valor))}
                </p>
              </div>
              <button type="button" onClick={() => !registrandoId && setModal(null)} className="text-zinc-400 hover:text-zinc-700 text-xl leading-none">?</button>
            </div>

            {erroModal && <div className="mb-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">{erroModal}</div>}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Data</label>
                <input type="date" value={dataLanc} onChange={(e) => setDataLanc(e.target.value)} className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm" />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Natureza</label>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setNatureza('negocio')} className={`h-9 rounded-lg text-sm font-medium border ${natureza === 'negocio' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-200'}`}>Negócio</button>
                  <button type="button" onClick={() => setNatureza('pessoal')} className={`h-9 rounded-lg text-sm font-medium border ${natureza === 'pessoal' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-200'}`}>Pessoal</button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Carteira (opcional)</label>
                <select value={carteiraId} onChange={(e) => setCarteiraId(e.target.value)} className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm bg-white">
                  <option value="">Sem carteira</option>
                  {carteiras.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Categoria (opcional)</label>
                <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm bg-white">
                  <option value="">Sem categoria</option>
                  {categorias.map((c) => <option key={c.id} value={c.nome}>{c.nome}</option>)}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <Button type="button" variant="outline" onClick={() => setModal(null)} disabled={!!registrandoId}>Cancelar</Button>
              <Button type="button" variant="brand" onClick={confirmarRegistro} disabled={!!registrandoId}>
                {registrandoId ? 'Registrando...' : 'Confirmar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
})
