export type Recorrente = {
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
  natureza?: 'negocio' | 'pessoal' | null
  carteira_id?: string | null
  categoria?: string | null
}
