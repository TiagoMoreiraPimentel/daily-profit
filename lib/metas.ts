// Helpers puros de metas: período, progresso, ritmo e estado.

export type TipoMeta = 'economia' | 'receita' | 'lucro' | 'limite'
export type NaturezaMeta = 'negocio' | 'pessoal' | 'todos'
export type PeriodicidadeMeta = 'unica' | 'mensal'
export type EstadoMeta = 'em-andamento' | 'concluida' | 'estourada' | 'vencida'
export type RitmoMeta = 'atrasada' | 'no-ritmo' | 'adiantada' | 'sem-ritmo'

export type Meta = {
  id: string
  nome: string
  tipo: TipoMeta
  natureza: NaturezaMeta
  valor_alvo: number
  data_inicio: string
  data_fim?: string | null
  periodicidade: PeriodicidadeMeta
  categoria?: string | null
  ativo: boolean
}

export type AporteMeta = {
  id: string
  meta_id: string
  valor: number
  data: string
  observacao?: string | null
}

export type TransacaoMeta = {
  data: string
  tipo: string
  valor: number
  natureza: string
  categoria: string | null
}

export type ProgressoMeta = {
  atual: number
  alvo: number
  percentual: number
  falta: number
  periodoInicio: string
  periodoFim: string | null
  estado: EstadoMeta
  ritmo: RitmoMeta
  esperado: number
  diasRestantes: number | null
}

function parseISO(value: string): { ano: number; mes: number; dia: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return null
  return { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) }
}

function diasNoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

export function diffDias(deISO: string, ateISO: string): number {
  const a = Date.parse(`${deISO}T00:00:00Z`)
  const b = Date.parse(`${ateISO}T00:00:00Z`)
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0
  return Math.round((b - a) / 86400000)
}

/** Período de apuração: mês atual para metas mensais; início..fim para as únicas. */
export function periodoDaMeta(meta: Meta, hoje: string): { inicio: string; fim: string | null } {
  if (meta.periodicidade === 'mensal') {
    const p = parseISO(hoje)
    const inicio = `${hoje.slice(0, 7)}-01`
    const fim = p ? `${hoje.slice(0, 7)}-${String(diasNoMes(p.ano, p.mes)).padStart(2, '0')}` : null
    return { inicio, fim }
  }
  return { inicio: meta.data_inicio || hoje, fim: meta.data_fim || null }
}

export function calcularProgresso(
  meta: Meta,
  transacoes: TransacaoMeta[],
  aportes: AporteMeta[],
  hoje: string
): ProgressoMeta {
  const { inicio, fim } = periodoDaMeta(meta, hoje)
  const noPeriodo = (data: string) =>
    data >= inicio && (!fim || data <= fim) && data <= hoje

  const alvo = Number(meta.valor_alvo) || 0
  let atual = 0

  if (meta.tipo === 'economia') {
    atual = aportes
      .filter((a) => a.meta_id === meta.id && noPeriodo(a.data))
      .reduce((acc, a) => acc + Number(a.valor), 0)
  } else {
    const lista = transacoes.filter(
      (t) =>
        noPeriodo(t.data) &&
        (meta.natureza === 'todos' || t.natureza === meta.natureza) &&
        (!meta.categoria || t.categoria === meta.categoria)
    )
    const entradas = lista
      .filter((t) => t.tipo === 'entrada')
      .reduce((acc, t) => acc + Number(t.valor), 0)
    const saidas = lista
      .filter((t) => t.tipo === 'saida')
      .reduce((acc, t) => acc + Number(t.valor), 0)

    if (meta.tipo === 'receita') atual = entradas
    else if (meta.tipo === 'limite') atual = saidas
    else atual = entradas - saidas
  }

  const percentual = alvo > 0 ? (atual / alvo) * 100 : 0
  const falta = Math.max(0, alvo - atual)
  const concluida = meta.tipo !== 'limite' && alvo > 0 && atual >= alvo
  const estourada = meta.tipo === 'limite' && atual > alvo
  const vencida =
    meta.periodicidade === 'unica' && !!fim && hoje > fim && !concluida && !estourada

  const estado: EstadoMeta = concluida
    ? 'concluida'
    : estourada
      ? 'estourada'
      : vencida
        ? 'vencida'
        : 'em-andamento'

  const totalDias = fim ? diffDias(inicio, fim) + 1 : 0
  const decorridos = fim ? Math.min(Math.max(diffDias(inicio, hoje) + 1, 0), totalDias) : 0
  const esperado = fim && totalDias > 0 ? alvo * (decorridos / totalDias) : 0

  let ritmo: RitmoMeta = 'sem-ritmo'
  if (fim && esperado > 0 && !concluida && !estourada) {
    const razao = atual / esperado
    if (meta.tipo === 'limite') {
      ritmo = razao > 1.15 ? 'atrasada' : razao < 0.85 ? 'adiantada' : 'no-ritmo'
    } else {
      ritmo = razao < 0.85 ? 'atrasada' : razao > 1.15 ? 'adiantada' : 'no-ritmo'
    }
  }

  return {
    atual,
    alvo,
    percentual,
    falta,
    periodoInicio: inicio,
    periodoFim: fim,
    estado,
    ritmo,
    esperado,
    diasRestantes: fim ? diffDias(hoje, fim) : null,
  }
}
