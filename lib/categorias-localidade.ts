import type { SupabaseClient } from '@supabase/supabase-js'
import type { Localidade } from './localidade'

export type CategoriaPadrao = {
  nome: string
  tipo: 'entrada' | 'saida'
  natureza: 'negocio' | 'pessoal'
}

type LinhaCategoriaPadrao = {
  nome: string
  nome_en: string | null
  tipo: string
  natureza_sugerida: string | null
}

const CAMPOS = 'nome, nome_en, tipo, natureza_sugerida'

/**
 * Nomes usados pelo seed antigo de /api/conta/resetar, antes de a tabela
 * `categorias_padrao` ser a fonte única. Servem apenas para traduzir contas
 * criadas naquela época. Não é preciso mexer aqui ao adicionar/remover
 * categorias padrão — isso é feito somente no banco.
 */
const ALIASES_LEGADOS: Record<string, string> = {
  Vendas: 'Sales',
  Serviços: 'Services',
  'Materiais/Insumos': 'Materials / supplies',
  Aluguel: 'Rent',
  'Contas/Internet': 'Bills / internet',
  'Impostos/Taxas': 'Taxes / fees',
  'Salário/Renda extra': 'Salary / extra income',
  'Outras entradas pessoais': 'Other personal income',
  Transporte: 'Transport',
  'Saúde/Lazer': 'Health / leisure',
}

function nomeNaLocalidade(linha: LinhaCategoriaPadrao, localidade: Localidade): string {
  if (localidade !== 'EUA') return linha.nome
  const traduzido = linha.nome_en?.trim()
  return traduzido || linha.nome
}

async function buscarCategoriasPadrao(supabase: SupabaseClient): Promise<LinhaCategoriaPadrao[]> {
  const { data, error } = await supabase
    .from('categorias_padrao')
    .select(CAMPOS)
    .order('id', { ascending: true })

  if (error) {
    console.error('Erro ao buscar categorias padrão:', error)
    throw new Error('Não foi possível carregar as categorias padrão')
  }

  return (data ?? []) as LinhaCategoriaPadrao[]
}

/**
 * Categorias padrão no idioma da localidade, lidas da tabela `categorias_padrao`.
 * Adicionar/remover uma categoria padrão é feito apenas no banco.
 */
export async function seedCategoriasPadrao(
  supabase: SupabaseClient,
  localidade: Localidade
): Promise<CategoriaPadrao[]> {
  const linhas = await buscarCategoriasPadrao(supabase)

  return linhas.map((linha) => ({
    nome: nomeNaLocalidade(linha, localidade),
    tipo: linha.tipo === 'entrada' ? 'entrada' : 'saida',
    natureza: linha.natureza_sugerida === 'pessoal' ? 'pessoal' : 'negocio',
  }))
}

/**
 * Renomeia as categorias padrão do tenant para o idioma da localidade.
 * O mapa de tradução vem da própria tabela `categorias_padrao`.
 * Idempotente: na segunda execução não encontra nomes para trocar.
 * Usado no dashboard para manter as categorias no idioma da conta.
 */
export async function localizarCategoriasPadrao(
  supabase: SupabaseClient,
  tenantId: string,
  localidade: Localidade
): Promise<{ atualizadas: number }> {
  const [linhas, { data: categorias, error }] = await Promise.all([
    buscarCategoriasPadrao(supabase).catch(() => null),
    supabase.from('categorias').select('id, nome').eq('tenant_id', tenantId),
  ])

  if (!linhas) return { atualizadas: 0 }

  if (error || !categorias) {
    if (error) console.error('Erro ao buscar categorias para localizar:', error)
    return { atualizadas: 0 }
  }

  // nome atual -> nome desejado
  const mapa = new Map<string, string>()

  for (const linha of linhas) {
    const pt = linha.nome
    const en = linha.nome_en?.trim() || linha.nome
    if (pt === en) continue
    if (localidade === 'EUA') {
      mapa.set(pt, en)
    } else {
      mapa.set(en, pt)
    }
  }

  for (const [legado, en] of Object.entries(ALIASES_LEGADOS)) {
    if (localidade === 'EUA') {
      mapa.set(legado, en)
    } else {
      mapa.set(en, legado)
    }
  }

  let atualizadas = 0

  for (const categoria of categorias) {
    const novoNome = mapa.get(categoria.nome)
    if (!novoNome || novoNome === categoria.nome) continue

    // Evita criar nome duplicado caso o usuário já tenha uma categoria com esse nome.
    const jaExiste = categorias.some(
      (outra) => outra.id !== categoria.id && outra.nome === novoNome
    )
    if (jaExiste) continue

    const { error: updateError } = await supabase
      .from('categorias')
      .update({ nome: novoNome })
      .eq('id', categoria.id)
      .eq('tenant_id', tenantId)

    if (updateError) {
      console.error(`Erro ao traduzir categoria "${categoria.nome}":`, updateError)
    } else {
      atualizadas++
    }
  }

  return { atualizadas }
}
