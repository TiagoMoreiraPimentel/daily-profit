import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase-server'

const STATUS = ['aberto', 'respondido', 'fechado'] as const

/** Abre/fecha um ticket. O dono pode fechar o próprio; o super pode mudar qualquer um. */
export async function PATCH(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id, tenants(plano)')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }
    const ehSuper = ((profile.tenants as { plano?: string } | null)?.plano) === 'super'

    const body = await request.json().catch(() => null) as
      | { ticket_id?: string; status?: string }
      | null
    const ticketId = typeof body?.ticket_id === 'string' ? body.ticket_id : ''
    const status = STATUS.find((s) => s === body?.status)
    if (!ticketId || !status) {
      return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 })
    }

    const db = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const { data: ticket } = await db
      .from('tickets')
      .select('id, tenant_id')
      .eq('id', ticketId)
      .maybeSingle()

    if (!ticket) return NextResponse.json({ error: 'Ticket não encontrado.' }, { status: 404 })
    if (!ehSuper && ticket.tenant_id !== profile.tenant_id) {
      return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    }

    const { error } = await db
      .from('tickets')
      .update({
        status,
        atualizado_em: new Date().toISOString(),
        ...(ehSuper
          ? { visto_super_em: new Date().toISOString() }
          : { visto_usuario_em: new Date().toISOString() }),
      })
      .eq('id', ticketId)

    if (error) {
      console.error('Erro ao atualizar ticket:', error)
      return NextResponse.json({ error: 'Erro ao atualizar o ticket.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado ao atualizar ticket:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
