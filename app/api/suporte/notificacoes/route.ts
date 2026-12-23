import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

/**
 * Contador de notificações do suporte:
 * - usuário: tickets com resposta do suporte aguardando ele;
 * - super: tickets aguardando resposta do suporte.
 */
export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ count: 0 })

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id, tenants(plano)')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) return NextResponse.json({ count: 0 })

    const ehSuper = ((profile.tenants as { plano?: string } | null)?.plano) === 'super'

    // Não visto = nunca aberto ou atualizado depois da última visualização.
    if (ehSuper) {
      const { data } = await supabase.from('tickets').select('id, atualizado_em, visto_super_em')
      const count = (data ?? []).filter(
        (t) => !t.visto_super_em || new Date(t.atualizado_em) > new Date(t.visto_super_em)
      ).length
      return NextResponse.json({ count, tipo: 'super' })
    }

    const { data } = await supabase
      .from('tickets')
      .select('id, atualizado_em, visto_usuario_em')
      .eq('tenant_id', profile.tenant_id)
    const count = (data ?? []).filter(
      (t) => !t.visto_usuario_em || new Date(t.atualizado_em) > new Date(t.visto_usuario_em)
    ).length
    return NextResponse.json({ count, tipo: 'usuario' })
  } catch {
    return NextResponse.json({ count: 0 })
  }
}
