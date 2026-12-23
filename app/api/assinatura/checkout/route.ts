import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { asaasConfigurado, criarCheckoutAssinatura } from '@/lib/asaas'
import { PRECO_PRO_MENSAL } from '@/lib/precos'

/** Cria um Checkout de assinatura no Asaas e devolve o link. */
export async function POST(request: Request) {
  try {
    if (!asaasConfigurado()) {
      return NextResponse.json(
        { error: 'Pagamento automático indisponível no momento.' },
        { status: 503 }
      )
    }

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

    const status = await getStatusPlano()
    if (status?.subscribed) {
      return NextResponse.json({ error: 'Sua assinatura já está ativa.' }, { status: 400 })
    }

    const origem = new URL(request.url).origin
    const appUrl = process.env.NEXT_PUBLIC_APP_URL
    const urlBase =
      appUrl && !appUrl.includes('localhost') ? appUrl.replace(/\/$/, '') : origem

    const checkout = await criarCheckoutAssinatura({
      valor: PRECO_PRO_MENSAL,
      urlBase,
      referencia: profile.tenant_id,
    })

    const admin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const { error } = await admin.from('subscriptions').upsert(
      {
        tenant_id: profile.tenant_id,
        plano: 'pro',
        status: 'pending',
        provedor: 'asaas',
        provedor_checkout_id: checkout.id,
      },
      { onConflict: 'tenant_id' }
    )
    if (error) console.error('Erro ao guardar o checkout:', error)

    return NextResponse.json({ url: checkout.url })
  } catch (error) {
    console.error('Erro ao criar checkout Asaas:', error)
    const msg = error instanceof Error ? error.message : 'Erro ao criar o pagamento.'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
