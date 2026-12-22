import { createClient } from '@/lib/supabase-server'
import { getHojeUsuario } from '@/lib/i18n-server'

export async function getResumoPorData(data: string) {
  const supabase = await createClient()

  const { data: transacoes, error } = await supabase
    .from('transactions')
    .select('tipo, valor, natureza')
    .eq('data', data)

  if (error) throw error

  const negocio = transacoes?.filter((t) => t.natureza === 'negocio') ?? []
  const pessoal = transacoes?.filter((t) => t.natureza === 'pessoal') ?? []

  const entrouNegocio = negocio
    .filter((t) => t.tipo === 'entrada')
    .reduce((acc, t) => acc + Number(t.valor), 0)
  const saiuNegocio = negocio
    .filter((t) => t.tipo === 'saida')
    .reduce((acc, t) => acc + Number(t.valor), 0)

  const entrouPessoal = pessoal
    .filter((t) => t.tipo === 'entrada')
    .reduce((acc, t) => acc + Number(t.valor), 0)
  const saiuPessoal = pessoal
    .filter((t) => t.tipo === 'saida')
    .reduce((acc, t) => acc + Number(t.valor), 0)

  return {
    entrou: entrouNegocio,
    saiu: saiuNegocio,
    lucro: entrouNegocio - saiuNegocio,
    entrouPessoal,
    saiuPessoal,
    pessoalLiquido: entrouPessoal - saiuPessoal,
  }
}

export async function getResumoMes() {
  const supabase = await createClient()

  const dataInicio = `${(await getHojeUsuario()).slice(0, 7)}-01`

  const { data, error } = await supabase
    .from('transactions')
    .select('tipo, valor, natureza')
    .gte('data', dataInicio)

  if (error) throw error

  const negocio = data?.filter((t) => t.natureza === 'negocio') ?? []
  const pessoal = data?.filter((t) => t.natureza === 'pessoal') ?? []

  const entrouNegocio = negocio
    .filter((t) => t.tipo === 'entrada')
    .reduce((acc, t) => acc + Number(t.valor), 0)
  const saiuNegocio = negocio
    .filter((t) => t.tipo === 'saida')
    .reduce((acc, t) => acc + Number(t.valor), 0)

  const entrouPessoal = pessoal
    .filter((t) => t.tipo === 'entrada')
    .reduce((acc, t) => acc + Number(t.valor), 0)
  const saiuPessoal = pessoal
    .filter((t) => t.tipo === 'saida')
    .reduce((acc, t) => acc + Number(t.valor), 0)

  const lucroNegocio = entrouNegocio - saiuNegocio
  const pessoalLiquido = entrouPessoal - saiuPessoal

  return {
    entrou: entrouNegocio,
    saiu: saiuNegocio,
    lucro: lucroNegocio,
    pessoalLiquido,
    entrouPessoal,
    saiuPessoal,
    sobrouDeVerdade: lucroNegocio + pessoalLiquido,
  }
}

export async function getTransacoesPorData(data: string) {
  const supabase = await createClient()

  const { data: transacoes, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('data', data)
    .order('criado_em', { ascending: false })

  if (error) throw error
  return transacoes ?? []
}