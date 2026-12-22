export type Cartao = {
  id: string
  nome: string
  carteira_id: string | null
  limite: number
  dia_fechamento: number
  dia_vencimento: number
  cor?: string | null
  ativo: boolean
}

function diasNoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

function dataNoMes(ano: number, mes: number, dia: number): string {
  const d = Math.min(Math.max(dia, 1), diasNoMes(ano, mes))
  return `${ano}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** Próxima ocorrência do dia informado (hoje conta). */
export function proximaData(dia: number, hoje: string): string {
  const [ano, mes] = hoje.split('-').map(Number)
  const candidato = dataNoMes(ano, mes, dia)
  if (candidato >= hoje) return candidato
  const proxAno = mes === 12 ? ano + 1 : ano
  const proxMes = mes === 12 ? 1 : mes + 1
  return dataNoMes(proxAno, proxMes, dia)
}

export function resumoCartao({
  limite,
  saldoCarteira,
}: {
  limite: number
  saldoCarteira: number
}): { divida: number; credito: number; disponivel: number; uso: number } {
  const divida = Math.max(0, -saldoCarteira)
  const credito = Math.max(0, saldoCarteira)
  const disponivel = Math.max(0, limite - divida)
  const uso = limite > 0 ? (divida / limite) * 100 : 0
  return { divida, credito, disponivel, uso }
}
