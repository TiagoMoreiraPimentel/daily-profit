// Reserva de imposto (EUA) e controle do MEI (BR). Funções puras: sem banco, sem React.
// São estimativas para o usuário se organizar, não cálculo fiscal oficial.

// ---------------- EUA: estimated taxes (Form 1040-ES) ----------------

/** % padrão sugerido para guardar (self-employment tax 15,3% + imposto de renda). */
export const RESERVA_PCT_PADRAO = 25

export type PeriodoEstimado = {
  chave: string // ex.: "2027-Q1"
  rotulo: string // ex.: "Q1 2027"
  inicio: string // AAAA-MM-DD
  fim: string // AAAA-MM-DD
  vencimento: string // AAAA-MM-DD
}

// Vencimentos já publicados pelo IRS (dia útil ajustado). Fora da tabela, usa o dia 15
// empurrado para o próximo dia útil (sábado/domingo).
const VENCIMENTOS_CONHECIDOS: Record<string, string> = {
  '2026-Q1': '2026-04-15',
  '2026-Q2': '2026-06-15',
  '2026-Q3': '2026-09-15',
  '2026-Q4': '2027-01-15',
  '2027-Q1': '2027-04-15',
  '2027-Q2': '2027-06-15',
  '2027-Q3': '2027-09-15',
  '2027-Q4': '2028-01-18',
}

function proximoDiaUtil(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`)
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** Os 4 períodos do ano fiscal americano (não são trimestres iguais: 3, 2, 3 e 4 meses). */
export function periodosDoAno(ano: number): PeriodoEstimado[] {
  const p = (q: number, inicio: string, fim: string, venc: string): PeriodoEstimado => {
    const chave = `${ano}-Q${q}`
    return { chave, rotulo: `Q${q} ${ano}`, inicio, fim, vencimento: VENCIMENTOS_CONHECIDOS[chave] ?? proximoDiaUtil(venc) }
  }
  return [
    p(1, `${ano}-01-01`, `${ano}-03-31`, `${ano}-04-15`),
    p(2, `${ano}-04-01`, `${ano}-05-31`, `${ano}-06-15`),
    p(3, `${ano}-06-01`, `${ano}-08-31`, `${ano}-09-15`),
    p(4, `${ano}-09-01`, `${ano}-12-31`, `${ano + 1}-01-15`),
  ]
}

/** Período em que "hoje" cai (o que está acumulando agora). */
export function periodoAtual(hoje: string): PeriodoEstimado {
  const ano = Number(hoje.slice(0, 4))
  return periodosDoAno(ano).find((p) => hoje >= p.inicio && hoje <= p.fim)!
}

/** Período anterior ainda não vencido (ex.: em 10/jan o Q4 do ano passado vence dia 15). */
export function periodoAnteriorEmAberto(hoje: string): PeriodoEstimado | null {
  const ano = Number(hoje.slice(0, 4))
  const todos = [...periodosDoAno(ano - 1), ...periodosDoAno(ano)]
  return todos.find((p) => p.fim < hoje && p.vencimento >= hoje) ?? null
}

export function normalizarPct(v: unknown): number | null {
  const n = Number(v)
  if (!Number.isFinite(n)) return null
  return Math.min(50, Math.max(0, Math.round(n * 10) / 10))
}

// ---------------- BR: MEI ----------------

/** Teto anual de faturamento do MEI (LC 123/2006, sem reajuste para 2026). */
export const MEI_LIMITE_ANUAL = 81000

/** Salário mínimo vigente em 2026; o INSS do MEI é 5% dele. */
export const SALARIO_MINIMO_2026 = 1621

export type AtividadeMei = 'comercio' | 'servicos' | 'ambos'

/** DAS mensal 2026: INSS (5% do mínimo) + R$ 1 de ICMS (comércio/indústria) e/ou R$ 5 de ISS (serviços). */
export function valorDasMei(atividade: AtividadeMei): number {
  const inss = Math.round(SALARIO_MINIMO_2026 * 0.05 * 100) / 100 // 81,05
  const icms = atividade === 'servicos' ? 0 : 1
  const iss = atividade === 'comercio' ? 0 : 5
  return Math.round((inss + icms + iss) * 100) / 100
}

export function normalizarAtividadeMei(v: unknown): AtividadeMei {
  return v === 'comercio' || v === 'ambos' ? v : 'servicos'
}

/** DAS vence todo dia 20 (do mês seguinte à competência); devolve o próximo a partir de hoje. */
export function proximoVencimentoDas(hoje: string): { vencimento: string; competencia: string } {
  const [a, m, d] = hoje.split('-').map(Number)
  const venc = d <= 20 ? new Date(Date.UTC(a, m - 1, 20)) : new Date(Date.UTC(a, m, 20))
  const comp = new Date(Date.UTC(venc.getUTCFullYear(), venc.getUTCMonth() - 1, 1))
  return {
    vencimento: venc.toISOString().slice(0, 10),
    competencia: comp.toISOString().slice(0, 7),
  }
}
