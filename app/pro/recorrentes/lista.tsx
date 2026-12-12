'use client'

import { useEffect, useState, useImperativeHandle, forwardRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import { Button } from '@/components/ui/button'
import { DateField } from '@/components/date-field'
import { getHojeLocalidade } from '@/lib/date'
import { EmptyState } from '@/components/empty-state'
import {
  addMonthsClamped,
  statusRecorrente,
  type EstadoRecorrente,
  type FrequenciaRecorrente,
  type StatusRecorrente,
} from '@/lib/recorrentes'
import { formatDateOnlyLocalidade, formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import { type Localidade } from '@/lib/localidade'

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
  proximo_vencimento?: string | null
}

export type RecorrentesListaHandle = {
  recarregar: () => void
}

type Carteira = { id: string; nome: string }
type Categoria = { id: string; nome: string }

function formatarDataLocalidade(iso?: string | null, localidade: Localidade = 'BR') {
  if (!iso) return null
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return formatDateOnlyLocalidade(iso, localidade)
}

function descricaoFrequencia(r: Recorrente, localidade: Localidade = 'BR') {
  const freq = r.frequencia ?? 'mensal'
  if (freq === 'unico') {
    return `Uma vez em ${formatarDataLocalidade(r.data_inicio, localidade) ?? `dia ${r.dia_do_mes}`}`
  }
  if (freq === 'parcelado') {
    const total = r.total_parcelas ?? 0
    const pagas = r.parcelas_pagas ?? 0
    const inicio = formatarDataLocalidade(r.data_inicio, localidade)
    return `Parcelado ${pagas}/${total} • dia ${r.dia_do_mes}${inicio ? ` • início ${inicio}` : ''}`
  }
  return `Todo dia ${r.dia_do_mes}`
}

const ORDEM_ESTADO: Record<EstadoRecorrente, number> = {
  vencido: 0,
  'vence-hoje': 1,
  'em-dia': 2,
  quitado: 3,
}

function classeBadge(st: StatusRecorrente) {
  if (st.estado === 'vencido') return 'bg-red-100 text-red-700'
  if (st.estado === 'vence-hoje') return 'bg-amber-100 text-amber-800'
  if (st.estado === 'quitado') return 'bg-zinc-100 text-zinc-600'
  return 'bg-emerald-100 text-emerald-700'
}

export const RecorrentesLista = forwardRef<
  RecorrentesListaHandle,
  { tenantId: string; carteiras: Carteira[]; categorias: Categoria[] }
>(function RecorrentesLista({ tenantId, carteiras, categorias }, ref) {
  const router = useRouter()
  const { t, locale, localidade } = useLanguage()
  const formatarMoeda = (valor: number) => formatMoneyLocalidade(valor, localidade, locale)
  const hoje = getHojeLocalidade(localidade)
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
    await fetch('/api/pro/recorrentes', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    carregar()
    router.refresh()
  }

  function abrirRegistro(r: Recorrente) {
    setModal(r)
    setDataLanc(hoje)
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
      <EmptyState
        icone="🔄"
        titulo="Nenhum lançamento futuro"
        descricao="Cadastre aluguéis, assinaturas e parcelamentos para acompanhar vencimentos e previsões."
        ajudaHref="/ajuda#recorrentes"
      />
    )
  }

  const itens = recorrentes
    .map((r) => ({ r, st: statusRecorrente(r, hoje) }))
    .sort((a, b) => {
      const ordem = ORDEM_ESTADO[a.st.estado] - ORDEM_ESTADO[b.st.estado]
      if (ordem !== 0) return ordem
      if (a.st.vencimento && b.st.vencimento) return a.st.vencimento.localeCompare(b.st.vencimento)
      if (a.st.vencimento) return -1
      if (b.st.vencimento) return 1
      return 0
    })

  const vencidos = itens.filter(({ st }) => st.estado === 'vencido')
  const totalVencido = vencidos.reduce(
    (acc, { r, st }) => acc + Number(r.valor) * Math.max(st.ocorrenciasVencidas, 1),
    0
  )

  const stModal = modal ? statusRecorrente(modal, hoje) : null
  const freqModal = (modal?.frequencia ?? 'mensal') as FrequenciaRecorrente
  const pagasModal = modal?.parcelas_pagas ?? 0

  const rotuloVencido = (st: StatusRecorrente) =>
    st.diasAtraso === 1 ? t('Vencido há 1 dia') : t(`Vencido há ${st.diasAtraso} dias`)

  return (
    <>
      {vencidos.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          <span className="font-medium">
            {vencidos.length === 1
              ? t('1 lançamento vencido')
              : t(`${vencidos.length} lançamentos vencidos`)}
          </span>
          <span>
            {t('Total vencido')}: <b>{formatarMoeda(totalVencido)}</b>
          </span>
        </div>
      )}

      <ul className="divide-y divide-zinc-100">
        {itens.map(({ r, st }) => {
          const freq = r.frequencia ?? 'mensal'
          const total = st.totalParcelas ?? 0
          const pagas = r.parcelas_pagas ?? 0
          const progresso = total > 0 ? Math.min(100, (pagas / total) * 100) : 0

          return (
            <li key={r.id} className="py-3 flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-900 truncate">
                  {r.descricao}
                </p>
                <p className="text-xs text-zinc-500">
                  {descricaoFrequencia(r, localidade)} •{' '}
                  <span className={r.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'}>
                    {r.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(Number(r.valor))}
                  </span>
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span className={`px-2 py-0.5 rounded-full font-medium ${classeBadge(st)}`}>
                    {st.estado === 'quitado'
                      ? t('Quitado')
                      : st.estado === 'vencido'
                        ? rotuloVencido(st)
                        : st.estado === 'vence-hoje'
                          ? t('Vence hoje')
                          : t('Em dia')}
                  </span>
                  {st.vencimento && st.estado !== 'quitado' && (
                    <span className="text-zinc-500">
                      {st.estado === 'vencido' ? t('Vencimento') : t('Próximo')}:{' '}
                      {formatarDataLocalidade(st.vencimento, localidade)}
                    </span>
                  )}
                  {freq === 'parcelado' && st.ocorrenciasVencidas > 0 && (
                    <span className="text-red-600 font-medium">
                      {st.ocorrenciasVencidas === 1
                        ? t('1 parcela vencida')
                        : t(`${st.ocorrenciasVencidas} parcelas vencidas`)}
                    </span>
                  )}
                  {freq === 'mensal' && st.ocorrenciasVencidas > 1 && (
                    <span className="text-red-600 font-medium">
                      {t(`${st.ocorrenciasVencidas} competências em atraso`)}
                    </span>
                  )}
                </div>
                {freq === 'parcelado' && total > 0 && (
                  <div className="mt-2 flex items-center gap-2 max-w-xs">
                    <div className="h-1.5 flex-1 rounded bg-zinc-100 overflow-hidden">
                      <div
                        className={`h-full ${st.estado === 'vencido' ? 'bg-red-500' : 'bg-emerald-500'}`}
                        style={{ width: `${progresso}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-zinc-500">
                      {pagas}/{total}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex gap-1 flex-wrap justify-end">
                {r.ativo && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => abrirRegistro(r)}
                    disabled={registrandoId === r.id}
                    title="Dar baixa"
                  >
                    {registrandoId === r.id ? '...' : t('Dar baixa')}
                  </Button>
                )}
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

      {modal && stModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => !registrandoId && setModal(null)}>
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">{t('Dar baixa')}</h3>
                <p className="text-xs text-zinc-500 mt-1 truncate">
                  {modal.descricao} • {modal.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(Number(modal.valor))}
                </p>
              </div>
              <button type="button" onClick={() => !registrandoId && setModal(null)} className="text-zinc-400 hover:text-zinc-700 text-xl leading-none">×</button>
            </div>

            {erroModal && <div className="mb-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">{erroModal}</div>}

            <div className="mb-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs">
              <p className="font-medium text-zinc-800">
                {freqModal === 'parcelado'
                  ? `${t('Parcela')} ${stModal.parcelaAtual}/${stModal.totalParcelas} · ${t('vence')} ${formatarDataLocalidade(stModal.vencimento, localidade)}`
                  : freqModal === 'unico'
                    ? `${t('Única')} · ${t('vence')} ${formatarDataLocalidade(stModal.vencimento, localidade)}`
                    : `${t('Competência')} ${(stModal.competencia ?? '').split('-').reverse().join('/')} · ${t('vence')} ${formatarDataLocalidade(stModal.vencimento, localidade)}`}
              </p>
              {stModal.estado === 'vencido' && (
                <p className="text-red-600 font-medium mt-1">{rotuloVencido(stModal)}</p>
              )}
              <p className="text-zinc-500 mt-1">
                {freqModal === 'parcelado'
                  ? stModal.totalParcelas && pagasModal + 1 >= stModal.totalParcelas
                    ? t('Após confirmar: Quitado')
                    : t(`Após confirmar: ${pagasModal + 1}/${stModal.totalParcelas} pagas`)
                  : freqModal === 'unico'
                    ? t('Após confirmar: Quitado')
                    : t(
                        `Após confirmar: Próximo ${formatarDataLocalidade(
                          addMonthsClamped(stModal.vencimento ?? hoje, 1),
                          localidade
                        )}`
                      )}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">{t('Data do pagamento')}</label>
                <DateField value={dataLanc} onChange={setDataLanc} className="w-full" />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">{t('Natureza')}</label>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setNatureza('negocio')} className={`h-9 rounded-lg text-sm font-medium border ${natureza === 'negocio' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-200'}`}>{t('Negócio')}</button>
                  <button type="button" onClick={() => setNatureza('pessoal')} className={`h-9 rounded-lg text-sm font-medium border ${natureza === 'pessoal' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-200'}`}>{t('Pessoal')}</button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">{t('Carteira (opcional)')}</label>
                <select value={carteiraId} onChange={(e) => setCarteiraId(e.target.value)} className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm bg-white">
                  <option value="">{t('Sem carteira')}</option>
                  {carteiras.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">{t('Categoria (opcional)')}</label>
                <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="w-full h-10 rounded-lg border border-zinc-300 px-3 text-sm bg-white">
                  <option value="">{t('Sem categoria')}</option>
                  {categorias.map((c) => <option key={c.id} value={c.nome}>{c.nome}</option>)}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <Button type="button" variant="outline" onClick={() => setModal(null)} disabled={!!registrandoId}>{t('Cancelar')}</Button>
              <Button type="button" variant="brand" onClick={confirmarRegistro} disabled={!!registrandoId}>
                {registrandoId ? t('Registrando...') : t('Confirmar baixa')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
})
