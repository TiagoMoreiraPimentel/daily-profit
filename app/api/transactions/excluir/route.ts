import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

    const access = await getStatusPlano()
    if (!access?.acesso_ativo) {
      return NextResponse.json(
        { error: 'Seu período grátis de 7 dias terminou. Assine para continuar; sem assinatura ativa, o acesso fica desativado automaticamente.' },
        { status: 403 }
      )
    }

    const body = await request.json().catch(() => null) as { id?: string } | null
    const id = typeof body?.id === 'string' ? body.id.trim() : ''
    if (!id) return NextResponse.json({ error: 'ID da transação é obrigatório' }, { status: 400 })

    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) {
      console.error('Erro ao excluir transação:', error)
      return NextResponse.json({ error: 'Erro ao excluir. Tente novamente.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
