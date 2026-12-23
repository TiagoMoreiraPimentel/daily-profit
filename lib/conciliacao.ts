// Conciliação da importação: compara cada linha do extrato com lançamentos já
// registrados para não duplicar. Valor + tipo + janela de datas; descrição desempata.

export type TransacaoConciliacao = {
  id: string
  data: string
  tipo: string
  valor: number | string
  descricao: string | null
  categoria?: string | null
  external_id?: string | null
}

export type ItemParaConciliar = {
  data: string
  tipo: 'entrada' | 'saida'
  valor: number
  descricao: string
}

export type Correspondencia = {
  existente: TransacaoConciliacao
  diferencaDias: number
  similaridade: number
} | null

export const JANELA_DIAS = 3
const TOLERANCIA_VALOR = 0.01

export function diffDias(a: string, b: string): number {
  const da = Date.parse(`${a.slice(0, 10)}T00:00:00Z`)
  const db = Date.parse(`${b.slice(0, 10)}T00:00:00Z`)
  if (!Number.isFinite(da) || !Number.isFinite(db)) return Number.POSITIVE_INFINITY
  return Math.round((db - da) / 86400000)
}

function tokens(texto: string): Set<string> {
  return new Set(
    texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((p) => p.length >= 3)
  )
}

export function similaridadeDescricao(a: string, b: string): number {
  const ta = tokens(a)
  const tb = tokens(b)
  if (ta.size === 0 || tb.size === 0) return 0
  let comuns = 0
  for (const t of ta) if (tb.has(t)) comuns++
  return comuns / Math.min(ta.size, tb.size)
}

export function conciliar(
  item: ItemParaConciliar,
  existentes: TransacaoConciliacao[]
): Correspondencia {
  const valorItem = Math.abs(Number(item.valor) || 0)

  const candidatos = existentes
    .filter((e) => e.tipo === item.tipo)
    .filter((e) => Math.abs(Math.abs(Number(e.valor) || 0) - valorItem) <= TOLERANCIA_VALOR)
    .map((e) => ({
      existente: e,
      diferencaDias: Math.abs(diffDias(item.data, String(e.data))),
      similaridade: similaridadeDescricao(item.descricao, e.descricao ?? ''),
    }))
    .filter((c) => c.diferencaDias <= JANELA_DIAS)
    .sort((a, b) => a.diferencaDias - b.diferencaDias || b.similaridade - a.similaridade)

  return candidatos[0] ?? null
}

export function confiancaConciliacao(c: Correspondencia): 'alta' | 'media' | 'baixa' | null {
  if (!c) return null
  if (c.diferencaDias === 0 && c.similaridade >= 0.5) return 'alta'
  if (c.diferencaDias <= 1) return 'media'
  return 'baixa'
}
