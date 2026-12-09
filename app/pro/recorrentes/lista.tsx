'use client'

import { useEffect, useState, useImperativeHandle, forwardRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import { Button } from '@/components/ui/button'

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
    return `Parcelado ${pagas}/${total} • dia ${r.dia_do_mes}${inicio ? ` • início ${inicio}` : ''}`
  }
  return `Todo dia ${r.dia_do_mes}`
}

export const RecorrentesLista = forwardRef<
  RecorrentesListaHandle,
  { tenantId: string }
>(function RecorrentesLista({ tenantId }, ref) {
  const router = useRouter()
  const supabase = createClient()
  const [recorrentes, setRecorrentes] = useState<Recorrente[]>([])
  const [loading, setLoading] = useState(true)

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

  // Expõe o método "recarregar" para o componente pai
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
                {descricaoFrequencia(r)} •{' '}
                <span className={r.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'}>
                  {r.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(Number(r.valor))}
                </span>
              </p>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleAtivo(r.id, r.ativo)}
                title={r.ativo ? 'Desativar' : 'Ativar'}
              >
                {r.ativo ? '⏸' : '▶'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => remover(r.id)}
                title="Remover"
              >
                🗑
              </Button>
            </div>
          </li>
        )
      })}
    </ul>
  )
})
