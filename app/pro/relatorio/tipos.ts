export type TotaisNatureza = {
  entradas: number
  saidas: number
  resultado: number
  transacoes: number
  ticketMedio: number
}

export type CategoriaResumo = {
  nome: string
  entrada: number
  saida: number
  saldo: number
}

export type PontoGrafico = {
  mes: string
  negocio: { entradas: number; saidas: number }
  pessoal: { entradas: number; saidas: number }
}

export type RelatorioDados = {
  nomeNegocio: string
  negocio: TotaisNatureza & { margem: number }
  pessoal: TotaisNatureza
  sobrouDeVerdade: number
  porCategoria: { negocio: CategoriaResumo[]; pessoal: CategoriaResumo[] }
  grafico: PontoGrafico[]
  resultadoAnterior: number
  variacao: number | null
}
