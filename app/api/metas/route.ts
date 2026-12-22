import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { getHojeUsuario } from '@/lib/i18n-server'
import { isValidISODate } from '@/lib/periodo'

const TIPOS = ['economia', 'receita', 'lucro', 'limite']
const NATUREZAS = ['negocio', 'pessoal', 'todos']
const PERIODICIDADES = ['unica', 'mensal']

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

function limparCategoria(value: unknown): string | null {
  const texto = (value ?? '').toString().trim().slice(0, 80)
  return texto || null
}

export async function POST(request: Request) {
  try {
    const denied = await checkAcesso()
    if (denied) return denied
    const ctx = await getTenantId()
    if (ctx.error) return ctx.error

    const body = await request.json().catch(() => null) as Record<string, unknown> | null
    if (!body) return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })

    const nome = (body.nome ?? '').toString().trim().slice(0, 80)
    const tipo = String(body.tipo ?? '')
    const natureza = String(body.natureza ?? 'negocio')
    const periodicidade = String(body.periodicidade ?? 'unica')
    const valorAlvo = Number(body.valor_alvo)
    const dataInicio = isValidISODate(body.data_inicio) ? body.data_inicio : (await getHojeUsuario())
    const dataFim = isValidISODate(body.data_fim) ? body.data_fim : null

    if (!nome) return NextResponse.json({ error: 'Informe o nome da meta.' }, { status: 400 })
    if (!TIPOS.includes(tipo)) return NextResponse.json({ error: 'Tipo de meta inválido.' }, { status: 400 })
    if (!NATUREZAS.includes(natureza)) return NextResponse.json({ error: 'Natureza inválida.' }, { status: 400 })
    if (!PERIODICIDADES.includes(periodicidade)) return NextResponse.json({ error: 'Periodicidade inválida.' }, { status: 400 })
    if (!Number.isFinite(valorAlvo) || valorAlvo <= 0) {
      return NextResponse.json({ error: 'Informe um valor alvo maior que zero.' }, { status: 400 })
    }
    if (dataFim && dataFim < dataInicio) {
      return NextResponse.json({ error: 'A data final deve ser depois do início.' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data, error } = await supabase
      .from('metas')
      .insert({
        tenant_id: ctx.tenantId,
        nome,
        tipo,
        natureza,
        valor_alvo: valorAlvo,
        data_inicio: dataInicio,
        data_fim: dataFim,
        periodicidade,
        categoria: tipo === 'economia' ? null : limparCategoria(body.categoria),
      })
      .select('id')
      .single()

    if (error) {
      console.error('Erro ao criar meta:', error)
      return NextResponse.json({ error: 'Erro ao salvar a meta.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, id: data.id })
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
    if (!body || !id) return NextResponse.json({ error: 'ID da meta não informado.' }, { status: 400 })

    const campos: Record<string, unknown> = {}

    if (body.nome !== undefined) {
      const nome = (body.nome ?? '').toString().trim().slice(0, 80)
      if (!nome) return NextResponse.json({ error: 'Informe o nome da meta.' }, { status: 400 })
      campos.nome = nome
    }
    if (body.tipo !== undefined) {
      if (!TIPOS.includes(String(body.tipo))) return NextResponse.json({ error: 'Tipo de meta inválido.' }, { status: 400 })
      campos.tipo = String(body.tipo)
    }
    if (body.natureza !== undefined) {
      if (!NATUREZAS.includes(String(body.natureza))) return NextResponse.json({ error: 'Natureza inválida.' }, { status: 400 })
      campos.natureza = String(body.natureza)
    }
    if (body.periodicidade !== undefined) {
      if (!PERIODICIDADES.includes(String(body.periodicidade))) return NextResponse.json({ error: 'Periodicidade inválida.' }, { status: 400 })
      campos.periodicidade = String(body.periodicidade)
    }
    if (body.valor_alvo !== undefined) {
      const valor = Number(body.valor_alvo)
      if (!Number.isFinite(valor) || valor <= 0) return NextResponse.json({ error: 'Informe um valor alvo maior que zero.' }, { status: 400 })
      campos.valor_alvo = valor
    }
    if (body.data_inicio !== undefined && isValidISODate(body.data_inicio)) campos.data_inicio = body.data_inicio
    if (body.data_fim !== undefined) {
      campos.data_fim = isValidISODate(body.data_fim) ? body.data_fim : null
    }
    if (body.categoria !== undefined) campos.categoria = limparCategoria(body.categoria)
    if (body.ativo !== undefined) campos.ativo = body.ativo === true

    if (Object.keys(campos).length === 0) {
      return NextResponse.json({ error: 'Nada para atualizar.' }, { status: 400 })
    }

    const supabase = await createClient()
    const { error } = await supabase
      .from('metas')
      .update(campos)
      .eq('id', id)
      .eq('tenant_id', ctx.tenantId)

    if (error) {
      console.error('Erro ao atualizar meta:', error)
      return NextResponse.json({ error: 'Erro ao atualizar a meta.' }, { status: 500 })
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
    if (!id) return NextResponse.json({ error: 'ID da meta não informado.' }, { status: 400 })

    const supabase = await createClient()
    const { error } = await supabase
      .from('metas')
      .delete()
      .eq('id', id)
      .eq('tenant_id', ctx.tenantId)

    if (error) {
      console.error('Erro ao excluir meta:', error)
      return NextResponse.json({ error: 'Erro ao excluir a meta.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
