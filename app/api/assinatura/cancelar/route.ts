import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase-server'
import { cancelarAssinaturaAsaas } from '@/lib/asaas'

/**
 * Cancela a assinatura do usuário no Asaas e marca a linha local como cancelada.
 * O acesso pago continua até o vencimento já registrado (plano_vencimento).
 */
export async function POST() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }

    const { data: assinatura } = await supabase
      .from('subscriptions')
      .select('id, status, provedor, provedor_assinatura_id')
      .eq('tenant_id', profile.tenant_id)
      .maybeSingle()

    if (!assinatura) {
      return NextResponse.json({ error: 'Nenhuma assinatura encontrada.' }, { status: 400 })
    }
    if (assinatura.status !== 'authorized') {
      return NextResponse.json({ error: 'A assinatura já está cancelada.' }, { status: 400 })
    }

    if (assinatura.provedor === 'asaas' && assinatura.provedor_assinatura_id) {
      try {
        await cancelarAssinaturaAsaas(assinatura.provedor_assinatura_id)
      } catch (error) {
        console.error('Erro ao cancelar assinatura no Asaas:', error)
        return NextResponse.json(
          { error: 'Não foi possível cancelar no Asaas agora. Tente novamente.' },
          { status: 502 }
        )
      }
    }

    // Escrita de assinatura é só service_role (RLS).
    const admin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )
    const { error } = await admin
      .from('subscriptions')
      .update({ status: 'cancelled' })
      .eq('tenant_id', profile.tenant_id)

    if (error) {
      console.error('Erro ao marcar assinatura como cancelada:', error)
      return NextResponse.json({ error: 'Assinatura cancelada no Asaas, mas não foi possível atualizar aqui.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado ao cancelar assinatura:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
