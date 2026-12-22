import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const access = await getStatusPlano()
    if (!access?.acesso_ativo) {
      return NextResponse.json(
        { error: 'Seu período grátis de 7 dias terminou. Assine para continuar; sem assinatura ativa, o acesso fica desativado automaticamente.' },
        { status: 403 }
      )
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })
    }

    const { id, tipo, valor, descricao, natureza, categoria, carteira_id, data: dataNova } = body as {
      data?: unknown
      id?: unknown
      tipo?: unknown
      valor?: unknown
      descricao?: unknown
      natureza?: unknown
      categoria?: unknown
      carteira_id?: unknown
    }

    if (typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'ID da transação é obrigatório' }, { status: 400 })
    }

    if (tipo !== 'entrada' && tipo !== 'saida') {
      return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
    }

    if (natureza !== 'negocio' && natureza !== 'pessoal') {
      return NextResponse.json({ error: 'Natureza inválida' }, { status: 400 })
    }

    const valorNumerico = typeof valor === 'number' ? valor : Number(valor)
    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      return NextResponse.json({ error: 'Valor inválido' }, { status: 400 })
    }

    const descricaoFinal =
      typeof descricao === 'string' && descricao.trim() ? descricao.trim() : null
    const categoriaFinal =
      typeof categoria === 'string' && categoria.trim() ? categoria.trim() : null
    const carteiraIdFinal =
      typeof carteira_id === 'string' && carteira_id.trim() ? carteira_id.trim() : null

    const { data, error } = await supabase
      .from('transactions')
      .update({
        tipo,
        valor: valorNumerico,
        descricao: descricaoFinal,
        natureza,
        categoria: categoriaFinal,
        carteira_id: carteiraIdFinal,
        // Data só muda quando vem uma data válida (clientes antigos não mandam o campo).
        ...(typeof dataNova === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dataNova) ? { data: dataNova } : {}),
      })
      .eq('id', id)
      .select('id')
      .maybeSingle()

    if (error) {
      console.error('Erro ao editar transação:', error)
      return NextResponse.json({ error: 'Erro ao editar' }, { status: 500 })
    }

    if (!data) {
      return NextResponse.json({ error: 'Transação não encontrada' }, { status: 404 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}