// Helpers puros de recorrências: matemática de datas e status (vencido/em dia/quitado).

export type FrequenciaRecorrente = 'mensal' | 'parcelado' | 'unico'
export type EstadoRecorrente = 'quitado' | 'vencido' | 'vence-hoje' | 'em-dia'

export type EntradaStatusRecorrente = {
  frequencia?: string | null
  ativo?: boolean | null
  data_inicio?: string | null
  dia_do_mes?: number | null
  total_parcelas?: number | null
  parcelas_pagas?: number | null
  proximo_vencimento?: string | null
}

export type StatusRecorrente = {
  estado: EstadoRecorrente
  /** Próximo vencimento pendente (ou o vencimento em atraso mais antigo). */
  vencimento: string | null
  diasAtraso: number
  /** Quantas parcelas/competências pendentes já venceram. */
  ocorrenciasVencidas: number
  /** Número da próxima parcela a pagar (parcelado/único). */
  parcelaAtual: number | null
  totalParcelas: number | null
  /** Mês de referência (`YYYY-MM`) da competência mensal pendente. */
  competencia: string | null
}

function diasNoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

export function parseISODate(value: string): { ano: number; mes: number; dia: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return null
  return { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) }
}

function montarISO(ano: number, mes: number, dia: number): string {
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

/** Soma meses preservando o dia, limitado ao último dia do mês destino. */
export function addMonthsClamped(dateISO: string, months: number): string {
  const p = parseISODate(dateISO)
  if (!p) return dateISO
  const total = p.ano * 12 + (p.mes - 1) + months
  const ano = Math.floor(total / 12)
  const mes = (total % 12) + 1
  const dia = Math.min(p.dia, diasNoMes(ano, mes))
  return montarISO(ano, mes, dia)
}

/** Diferença em dias entre duas datas ISO (b - a). */
export function diffDias(deISO: string, ateISO: string): number {
  const a = Date.parse(`${deISO}T00:00:00Z`)
  const b = Date.parse(`${ateISO}T00:00:00Z`)
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0
  return Math.round((b - a) / 86400000)
}

/** Próxima ocorrência mensal do dia informado, a partir de hoje (inclusive). */
export function proximaOcorrenciaMensal(diaDoMes: number, hoje: string): string {
  const p = parseISODate(hoje)
  if (!p) return hoje
  const dia = Math.min(Math.max(diaDoMes, 1), 31)
  const diaEsteMes = Math.min(dia, diasNoMes(p.ano, p.mes))
  const esteMes = montarISO(p.ano, p.mes, diaEsteMes)
  if (esteMes >= hoje) return esteMes
  const ano = p.mes === 12 ? p.ano + 1 : p.ano
  const mes = p.mes === 12 ? 1 : p.mes + 1
  return montarISO(ano, mes, Math.min(dia, diasNoMes(ano, mes)))
}

export function statusRecorrente(r: EntradaStatusRecorrente, hoje: string): StatusRecorrente {
  const frequencia = (r.frequencia as FrequenciaRecorrente) || 'mensal'
  const totalParcelas = r.total_parcelas ?? (frequencia === 'unico' ? 1 : null)
  const parcelasPagas = r.parcelas_pagas ?? 0
  const ativo = r.ativo !== false

  if (!ativo || (totalParcelas !== null && parcelasPagas >= totalParcelas)) {
    return {
      estado: 'quitado',
      vencimento: null,
      diasAtraso: 0,
      ocorrenciasVencidas: 0,
      parcelaAtual: null,
      totalParcelas,
      competencia: null,
    }
  }

  let vencimento: string | null = null
  let ocorrenciasVencidas = 0
  let parcelaAtual: number | null = null
  let competencia: string | null = null

  if (frequencia === 'parcelado') {
    parcelaAtual = parcelasPagas + 1
    if (r.data_inicio) {
      vencimento = addMonthsClamped(r.data_inicio, parcelasPagas)
      const limite = totalParcelas ?? parcelaAtual
      for (let k = parcelasPagas; k < limite; k++) {
        if (addMonthsClamped(r.data_inicio, k) < hoje) ocorrenciasVencidas++
        else break
      }
    }
  } else if (frequencia === 'unico') {
    parcelaAtual = 1
    vencimento = r.data_inicio ?? null
    if (vencimento && vencimento < hoje) ocorrenciasVencidas = 1
  } else {
    vencimento = r.proximo_vencimento ?? proximaOcorrenciaMensal(r.dia_do_mes ?? 1, hoje)
    competencia = vencimento.slice(0, 7)
    let cursor = vencimento
    for (let i = 0; i < 120 && cursor < hoje; i++) {
      ocorrenciasVencidas++
      cursor = addMonthsClamped(cursor, 1)
    }
  }

  const diasAtraso = vencimento && vencimento < hoje ? diffDias(vencimento, hoje) : 0
  const estado: EstadoRecorrente = !vencimento
    ? 'em-dia'
    : vencimento === hoje
      ? 'vence-hoje'
      : vencimento < hoje
        ? 'vencido'
        : 'em-dia'

  return {
    estado,
    vencimento,
    diasAtraso,
    ocorrenciasVencidas,
    parcelaAtual,
    totalParcelas,
    competencia,
  }
}
