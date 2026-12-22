import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { getHojeUsuario } from '@/lib/i18n-server'
import { isValidISODate } from '@/lib/periodo'

async function checkAcesso() {
  const access = await getStatusPlano()
  if (!access?.acesso_ativo) {
    return NextResponse.json(
      { error: 'Seu período grátis de 7 dias terminou. Assine para continuar; sem assinatura ativa, o acesso fica desativado automaticamente.' },
      { status: 403 }
    )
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
    const denied = await checkAcesso()
    if (denied) return denied
    const ctx = await getTenantId()
    if (ctx.error) return ctx.error

    const body = await request.json().catch(() => null) as {
      meta_id?: string
      valor?: number | string
      data?: string
      observacao?: string
    } | null

    const metaId = typeof body?.meta_id === 'string' ? body.meta_id : ''
    const valor = Number(body?.valor)
    const data = isValidISODate(body?.data) ? body!.data! : (await getHojeUsuario())
    const observacao = (body?.observacao ?? '').toString().trim().slice(0, 200) || null

    if (!metaId) return NextResponse.json({ error: 'Meta não informada.' }, { status: 400 })
    if (!Number.isFinite(valor) || valor <= 0) {
      return NextResponse.json({ error: 'Informe um valor de aporte maior que zero.' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: meta } = await supabase
      .from('metas')
      .select('id')
      .eq('id', metaId)
      .eq('tenant_id', ctx.tenantId)
      .maybeSingle()

    if (!meta) return NextResponse.json({ error: 'Meta não encontrada.' }, { status: 404 })

    const { error } = await supabase.from('meta_aportes').insert({
      meta_id: metaId,
      tenant_id: ctx.tenantId,
      valor,
      data,
      observacao,
    })

    if (error) {
      console.error('Erro ao registrar aporte:', error)
      return NextResponse.json({ error: 'Erro ao registrar o aporte.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const denied = await checkAcesso()
    if (denied) return denied
    const ctx = await getTenantId()
    if (ctx.error) return ctx.error

    let id = new URL(request.url).searchParams.get('id') ?? ''
    if (!id) {
      const body = await request.json().catch(() => null) as { id?: string } | null
      id = typeof body?.id === 'string' ? body.id : ''
    }
    if (!id) return NextResponse.json({ error: 'ID do aporte não informado.' }, { status: 400 })

    const supabase = await createClient()
    const { error } = await supabase
      .from('meta_aportes')
      .delete()
      .eq('id', id)
      .eq('tenant_id', ctx.tenantId)

    if (error) {
      console.error('Erro ao excluir aporte:', error)
      return NextResponse.json({ error: 'Erro ao excluir o aporte.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
