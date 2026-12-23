import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { getLocalidade } from '@/lib/i18n-server'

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

function validarDia(value: unknown, padrao: number): number | null {
  const n = Number(value ?? padrao)
  if (!Number.isInteger(n) || n < 1 || n > 31) return null
  return n
}

export async function GET() {
  try {
    const ctx = await getTenantId()
    if (ctx.error) return ctx.error

    const supabase = await createClient()
    const { data, error } = await supabase
      .from('cartoes')
      .select('*, carteiras(nome, saldo_inicial)')
      .eq('tenant_id', ctx.tenantId)
      .order('nome')

    if (error) {
      console.error('Erro ao buscar cartões:', error)
      return NextResponse.json({ error: 'Erro ao buscar cartões.' }, { status: 500 })
    }

    return NextResponse.json({ cartoes: data ?? [] })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const denied = await checkAcesso()
    if (denied) return denied
    const ctx = await getTenantId()
    if (ctx.error) return ctx.error

    const body = await request.json().catch(() => null) as Record<string, unknown> | null
    if (!body) return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })

    const nome = (body.nome ?? '').toString().trim().slice(0, 60)
    const limite = Number(body.limite ?? 0)
    const fechamento = validarDia(body.dia_fechamento, 1)
    const vencimento = validarDia(body.dia_vencimento, 10)
    const cor = (body.cor ?? '').toString().trim().slice(0, 20) || null

    if (!nome) return NextResponse.json({ error: 'Informe o nome do cartão.' }, { status: 400 })
    if (!Number.isFinite(limite) || limite < 0) {
      return NextResponse.json({ error: 'Informe um limite válido.' }, { status: 400 })
    }
    if (fechamento === null || vencimento === null) {
      return NextResponse.json({ error: 'Dias de fechamento e vencimento devem ser entre 1 e 31.' }, { status: 400 })
    }

    const supabase = await createClient()

    // Cria a carteira que guarda o saldo (dívida) do cartão.
    const { data: carteira, error: carteiraErr } = await supabase
      .from('carteiras')
      .insert({
        tenant_id: ctx.tenantId,
        // SOX 22/12: conta dos EUA ganha "Chase card" em vez de "Cartão Chase"
        nome: ((await getLocalidade()) === 'EUA' ? `${nome} card` : `Cartão ${nome}`).slice(0, 80),
        tipo: 'cartao',
        saldo_inicial: 0,
        cor,
      })
      .select('id')
      .single()

    if (carteiraErr || !carteira) {
      console.error('Erro ao criar carteira do cartão:', carteiraErr)
      return NextResponse.json({ error: 'Erro ao criar a carteira do cartão.' }, { status: 500 })
    }

    const { error } = await supabase.from('cartoes').insert({
      tenant_id: ctx.tenantId,
      carteira_id: carteira.id,
      nome,
      limite,
      dia_fechamento: fechamento,
      dia_vencimento: vencimento,
      cor,
    })

    if (error) {
      console.error('Erro ao criar cartão:', error)
      await supabase.from('carteiras').delete().eq('id', carteira.id).eq('tenant_id', ctx.tenantId)
      return NextResponse.json({ error: 'Erro ao salvar o cartão.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const denied = await checkAcesso()
    if (denied) return denied
    const ctx = await getTenantId()
    if (ctx.error) return ctx.error

    const body = await request.json().catch(() => null) as Record<string, unknown> | null
    const id = typeof body?.id === 'string' ? body.id : ''
    if (!body || !id) return NextResponse.json({ error: 'ID do cartão não informado.' }, { status: 400 })

    const campos: Record<string, unknown> = {}
    if (body.nome !== undefined) {
      const nome = (body.nome ?? '').toString().trim().slice(0, 60)
      if (!nome) return NextResponse.json({ error: 'Informe o nome do cartão.' }, { status: 400 })
      campos.nome = nome
    }
    if (body.limite !== undefined) {
      const limite = Number(body.limite)
      if (!Number.isFinite(limite) || limite < 0) {
        return NextResponse.json({ error: 'Informe um limite válido.' }, { status: 400 })
      }
      campos.limite = limite
    }
    if (body.dia_fechamento !== undefined) {
      const dia = validarDia(body.dia_fechamento, 1)
      if (dia === null) return NextResponse.json({ error: 'Dia de fechamento inválido.' }, { status: 400 })
      campos.dia_fechamento = dia
    }
    if (body.dia_vencimento !== undefined) {
      const dia = validarDia(body.dia_vencimento, 10)
      if (dia === null) return NextResponse.json({ error: 'Dia de vencimento inválido.' }, { status: 400 })
      campos.dia_vencimento = dia
    }
    if (body.cor !== undefined) campos.cor = (body.cor ?? '').toString().trim().slice(0, 20) || null
    if (body.ativo !== undefined) campos.ativo = body.ativo === true

    if (Object.keys(campos).length === 0) {
      return NextResponse.json({ error: 'Nada para atualizar.' }, { status: 400 })
    }

    const supabase = await createClient()
    const { error } = await supabase
      .from('cartoes')
      .update(campos)
      .eq('id', id)
      .eq('tenant_id', ctx.tenantId)

    if (error) {
      console.error('Erro ao atualizar cartão:', error)
      return NextResponse.json({ error: 'Erro ao atualizar o cartão.' }, { status: 500 })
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
    if (!id) return NextResponse.json({ error: 'ID do cartão não informado.' }, { status: 400 })

    const supabase = await createClient()
    const { error } = await supabase
      .from('cartoes')
      .delete()
      .eq('id', id)
      .eq('tenant_id', ctx.tenantId)

    if (error) {
      console.error('Erro ao excluir cartão:', error)
      return NextResponse.json({ error: 'Erro ao excluir o cartão.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
