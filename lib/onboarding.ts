import type { SupabaseClient } from '@supabase/supabase-js'

export type PassoOnboarding = {
  id: string
  titulo: string
  descricao: string
  href: string
  cta: string
  concluido: boolean
}

export type OnboardingDados = {
  welcomeVisto: boolean
  checklistDispensado: boolean
  tourConcluido: boolean
  passos: PassoOnboarding[]
}

export async function carregarOnboarding(
  supabase: SupabaseClient,
  tenantId: string,
  userId: string
): Promise<OnboardingDados> {
  const [perfilRes, transacoesRes, carteirasRes, categoriasRes, padraoRes, metasRes, recorrentesRes, transferenciasRes, cartoesRes] =
    await Promise.all([
      supabase
        .from('users')
        .select('welcome_visto_em, onboarding_dispensado_em, tour_concluido_em')
        .eq('id', userId)
        .single(),
      supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
      supabase
        .from('carteiras')
        .select('*', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
      supabase.from('categorias').select('nome').eq('tenant_id', tenantId),
      supabase.from('categorias_padrao').select('nome, nome_en'),
      supabase
        .from('metas')
        .select('*', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
      supabase
        .from('recurring')
        .select('*', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
      supabase
        .from('transferencias')
        .select('*', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
      supabase
        .from('cartoes')
        .select('*', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
    ])

  const perfil = (perfilRes.data ?? {}) as {
    welcome_visto_em?: string | null
    onboarding_dispensado_em?: string | null
    tour_concluido_em?: string | null
  }

  // Uma categoria é "personalizada" quando não é uma das padrão do seed.
  const nomesPadrao = new Set<string>()
  for (const c of (padraoRes.data ?? []) as Array<{ nome?: string | null; nome_en?: string | null }>) {
    if (c.nome) nomesPadrao.add(c.nome.trim().toLowerCase())
    if (c.nome_en) nomesPadrao.add(c.nome_en.trim().toLowerCase())
  }
  const temCategoriaPersonalizada = ((categoriasRes.data ?? []) as Array<{ nome?: string }>).some(
    (c) => c.nome && !nomesPadrao.has(c.nome.trim().toLowerCase())
  )

  const passos: PassoOnboarding[] = [
    {
      id: 'transacao',
      titulo: 'Registre sua primeira transação',
      descricao: 'Use o botão + para lançar uma entrada ou saída em segundos.',
      href: '/dashboard',
      cta: 'Ir para o dashboard',
      concluido: (transacoesRes.count ?? 0) > 0,
    },
    {
      id: 'carteira',
      titulo: 'Cadastre uma carteira',
      descricao: 'Separe seu dinheiro por banco, conta digital ou dinheiro em espécie.',
      href: '/configuracoes?aba=carteiras',
      cta: 'Criar carteira',
      concluido: (carteirasRes.count ?? 0) > 0,
    },
    {
      id: 'transferencia',
      titulo: 'Faça uma transferência entre carteiras',
      descricao: 'Mova dinheiro entre suas contas sem contar como receita ou despesa.',
      href: '/dashboard',
      cta: 'Transferir',
      concluido: (transferenciasRes.count ?? 0) > 0,
    },
    {
      id: 'cartao',
      titulo: 'Cadastre um cartão de crédito',
      descricao: 'Acompanhe fatura, limite e vencimento em um lugar só.',
      href: '/configuracoes?aba=cartoes',
      cta: 'Criar cartão',
      concluido: (cartoesRes.count ?? 0) > 0,
    },
    {
      id: 'categoria',
      titulo: 'Personalize suas categorias',
      descricao: 'Crie ou renomeie categorias para classificar suas entradas e saídas.',
      href: '/configuracoes?aba=categorias',
      cta: 'Abrir categorias',
      concluido: temCategoriaPersonalizada,
    },
    {
      id: 'aparencia',
      titulo: 'Deixe do seu jeito',
      descricao: 'Troque o tema claro/escuro ou o idioma em Configurações → Aparência.',
      href: '/configuracoes?aba=aparencia',
      cta: 'Ajustar aparência',
      concluido: false,
    },
    {
      id: 'meta',
      titulo: 'Crie uma meta',
      descricao: 'Defina um objetivo e acompanhe o progresso automaticamente.',
      href: '/metas',
      cta: 'Criar meta',
      concluido: (metasRes.count ?? 0) > 0,
    },
    {
      id: 'recorrente',
      titulo: 'Cadastre um lançamento recorrente',
      descricao: 'Aluguel, assinaturas e mensalidades entram na previsão de caixa.',
      href: '/pro/recorrentes',
      cta: 'Cadastrar recorrente',
      concluido: (recorrentesRes.count ?? 0) > 0,
    },
  ]

  return {
    welcomeVisto: !!perfil.welcome_visto_em,
    checklistDispensado: !!perfil.onboarding_dispensado_em,
    tourConcluido: !!perfil.tour_concluido_em,
    passos,
  }
}
