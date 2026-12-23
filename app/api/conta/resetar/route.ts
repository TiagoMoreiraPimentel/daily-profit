import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { seedCategoriasPadrao, type CategoriaPadrao } from '@/lib/categorias-localidade'
import { normalizeLocalidade } from '@/lib/localidade'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const confirmacao = (body as { confirmacao?: string } | null)?.confirmacao

    // SOX 22/12: aceita RESET para conta em inglês
    const conf = (confirmacao ?? '').trim().toUpperCase()
    if (conf !== 'RESETAR' && conf !== 'RESET') {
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

    // Lê as categorias padrão (tabela do banco) antes de apagar qualquer coisa:
    // se a leitura falhar, nenhum dado é perdido.
    let categoriasSeed: CategoriaPadrao[]
    try {
      categoriasSeed = await seedCategoriasPadrao(
        supabase,
        normalizeLocalidade(user.user_metadata?.localidade)
      )
    } catch {
      return NextResponse.json(
        { error: 'Não foi possível carregar as categorias padrão. Nada foi apagado.' },
        { status: 500 }
      )
    }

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

    const { error: metaError } = await supabase
      .from('metas')
      .delete()
      .eq('tenant_id', tenantId)
    if (metaError) {
      console.error('Erro ao resetar metas:', metaError)
      return NextResponse.json({ error: 'Erro ao apagar metas' }, { status: 500 })
    }

    const { error: transfError } = await supabase
      .from('transferencias')
      .delete()
      .eq('tenant_id', tenantId)
    if (transfError) {
      console.error('Erro ao resetar transferências:', transfError)
      return NextResponse.json({ error: 'Erro ao apagar transferências' }, { status: 500 })
    }

    const { error: cartoesError } = await supabase
      .from('cartoes')
      .delete()
      .eq('tenant_id', tenantId)
    if (cartoesError) {
      console.error('Erro ao resetar cartões:', cartoesError)
      return NextResponse.json({ error: 'Erro ao apagar cartões' }, { status: 500 })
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

    const categoriasParaInserir = categoriasSeed.map((c) => ({
      tenant_id: tenantId,
      nome: c.nome,
      tipo: c.tipo,
      natureza: c.natureza,
    }))

    const { error: seedError } = await supabase
      .from('categorias')
      .insert(categoriasParaInserir)

    if (seedError) {
      console.error('Erro ao recriar categorias padrão:', seedError)
      return NextResponse.json(
        { error: 'Dados apagados, mas houve erro ao recriar categorias padrão' },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado no reset:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
