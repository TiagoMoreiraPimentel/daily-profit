import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { getHojeUsuario } from '@/lib/i18n-server'
import { proximaOcorrenciaMensal } from '@/lib/recorrentes'

const SUBSCRIPTION_REQUIRED_ERROR =
  'Seu período grátis de 7 dias terminou. Assine para continuar; sem assinatura ativa, o acesso fica desativado automaticamente.'

async function checkProAccess() {
  const access = await getStatusPlano()
  if (!access?.acesso_ativo || (access.plano !== 'pro' && access.plano !== 'super')) {
    return NextResponse.json({ error: SUBSCRIPTION_REQUIRED_ERROR }, { status: 403 })
  }
  return null
}

async function getTenantId() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) }

  const { data: profile } = await supabase
    .from('users')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) {
    return { error: NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 }) }
  }
  return { tenantId: profile.tenant_id as string }
}

export async function POST(request: Request) {
  try {
    const denied = await checkProAccess()
    if (denied) return denied

    const ctx = await getTenantId()
    if (ctx.error) return ctx.error

    const body = await request.json().catch(() => null) as Record<string, any> | null
    if (!body) return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })

    const supabase = await createClient()
    const frequencia = body.frequencia ?? 'mensal'
    const diaDoMes = Number(body.dia_do_mes ?? 1)
    const { error } = await supabase.from('recurring').insert({
      tenant_id: ctx.tenantId,
      tipo: body.tipo,
      descricao: typeof body.descricao === 'string' ? body.descricao.trim() : '',
      valor: Number(body.valor),
      ativo: true,
      frequencia,
      natureza: body.natureza === 'pessoal' ? 'pessoal' : 'negocio',
      dia_do_mes: body.dia_do_mes ?? 1,
      data_inicio: body.data_inicio ?? null,
      total_parcelas: body.total_parcelas ?? null,
      parcelas_pagas: body.parcelas_pagas ?? 0,
      proximo_vencimento:
        frequencia === 'mensal' && Number.isFinite(diaDoMes)
          ? proximaOcorrenciaMensal(diaDoMes, (await getHojeUsuario()))
          : null,
    })

    if (error) {
      console.error('Erro ao cadastrar recorrente:', error)
      return NextResponse.json(
        { error: 'Erro ao salvar. Tente novamente. (Se o banco ainda não foi atualizado, rode o SQL de migração.)' },
        { status: 500 }
      )
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const denied = await checkProAccess()
    if (denied) return denied

    const ctx = await getTenantId()
    if (ctx.error) return ctx.error

    let id = new URL(request.url).searchParams.get('id') ?? ''
    if (!id) {
      const body = await request.json().catch(() => null) as { id?: string } | null
      id = typeof body?.id === 'string' ? body.id : ''
    }
    if (!id) return NextResponse.json({ error: 'ID do lançamento não informado.' }, { status: 400 })

    const supabase = await createClient()
    const { error } = await supabase
      .from('recurring')
      .delete()
      .eq('id', id)
      .eq('tenant_id', ctx.tenantId)

    if (error) {
      console.error('Erro ao remover recorrente:', error)
      return NextResponse.json({ error: 'Erro ao remover.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
