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
      carteira_origem_id?: string
      carteira_destino_id?: string
      valor?: number | string
      data?: string
      descricao?: string
    } | null

    const origem = typeof body?.carteira_origem_id === 'string' ? body.carteira_origem_id : ''
    const destino = typeof body?.carteira_destino_id === 'string' ? body.carteira_destino_id : ''
    const valor = Number(body?.valor)
    const data = isValidISODate(body?.data) ? body!.data! : await getHojeUsuario()
    const descricao = (body?.descricao ?? '').toString().trim().slice(0, 120) || null

    if (!origem || !destino) {
      return NextResponse.json({ error: 'Selecione a carteira de origem e a de destino.' }, { status: 400 })
    }
    if (origem === destino) {
      return NextResponse.json({ error: 'A origem e o destino devem ser diferentes.' }, { status: 400 })
    }
    if (!Number.isFinite(valor) || valor <= 0) {
      return NextResponse.json({ error: 'Informe um valor maior que zero.' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: carteiras } = await supabase
      .from('carteiras')
      .select('id')
      .eq('tenant_id', ctx.tenantId)
      .in('id', [origem, destino])

    if ((carteiras ?? []).length !== 2) {
      return NextResponse.json({ error: 'Carteira inválida.' }, { status: 400 })
    }

    const { error } = await supabase.from('transferencias').insert({
      tenant_id: ctx.tenantId,
      carteira_origem_id: origem,
      carteira_destino_id: destino,
      valor,
      data,
      descricao,
    })

    if (error) {
      console.error('Erro ao criar transferência:', error)
      return NextResponse.json({ error: 'Erro ao salvar a transferência.' }, { status: 500 })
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
    if (!id) return NextResponse.json({ error: 'ID da transferência não informado.' }, { status: 400 })

    const supabase = await createClient()
    const { error } = await supabase
      .from('transferencias')
      .delete()
      .eq('id', id)
      .eq('tenant_id', ctx.tenantId)

    if (error) {
      console.error('Erro ao excluir transferência:', error)
      return NextResponse.json({ error: 'Erro ao excluir a transferência.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
