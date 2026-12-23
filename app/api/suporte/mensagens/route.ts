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

/** Responde um ticket (usuário no próprio ticket ou super em qualquer um). */
export async function POST(request: Request) {
  try {
    const ctx = await contexto()
    if (ctx.erro) return ctx.erro

    const body = await request.json().catch(() => null) as
      | { ticket_id?: string; mensagem?: string }
      | null
    const ticketId = typeof body?.ticket_id === 'string' ? body.ticket_id : ''
    const mensagem = (body?.mensagem ?? '').toString().trim().slice(0, 4000)

    if (!ticketId || !mensagem) {
      return NextResponse.json({ error: 'Mensagem vazia.' }, { status: 400 })
    }

    const db = admin()
    const { data: ticket } = await db
      .from('tickets')
      .select('id, tenant_id, status')
      .eq('id', ticketId)
      .maybeSingle()

    if (!ticket) return NextResponse.json({ error: 'Ticket não encontrado.' }, { status: 404 })
    if (!ctx.ehSuper && ticket.tenant_id !== ctx.tenantId) {
      return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    }

    const { error } = await db.from('ticket_mensagens').insert({
      ticket_id: ticketId,
      tenant_id: ticket.tenant_id,
      autor_id: ctx.user.id,
      autor_tipo: ctx.ehSuper ? 'super' : 'usuario',
      mensagem,
    })

    if (error) {
      console.error('Erro ao responder ticket:', error)
      return NextResponse.json({ error: 'Erro ao enviar a mensagem.' }, { status: 500 })
    }

    const agora = new Date().toISOString()
    await db
      .from('tickets')
      .update({
        status: ctx.ehSuper ? 'respondido' : 'aberto',
        atualizado_em: agora,
        ...(ctx.ehSuper ? { visto_super_em: agora } : { visto_usuario_em: agora }),
      })
      .eq('id', ticketId)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado ao responder ticket:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
