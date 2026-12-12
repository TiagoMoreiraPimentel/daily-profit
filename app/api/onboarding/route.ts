import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

const COLUNAS = {
  welcome_visto: 'welcome_visto_em',
  checklist_dispensado: 'onboarding_dispensado_em',
  tour_concluido: 'tour_concluido_em',
} as const

type Acao = keyof typeof COLUNAS

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const body = await request.json().catch(() => null) as { acao?: string } | null
    const acao = body?.acao as Acao | undefined
    if (!acao || !(acao in COLUNAS)) {
      return NextResponse.json({ error: 'Ação inválida' }, { status: 400 })
    }

    const { error } = await supabase
      .from('users')
      .update({ [COLUNAS[acao]]: new Date().toISOString() })
      .eq('id', user.id)

    if (error) {
      console.error('Erro ao salvar onboarding:', error)
      return NextResponse.json({ error: 'Erro ao salvar' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
