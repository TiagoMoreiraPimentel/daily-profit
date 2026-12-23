import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase-server'

/** Marca como vistos os tickets da tela atual (usuário ou super). */
export async function POST() {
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
    const agora = new Date().toISOString()

    const admin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    if (ehSuper) {
      await admin
        .from('tickets')
        .update({ visto_super_em: agora })
        .gt('criado_em', '1970-01-01')
    } else {
      await admin
        .from('tickets')
        .update({ visto_usuario_em: agora })
        .eq('tenant_id', profile.tenant_id)
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro ao marcar tickets como vistos:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
