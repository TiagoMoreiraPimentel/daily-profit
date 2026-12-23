import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { isValidISODate } from '@/lib/periodo'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Lançamentos existentes no período, para a prévia marcar possíveis duplicatas. */
export async function GET(request: Request) {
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

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }

    const { searchParams } = new URL(request.url)
    const carteiraId = searchParams.get('carteira_id') ?? ''
    const inicio = searchParams.get('inicio')
    const fim = searchParams.get('fim')

    if (!UUID.test(carteiraId) || !isValidISODate(inicio) || !isValidISODate(fim) || inicio > fim) {
      return NextResponse.json({ error: 'Parâmetros inválidos.' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('transactions')
      .select('id, data, tipo, valor, descricao, categoria, external_id, carteira_id')
      .eq('tenant_id', profile.tenant_id)
      .gte('data', inicio)
      .lte('data', fim)
      .or(`carteira_id.eq.${carteiraId},carteira_id.is.null`)
      .order('data', { ascending: false })
      .limit(1000)

    if (error) {
      console.error('Erro ao buscar lançamentos para conciliação:', error)
      return NextResponse.json({ error: 'Erro ao buscar lançamentos.' }, { status: 500 })
    }

    return NextResponse.json({ transacoes: data ?? [] })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
