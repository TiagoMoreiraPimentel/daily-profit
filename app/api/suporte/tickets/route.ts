import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase-server'

async function contexto() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { erro: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) }

  const { data: profile } = await supabase
    .from('users')
    .select('tenant_id, tenants(plano)')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) {
    return { erro: NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 }) }
  }

  const plano = (profile.tenants as { plano?: string } | null)?.plano
  return { supabase, user, tenantId: profile.tenant_id as string, ehSuper: plano === 'super' }
}

function admin() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

/** Cria um ticket de suporte (título + descrição). */
export async function POST(request: Request) {
  try {
    const ctx = await contexto()
    if (ctx.erro) return ctx.erro

    const body = await request.json().catch(() => null) as
      | { titulo?: string; descricao?: string }
      | null

    const titulo = (body?.titulo ?? '').toString().trim().slice(0, 120)
    const descricao = (body?.descricao ?? '').toString().trim().slice(0, 4000)

    if (!titulo || !descricao) {
      return NextResponse.json({ error: 'Informe o título e a descrição.' }, { status: 400 })
    }

    const telefone = (ctx.user.user_metadata?.telefone ?? '').toString().trim().slice(0, 30) || null
    const agora = new Date().toISOString()

    const { data, error } = await admin()
      .from('tickets')
      .insert({
        tenant_id: ctx.tenantId,
        autor_id: ctx.user.id,
        titulo,
        descricao,
        contato_email: ctx.user.email ?? null,
        contato_telefone: telefone,
        visto_usuario_em: agora,
      })
      .select('id')
      .single()

    if (error) {
      console.error('Erro ao criar ticket:', error)
      return NextResponse.json({ error: 'Erro ao abrir o ticket.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, id: data.id })
  } catch (error) {
    console.error('Erro inesperado ao criar ticket:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
