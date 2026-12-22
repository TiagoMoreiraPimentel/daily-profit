'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DateField } from '@/components/date-field'
import { formatDateOnlyLocalidade, formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import { parseOfxAmountEUA } from '@/lib/ofx'
import { EmptyState } from '@/components/empty-state'
import type {
  AporteMeta,
  Meta,
  NaturezaMeta,
  PeriodicidadeMeta,
  ProgressoMeta,
  TipoMeta,
} from '@/lib/metas'

export type MetaComProgresso = {
  meta: Meta
  progresso: ProgressoMeta
  aportes: AporteMeta[]
}

const TIPOS: Array<{ valor: TipoMeta; emoji: string; label: string }> = [
  { valor: 'economia', emoji: '💰', label: 'Economia' },
  { valor: 'receita', emoji: '📈', label: 'Receita' },
  { valor: 'lucro', emoji: '🎯', label: 'Lucro' },
  { valor: 'limite', emoji: '🚦', label: 'Limite de gastos' },
]

const NATUREZAS: Array<{ valor: NaturezaMeta; label: string }> = [
  { valor: 'negocio', label: 'Negócio' },
  { valor: 'pessoal', label: 'Pessoal' },
  { valor: 'todos', label: 'Todos' },
]

function infoTipo(tipo: TipoMeta) {
  return TIPOS.find((t) => t.valor === tipo) ?? TIPOS[0]
}

export function MetasContent({
  hoje,
  metas,
  categorias,
}: {
  hoje: string
  metas: MetaComProgresso[]
  categorias: Array<{ nome: string; natureza: string }>
}) {
  const router = useRouter()
  const { t, locale, localidade } = useLanguage()
  const money = (valor: number) => formatMoneyLocalidade(valor, localidade, locale)
  const pct = (valor: number) =>
    `${new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'pt-BR', { maximumFractionDigits: 1 }).format(valor)}%`
  const data = (iso: string | null) => (iso ? formatDateOnlyLocalidade(iso, localidade) : '')

  const [mostrarArquivadas, setMostrarArquivadas] = useState(false)
  const [formAberto, setFormAberto] = useState(false)
  const [editando, setEditando] = useState<Meta | null>(null)
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<TipoMeta>('receita')
  const [natureza, setNatureza] = useState<NaturezaMeta>('negocio')
  const [alvo, setAlvo] = useState('')
  const [periodicidade, setPeriodicidade] = useState<PeriodicidadeMeta>('mensal')
  const [dataInicio, setDataInicio] = useState(hoje)
  const [dataFim, setDataFim] = useState('')
  const [categoria, setCategoria] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState<string | null>(null)

  const [metaAporte, setMetaAporte] = useState<MetaComProgresso | null>(null)
  const [aporteValor, setAporteValor] = useState('')
  const [aporteData, setAporteData] = useState(hoje)
  const [aporteObs, setAporteObs] = useState('')
  const [salvandoAporte, setSalvandoAporte] = useState(false)
  const [erroAporte, setErroAporte] = useState<string | null>(null)

  const ativas = metas.filter((m) => m.meta.ativo)
  const arquivadas = metas.filter((m) => !m.meta.ativo)
  const visiveis = mostrarArquivadas ? metas : ativas
  const concluidas = ativas.filter((m) => m.progresso.estado === 'concluida').length
  const atrasadas = ativas.filter(
    (m) =>
      m.progresso.estado === 'vencida' ||
      m.progresso.estado === 'estourada' ||
      m.progresso.ritmo === 'atrasada'
  ).length

  const parseValor = (texto: string) =>
    localidade === 'EUA'
      ? (parseOfxAmountEUA(texto) ?? Number.NaN)
      : parseFloat(texto.replace(',', '.'))

  function abrirNova() {
    setEditando(null)
    setNome('')
    setTipo('receita')
    setNatureza('negocio')
    setAlvo('')
    setPeriodicidade('mensal')
    setDataInicio(hoje)
    setDataFim('')
    setCategoria('')
    setErroForm(null)
    setFormAberto(true)
  }

  function abrirEdicao(meta: Meta) {
    setEditando(meta)
    setNome(meta.nome)
    setTipo(meta.tipo)
    setNatureza(meta.natureza)
    setAlvo(String(meta.valor_alvo).replace('.', localidade === 'EUA' ? '.' : ','))
    setPeriodicidade(meta.periodicidade)
    setDataInicio(meta.data_inicio)
    setDataFim(meta.data_fim ?? '')
    setCategoria(meta.categoria ?? '')
    setErroForm(null)
    setFormAberto(true)
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    const valor = parseValor(alvo)
    if (!nome.trim()) return setErroForm(t('Informe o nome da meta.'))
    if (!Number.isFinite(valor) || valor <= 0) return setErroForm(t('Informe um valor alvo maior que zero.'))

    setSalvando(true)
    setErroForm(null)
    try {
      const res = await fetch('/api/metas', {
        method: editando ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editando?.id,
          nome: nome.trim(),
          tipo,
          natureza,
          valor_alvo: valor,
          periodicidade,
          data_inicio: dataInicio,
          data_fim: dataFim || null,
          categoria: tipo === 'economia' ? null : categoria || null,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErroForm(json.error || t('Erro ao salvar a meta.'))
        return
      }
      setFormAberto(false)
      router.refresh()
    } finally {
      setSalvando(false)
    }
  }

  async function arquivar(meta: Meta, ativo: boolean) {
    await fetch('/api/metas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: meta.id, ativo }),
    })
    router.refresh()
  }

  async function excluir(meta: Meta) {
    if (!confirm(t('Excluir esta meta e todos os aportes dela?'))) return
    await fetch(`/api/metas?id=${meta.id}`, { method: 'DELETE' })
    setFormAberto(false)
    router.refresh()
  }

  function abrirAporte(item: MetaComProgresso) {
    setMetaAporte(item)
    setAporteValor('')
    setAporteData(hoje)
    setAporteObs('')
    setErroAporte(null)
  }

  async function adicionarAporte() {
    if (!metaAporte) return
    const valor = parseValor(aporteValor)
    if (!Number.isFinite(valor) || valor <= 0) {
      setErroAporte(t('Informe um valor de aporte maior que zero.'))
      return
    }
    setSalvandoAporte(true)
    setErroAporte(null)
    try {
      const res = await fetch('/api/metas/aportes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meta_id: metaAporte.meta.id,
          valor,
          data: aporteData,
          observacao: aporteObs || null,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErroAporte(json.error || t('Erro ao registrar o aporte.'))
        return
      }
      setMetaAporte(null)
      router.refresh()
    } finally {
      setSalvandoAporte(false)
    }
  }

  async function removerAporte(id: string) {
    await fetch(`/api/metas/aportes?id=${id}`, { method: 'DELETE' })
    setMetaAporte(null)
    router.refresh()
  }

  function corBarra(item: MetaComProgresso) {
    const { meta, progresso } = item
    if (progresso.estado === 'estourada' || progresso.estado === 'vencida') return 'bg-red-500'
    if (meta.tipo === 'limite' && progresso.percentual >= 80) return 'bg-amber-500'
    if (progresso.estado === 'concluida') return 'bg-emerald-500'
    if (progresso.ritmo === 'atrasada') return 'bg-amber-500'
    return 'bg-emerald-500'
  }

  function rotuloEstado(item: MetaComProgresso) {
    switch (item.progresso.estado) {
      case 'concluida': return t('Concluída')
      case 'estourada': return t('Estourada')
      case 'vencida': return t('Vencida')
      default: return t('Em andamento')
    }
  }

  function classeEstado(item: MetaComProgresso) {
    switch (item.progresso.estado) {
      case 'concluida': return 'bg-emerald-100 text-emerald-700'
      case 'estourada':
      case 'vencida': return 'bg-red-100 text-red-700'
      default: return 'bg-zinc-100 text-zinc-600'
    }
  }

  function rotuloRitmo(item: MetaComProgresso) {
    const r = item.progresso.ritmo
    if (r === 'sem-ritmo') return null
    if (item.meta.tipo === 'limite') {
      return r === 'atrasada' ? t('Acima do ritmo') : r === 'adiantada' ? t('Abaixo do ritmo') : t('No ritmo')
    }
    return r === 'atrasada' ? t('Atrasada') : r === 'adiantada' ? t('Adiantada') : t('No ritmo')
  }

  function textoFalta(item: MetaComProgresso) {
    const { meta, progresso } = item
    if (meta.tipo === 'limite') {
      if (progresso.atual > progresso.alvo) return `Estourou ${money(progresso.atual - progresso.alvo)}`
      return `Restam ${money(progresso.alvo - progresso.atual)} do limite`
    }
    return `Faltam ${money(progresso.falta)}`
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
      <div className="flex justify-between items-start mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 mb-2">Metas</h1>
          <p className="text-zinc-500 text-sm">
            Acompanhe seus objetivos financeiros de perto.
          </p>
        </div>
        <Button variant="brand" onClick={abrirNova}>
          + Nova meta
        </Button>
      </div>

      <div data-tour="metas-resumo" className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Ativas</p>
          <p className="text-xl font-bold text-zinc-900 mt-1">{ativas.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Concluídas</p>
          <p className="text-xl font-bold text-emerald-600 mt-1">{concluidas}</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Atrasadas</p>
          <p className="text-xl font-bold text-red-600 mt-1">{atrasadas}</p>
        </div>
      </div>

      {metas.length === 0 ? (
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm">
          <EmptyState
            icone="🎯"
            titulo="Nenhuma meta cadastrada ainda."
            descricao="Crie sua primeira meta para acompanhar seus objetivos."
            acao={
              <Button variant="brand" onClick={abrirNova}>
                + Nova meta
              </Button>
            }
            ajudaHref="/ajuda#metas"
          />
        </div>
      ) : (
        <>
          {arquivadas.length > 0 && (
            <button
              type="button"
              onClick={() => setMostrarArquivadas((v) => !v)}
              className="text-xs text-zinc-500 hover:text-zinc-900 underline mb-4"
            >
              {mostrarArquivadas ? 'Ocultar arquivadas' : `Mostrar arquivadas (${arquivadas.length})`}
            </button>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visiveis.map((item) => {
              const { meta, progresso } = item
              const arquivada = !meta.ativo
              const ritmo = rotuloRitmo(item)
              return (
                <article
                  key={meta.id}
                  className={`bg-white rounded-xl border border-zinc-200/80 shadow-sm p-5 ${arquivada ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-900 truncate">{meta.nome}</p>
                      <div className="flex flex-wrap gap-1.5 mt-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                          {infoTipo(meta.tipo).emoji} {t(infoTipo(meta.tipo).label)}
                        </span>
                        {meta.tipo !== 'economia' && (
                          <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                            {t(meta.natureza === 'todos' ? 'Todos' : meta.natureza === 'pessoal' ? 'Pessoal' : 'Negócio')}
                          </span>
                        )}
                        {meta.periodicidade === 'mensal' && (
                          <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">{t('Mensal')}</span>
                        )}
                        {meta.categoria && (
                          <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600 truncate">{meta.categoria}</span>
                        )}
                      </div>
                    </div>
                    <span className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-full ${classeEstado(item)}`}>
                      {rotuloEstado(item)}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-lg font-bold text-zinc-900">{money(progresso.atual)}</span>
                      <span className="text-xs text-zinc-500">
                        {pct(progresso.percentual)} {t('de')} {money(progresso.alvo)}
                      </span>
                    </div>
                    <div className="h-2 bg-zinc-100 rounded-full mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${corBarra(item)}`}
                        style={{ width: `${Math.min(100, progresso.percentual)}%` }}
                      />
                    </div>
                    <p className="text-xs text-zinc-500 mt-1.5">{textoFalta(item)}</p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                    <span>
                      {data(progresso.periodoInicio)}
                      {progresso.periodoFim ? ` – ${data(progresso.periodoFim)}` : ` · ${t('Sem prazo')}`}
                    </span>
                    {progresso.diasRestantes !== null && progresso.diasRestantes >= 0 && (
                      <span>{`${progresso.diasRestantes} ${progresso.diasRestantes === 1 ? t('dia restante') : t('dias restantes')}`}</span>
                    )}
                    {progresso.diasRestantes !== null && progresso.diasRestantes < 0 && (
                      <span className="text-red-600">{`${-progresso.diasRestantes} ${-progresso.diasRestantes === 1 ? t('dia em atraso') : t('dias em atraso')}`}</span>
                    )}
                  </div>

                  {ritmo && (
                    <p className="text-xs mt-1.5 flex flex-wrap gap-x-2">
                      <span
                        className={
                          progresso.ritmo === 'atrasada'
                            ? 'text-amber-600 font-medium'
                            : progresso.ritmo === 'adiantada'
                              ? 'text-emerald-600 font-medium'
                              : 'text-zinc-500'
                        }
                      >
                        {ritmo}
                      </span>
                      <span className="text-zinc-500">
                        {`${t('Esperado até hoje')}: ${money(progresso.esperado)}`}
                      </span>
                    </p>
                  )}

                  <div className="mt-4 flex gap-2 flex-wrap">
                    {meta.tipo === 'economia' && meta.ativo && (
                      <Button size="sm" variant="outline" onClick={() => abrirAporte(item)}>
                        {t('Adicionar aporte')}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => abrirEdicao(meta)}>
                      {t('Editar')}
                    </Button>
                    {meta.ativo ? (
                      <Button size="sm" variant="ghost" onClick={() => arquivar(meta, false)}>
                        {t('Arquivar')}
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => arquivar(meta, true)}>
                        {t('Reativar')}
                      </Button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}

      {/* MODAL META */}
      {formAberto && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => !salvando && setFormAberto(false)}>
          <div className="bg-white rounded-xl max-w-lg w-full p-5 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <h3 className="text-base font-semibold text-zinc-900">
                {editando ? t('Editar meta') : t('Nova meta')}
              </h3>
              <button type="button" onClick={() => !salvando && setFormAberto(false)} className="text-zinc-400 hover:text-zinc-700 text-xl leading-none">×</button>
            </div>

            {erroForm && <div className="mb-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">{erroForm}</div>}

            <form onSubmit={salvar} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="metaNome">{t('Nome da meta')}</Label>
                <Input id="metaNome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder={t('Ex.: Reserva de emergência')} required disabled={salvando} />
              </div>

              <div className="space-y-2">
                <Label>{t('Tipo de meta')}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {TIPOS.map((opcao) => (
                    <button
                      key={opcao.valor}
                      type="button"
                      onClick={() => setTipo(opcao.valor)}
                      className={`py-2 px-3 rounded-md text-sm font-medium border transition-colors ${
                        tipo === opcao.valor
                          ? 'bg-zinc-900 text-white border-zinc-900'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      {opcao.emoji} {t(opcao.label)}
                    </button>
                  ))}
                </div>
              </div>

              {tipo !== 'economia' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>{t('Aplica-se a')}</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {NATUREZAS.map((opcao) => (
                        <button
                          key={opcao.valor}
                          type="button"
                          onClick={() => { setNatureza(opcao.valor); setCategoria('') }}
                          className={`h-11 px-2 rounded-lg text-sm font-medium border transition-colors ${
                            natureza === opcao.valor
                              ? 'bg-zinc-900 text-white border-zinc-900'
                              : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                          }`}
                        >
                          {t(opcao.label)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="metaCategoria">{t('Categoria (opcional)')}</Label>
                    <select
                      id="metaCategoria"
                      value={categoria}
                      onChange={(e) => setCategoria(e.target.value)}
                      disabled={salvando}
                      className="flex h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-50"
                    >
                      <option value="">{t('Todas as categorias')}</option>
                      {categorias
                        .filter((c) => c.natureza === natureza)
                        .map((c) => (
                          <option key={c.nome} value={c.nome}>{c.nome}</option>
                        ))}
                    </select>
                  </div>
                </div>
              )}

              {tipo === 'economia' && (
                <p className="text-xs text-zinc-500">
                  O progresso é somado pelos aportes que você registrar em cada meta.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="metaAlvo">{t('Valor alvo')}</Label>
                  <Input id="metaAlvo" inputMode="decimal" value={alvo} onChange={(e) => setAlvo(e.target.value)} placeholder={localidade === 'EUA' ? '0.00' : '0,00'} required disabled={salvando} />
                </div>
                <div className="space-y-2">
                  <Label>{t('Periodicidade')}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setPeriodicidade('mensal')} className={`h-11 rounded-lg text-sm font-medium border ${periodicidade === 'mensal' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-200'}`}>{t('Mensal')}</button>
                    <button type="button" onClick={() => setPeriodicidade('unica')} className={`h-11 rounded-lg text-sm font-medium border ${periodicidade === 'unica' ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-200'}`}>{t('Única')}</button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="metaInicio">{t('Data de início')}</Label>
                  <DateField id="metaInicio" value={dataInicio} onChange={setDataInicio} max={dataFim || undefined} disabled={salvando} className="w-full" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="metaFim">{t('Data final (opcional)')}</Label>
                  <DateField id="metaFim" value={dataFim} onChange={setDataFim} min={dataInicio} disabled={salvando} className="w-full" />
                  {dataFim && (
                    <button type="button" onClick={() => setDataFim('')} className="text-[11px] text-zinc-500 hover:text-zinc-900 underline">
                      {t('Limpar data final')}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {editando ? (
                  <Button type="button" variant="ghost" className="text-red-600 hover:text-red-700" onClick={() => excluir(editando)} disabled={salvando}>
                    {t('Excluir')}
                  </Button>
                ) : <span />}
                <div className="flex gap-2 ml-auto">
                  <Button type="button" variant="outline" onClick={() => setFormAberto(false)} disabled={salvando}>
                    {t('Cancelar')}
                  </Button>
                  <Button type="submit" variant="brand" disabled={salvando}>
                    {salvando ? t('Salvando...') : t('Salvar meta')}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL APORTE */}
      {metaAporte && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => !salvandoAporte && setMetaAporte(null)}>
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">{t('Adicionar aporte')}</h3>
                <p className="text-xs text-zinc-500 mt-1 truncate">
                  {metaAporte.meta.nome} • {money(metaAporte.progresso.atual)} {t('de')} {money(metaAporte.progresso.alvo)}
                </p>
              </div>
              <button type="button" onClick={() => !salvandoAporte && setMetaAporte(null)} className="text-zinc-400 hover:text-zinc-700 text-xl leading-none">×</button>
            </div>

            {erroAporte && <div className="mb-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">{erroAporte}</div>}

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="aporteValor">{t('Valor')}</Label>
                  <Input id="aporteValor" inputMode="decimal" value={aporteValor} onChange={(e) => setAporteValor(e.target.value)} placeholder={localidade === 'EUA' ? '0.00' : '0,00'} disabled={salvandoAporte} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="aporteData">{t('Data')}</Label>
                  <DateField id="aporteData" value={aporteData} onChange={setAporteData} disabled={salvandoAporte} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="aporteObs">{t('Observação (opcional)')}</Label>
                <Input id="aporteObs" value={aporteObs} onChange={(e) => setAporteObs(e.target.value)} disabled={salvandoAporte} />
              </div>
            </div>

            <div className="mt-4">
              <p className="text-xs font-medium text-zinc-700 mb-2">{t('Aportes registrados')}</p>
              {metaAporte.aportes.length === 0 ? (
                <p className="text-xs text-zinc-500">{t('Nenhum aporte registrado.')}</p>
              ) : (
                <ul className="divide-y divide-zinc-100 border border-zinc-100 rounded-lg max-h-40 overflow-y-auto">
                  {metaAporte.aportes.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <span className="text-zinc-600">
                        {data(a.data)} • {money(Number(a.valor))}
                        {a.observacao ? ` • ${a.observacao}` : ''}
                      </span>
                      <button type="button" onClick={() => removerAporte(a.id)} className="text-zinc-400 hover:text-red-600">×</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <Button type="button" variant="outline" onClick={() => setMetaAporte(null)} disabled={salvandoAporte}>
                {t('Fechar')}
              </Button>
              <Button type="button" variant="brand" onClick={adicionarAporte} disabled={salvandoAporte}>
                {salvandoAporte ? t('Salvando...') : t('Adicionar')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
