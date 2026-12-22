import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { getHojeUsuario } from '@/lib/i18n-server'

const SUBSCRIPTION_REQUIRED_ERROR =
  'Seu período grátis de 7 dias terminou. Assine para continuar; sem assinatura ativa, o acesso fica desativado automaticamente.'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const access = await getStatusPlano()
    if (!access?.acesso_ativo) {
      return NextResponse.json({ error: SUBSCRIPTION_REQUIRED_ERROR }, { status: 403 })
    }

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }

    const body = await request.json().catch(() => null) as {
      tipo?: unknown
      valor?: unknown
      descricao?: unknown
      natureza?: unknown
      categoria?: unknown
      carteira_id?: unknown
      data?: unknown
    } | null

    if (!body) return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })

    const tipo = body.tipo
    if (tipo !== 'entrada' && tipo !== 'saida') {
      return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
    }

    const natureza = body.natureza
    if (natureza !== 'negocio' && natureza !== 'pessoal') {
      return NextResponse.json({ error: 'Natureza inválida' }, { status: 400 })
    }

    const valorNumerico = typeof body.valor === 'number' ? body.valor : Number(body.valor)
    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      return NextResponse.json({ error: 'Valor inválido' }, { status: 400 })
    }

    const descricao =
      typeof body.descricao === 'string' && body.descricao.trim() ? body.descricao.trim() : null
    const categoria =
      typeof body.categoria === 'string' && body.categoria.trim() ? body.categoria.trim() : null
    const carteiraId =
      typeof body.carteira_id === 'string' && body.carteira_id.trim() ? body.carteira_id.trim() : null

    const data =
      typeof body.data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.data)
        ? body.data
        : (await getHojeUsuario())

    if (carteiraId) {
      const { data: carteira } = await supabase
        .from('carteiras')
        .select('id')
        .eq('id', carteiraId)
        .eq('tenant_id', profile.tenant_id)
        .maybeSingle()
      if (!carteira) return NextResponse.json({ error: 'Carteira inválida.' }, { status: 400 })
    }

    const { data: created, error } = await supabase
      .from('transactions')
      .insert({
        tenant_id: profile.tenant_id,
        tipo,
        valor: valorNumerico,
        descricao,
        natureza,
        categoria,
        carteira_id: carteiraId,
        data,
      })
      .select('id')
      .single()

    if (error) {
      console.error('Erro ao inserir transação:', error)
      return NextResponse.json({ error: 'Erro ao salvar. Tente novamente.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, transaction_id: created.id })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
