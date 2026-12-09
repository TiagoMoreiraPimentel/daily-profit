import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

const CATEGORIAS_PADRAO = [
  { nome: 'Vendas', tipo: 'entrada', natureza: 'negocio' },
  { nome: 'Serviços', tipo: 'entrada', natureza: 'negocio' },
  { nome: 'Outras entradas', tipo: 'entrada', natureza: 'negocio' },
  { nome: 'Materiais/Insumos', tipo: 'saida', natureza: 'negocio' },
  { nome: 'Aluguel', tipo: 'saida', natureza: 'negocio' },
  { nome: 'Contas/Internet', tipo: 'saida', natureza: 'negocio' },
  { nome: 'Impostos/Taxas', tipo: 'saida', natureza: 'negocio' },
  { nome: 'Marketing', tipo: 'saida', natureza: 'negocio' },
  { nome: 'Outras saídas', tipo: 'saida', natureza: 'negocio' },
  { nome: 'Salário/Renda extra', tipo: 'entrada', natureza: 'pessoal' },
  { nome: 'Outras entradas pessoais', tipo: 'entrada', natureza: 'pessoal' },
  { nome: 'Alimentação', tipo: 'saida', natureza: 'pessoal' },
  { nome: 'Transporte', tipo: 'saida', natureza: 'pessoal' },
  { nome: 'Moradia', tipo: 'saida', natureza: 'pessoal' },
  { nome: 'Saúde/Lazer', tipo: 'saida', natureza: 'pessoal' },
] as const

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const confirmacao = (body as { confirmacao?: string } | null)?.confirmacao

    if (confirmacao !== 'RESETAR') {
      return NextResponse.json(
        { error: 'Confirmação inválida. Digite RESETAR para continuar.' },
        { status: 400 }
      )
    }

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }

    const tenantId = profile.tenant_id

    // Ordem importa por causa de FKs (transactions -> carteiras/categorias)
    const { error: txError } = await supabase
      .from('transactions')
      .delete()
      .eq('tenant_id', tenantId)
    if (txError) {
      console.error('Erro ao resetar transações:', txError)
      return NextResponse.json({ error: 'Erro ao apagar transações' }, { status: 500 })
    }

    const { error: recError } = await supabase
      .from('recurring')
      .delete()
      .eq('tenant_id', tenantId)
    if (recError) {
      console.error('Erro ao resetar recorrentes:', recError)
      return NextResponse.json({ error: 'Erro ao apagar contas recorrentes' }, { status: 500 })
    }

    const { error: cartError } = await supabase
      .from('carteiras')
      .delete()
      .eq('tenant_id', tenantId)
    if (cartError) {
      console.error('Erro ao resetar carteiras:', cartError)
      return NextResponse.json({ error: 'Erro ao apagar carteiras' }, { status: 500 })
    }

    const { error: catError } = await supabase
      .from('categorias')
      .delete()
      .eq('tenant_id', tenantId)
    if (catError) {
      console.error('Erro ao resetar categorias:', catError)
      return NextResponse.json({ error: 'Erro ao apagar categorias' }, { status: 500 })
    }

    const categoriasSeed = CATEGORIAS_PADRAO.map((c) => ({
      tenant_id: tenantId,
      nome: c.nome,
      tipo: c.tipo,
      natureza: c.natureza,
    }))

    const { error: seedError } = await supabase
      .from('categorias')
      .insert(categoriasSeed)

    if (seedError) {
      console.error('Erro ao recriar categorias padr?o:', seedError)
      return NextResponse.json(
        { error: 'Dados apagados, mas houve erro ao recriar categorias padr?o' },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado no reset:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
