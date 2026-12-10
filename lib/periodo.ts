// Helpers de período (datas puras, sem fuso horário)
// Formato: YYYY-MM-DD

import { getHojeLocalidade } from './date'
import { type Localidade } from './localidade'

export type PeriodoRange = { inicio: string; fim: string }

export function isValidISODate(d: unknown): d is string {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false
  const dt = new Date(d + 'T00:00:00Z')
  if (isNaN(dt.getTime())) return false
  return dt.toISOString().slice(0, 10) === d
}

export function formatarDataBR(d: string): string {
  const [y, m, day] = d.split('-')
  return `${day}/${m}/${y}`
}

export function formatarDataLocalidade(d: string, localidade: Localidade = 'BR'): string {
  const [y, m, day] = d.split('-')
  return localidade === 'EUA' ? `${m}/${day}/${y}` : `${day}/${m}/${y}`
}

export function labelPeriodo(inicio: string, fim: string, localidade: Localidade = 'BR'): string {
  return `${formatarDataLocalidade(inicio, localidade)} – ${formatarDataLocalidade(fim, localidade)}`
}

/** Converte YYYY-MM-DD para YYYY-MM */
export function mesKey(d: string): string {
  return d.slice(0, 7)
}

/** Adiciona meses a uma chave YYYY-MM */
export function shiftMonth(ym: string, delta: number): string {
  let [y, m] = ym.split('-').map(Number)
  m = m + delta
  const dt = new Date(Date.UTC(y, m - 1, 1))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Primeiro dia do mês (recebe YYYY-MM-DD ou YYYY-MM) */
export function inicioDoMes(d: string): string {
  return mesKey(d) + '-01'
}

/** Último dia do mês (recebe YYYY-MM-DD ou YYYY-MM) */
export function fimDoMes(d: string): string {
  const [y, m] = mesKey(d).split('-').map(Number)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${mesKey(d)}-${String(last).padStart(2, '0')}`
}

/** Lista chaves YYYY-MM entre inicio e fim (inclusivo) */
export function listarMeses(inicio: string, fim: string): string[] {
  const result: string[] = []
  let cur = mesKey(inicio)
  const end = mesKey(fim)
  let guard = 0
  while (cur <= end && guard < 240) {
    result.push(cur)
    cur = shiftMonth(cur, 1)
    guard++
  }
  return result
}

export function hojeBR(localidade: Localidade = 'BR'): string {
  return getHojeLocalidade(localidade)
}

export type PresetPeriodo =
  | 'este-mes'
  | 'mes-passado'
  | 'ultimos-3-meses'
  | 'ultimos-6-meses'
  | 'este-ano'
  | 'personalizado'

export function rangeEsteMes(hoje: string): PeriodoRange {
  const ym = mesKey(hoje)
  return { inicio: inicioDoMes(ym), fim: fimDoMes(ym) }
}

export function rangeMesPassado(hoje: string): PeriodoRange {
  const ym = shiftMonth(mesKey(hoje), -1)
  return { inicio: inicioDoMes(ym), fim: fimDoMes(ym) }
}

export function rangeUltimosNMeses(hoje: string, n: number): PeriodoRange {
  // n meses incluindo o mês atual
  const ymFim = mesKey(hoje)
  const ymInicio = shiftMonth(ymFim, -(n - 1))
  return { inicio: inicioDoMes(ymInicio), fim: fimDoMes(ymFim) }
}

export function rangeEsteAno(hoje: string): PeriodoRange {
  const ano = hoje.slice(0, 4)
  return { inicio: `${ano}-01-01`, fim: `${ano}-12-31` }
}

export function presetRange(preset: PresetPeriodo, hoje: string): PeriodoRange | null {
  switch (preset) {
    case 'este-mes':
      return rangeEsteMes(hoje)
    case 'mes-passado':
      return rangeMesPassado(hoje)
    case 'ultimos-3-meses':
      return rangeUltimosNMeses(hoje, 3)
    case 'ultimos-6-meses':
      return rangeUltimosNMeses(hoje, 6)
    case 'este-ano':
      return rangeEsteAno(hoje)
    case 'personalizado':
      return null
    default:
      return rangeEsteMes(hoje)
  }
}

export function derivePreset(inicio: string, fim: string, hoje: string): PresetPeriodo {
  const match = (r: PeriodoRange | null) =>
    r && r.inicio === inicio && r.fim === fim
  if (match(rangeEsteMes(hoje))) return 'este-mes'
  if (match(rangeMesPassado(hoje))) return 'mes-passado'
  if (match(rangeUltimosNMeses(hoje, 3))) return 'ultimos-3-meses'
  if (match(rangeUltimosNMeses(hoje, 6))) return 'ultimos-6-meses'
  if (match(rangeEsteAno(hoje))) return 'este-ano'
  return 'personalizado'
}

/** Valida e sanitiza inicio/fim recebidos por query string; fallback = mês atual */
export function sanitizePeriodo(
  inicioRaw: unknown,
  fimRaw: unknown,
  hoje: string = hojeBR()
): { dataInicio: string; dataFim: string; periodoLabel: string } {
  let inicio = isValidISODate(inicioRaw) ? inicioRaw : null
  let fim = isValidISODate(fimRaw) ? fimRaw : null

  if (inicio && fim && inicio > fim) {
    // inverte ordenação invertida em vez de rejeitar
    const tmp = inicio
    inicio = fim
    fim = tmp
  }

  let dataInicio: string
  let dataFim: string

  if (inicio && fim) {
    dataInicio = inicio
    dataFim = fim
  } else if (inicio && !fim) {
    dataInicio = inicio
    dataFim = fimDoMes(inicio)
    if (dataInicio > dataFim) dataFim = dataInicio
  } else if (!inicio && fim) {
    dataFim = fim
    dataInicio = inicioDoMes(fim)
    if (dataInicio > dataFim) dataInicio = dataFim
  } else {
    const range = rangeEsteMes(hoje)
    dataInicio = range.inicio
    dataFim = range.fim
  }

  return {
    dataInicio,
    dataFim,
    periodoLabel: labelPeriodo(dataInicio, dataFim),
  }
}
