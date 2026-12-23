import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getHojeBR } from '@/lib/date'

type EventoAsaas = {
  id?: string
  event?: string
  checkout?: { id?: string; customer?: string; externalReference?: string | null }
  subscription?: {
    id?: string
    customer?: string
    externalReference?: string | null
    nextDueDate?: string
    status?: string
  }
  payment?: {
    id?: string
    subscription?: string
    customer?: string
    externalReference?: string | null
    dueDate?: string
    status?: string
    checkoutSession?: string | null
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function addDias(dateISO: string, dias: number): string {
  const d = new Date(`${dateISO}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

const EVENTOS_PAGOS = ['CHECKOUT_PAID', 'PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED']
const EVENTOS_ENCERRADOS = [
  'SUBSCRIPTION_DELETED',
  'SUBSCRIPTION_INACTIVATED',
  'PAYMENT_DELETED',
  'PAYMENT_REFUNDED',
]

/**
 * Webhook do Asaas. Autenticado pelo header `asaas-access-token`
 * (ASAAS_WEBHOOK_TOKEN). É a única fonte de verdade para liberar o acesso.
 */
export async function POST(request: Request) {
  try {
    const token = (request.headers.get('asaas-access-token') ?? '').trim()
    // Acesso dinâmico: evita o Next inlinar o valor antigo no bundle.
    // trim(): valores colados com quebra de linha (CLI/pipe) não quebram a comparação.
    const esperado = (process.env['ASAAS_WEBHOOK_TOKEN'] ?? '').trim()
    if (!esperado || token !== esperado) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const evento = await request.json().catch(() => null) as EventoAsaas | null
    if (!evento?.event) {
      return NextResponse.json({ error: 'Payload inválido' }, { status: 400 })
    }

    const admin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const checkoutId = evento.checkout?.id ?? evento.payment?.checkoutSession ?? null
    const assinaturaId = evento.subscription?.id ?? evento.payment?.subscription ?? null
    const clienteId =
      evento.checkout?.customer ?? evento.subscription?.customer ?? evento.payment?.customer ?? null
    const referencia =
      evento.checkout?.externalReference ??
      evento.subscription?.externalReference ??
      evento.payment?.externalReference ??
      null

    let tenantId: string | null = null

    if (referencia && UUID.test(referencia)) {
      const { data } = await admin.from('tenants').select('id').eq('id', referencia).maybeSingle()
      if (data) tenantId = data.id
    }
    if (!tenantId && checkoutId) {
      const { data } = await admin.from('subscriptions').select('tenant_id').eq('provedor_checkout_id', checkoutId).maybeSingle()
      if (data) tenantId = data.tenant_id
    }
    if (!tenantId && assinaturaId) {
      const { data } = await admin.from('subscriptions').select('tenant_id').eq('provedor_assinatura_id', assinaturaId).maybeSingle()
      if (data) tenantId = data.tenant_id
    }
    if (!tenantId && clienteId) {
      const { data } = await admin.from('subscriptions').select('tenant_id').eq('provedor_cliente_id', clienteId).maybeSingle()
      if (data) tenantId = data.tenant_id
    }

    if (!tenantId) {
      console.warn('Webhook Asaas sem tenant identificável:', evento.event, {
        checkoutId,
        assinaturaId,
        clienteId,
      })
      return NextResponse.json({ ok: true, ignorado: true })
    }

    const vinculos: Record<string, string> = { provedor: 'asaas' }
    if (checkoutId) vinculos.provedor_checkout_id = checkoutId
    if (assinaturaId) vinculos.provedor_assinatura_id = assinaturaId
    if (clienteId) vinculos.provedor_cliente_id = clienteId

    const hoje = getHojeBR()

    if (EVENTOS_PAGOS.includes(evento.event)) {
      const { data: atual } = await admin
        .from('subscriptions')
        .select('proxima_cobranca')
        .eq('tenant_id', tenantId)
        .maybeSingle()

      const existente = atual?.proxima_cobranca
        ? String(atual.proxima_cobranca).slice(0, 10)
        : null
      const candidata = addDias(hoje, 32)
      const proxima = existente && existente > candidata ? existente : candidata

      const { error: subErr } = await admin.from('subscriptions').upsert(
        {
          tenant_id: tenantId,
          plano: 'pro',
          status: 'authorized',
          proxima_cobranca: proxima,
          ultimo_pagamento: hoje,
          ...vinculos,
        },
        { onConflict: 'tenant_id' }
      )
      if (subErr) throw subErr

      const { error: tenantErr } = await admin
        .from('tenants')
        .update({ plano: 'pro', plano_vencimento: proxima })
        .eq('id', tenantId)
      if (tenantErr) throw tenantErr
    } else if (EVENTOS_ENCERRADOS.includes(evento.event)) {
      // O acesso pago continua até o vencimento já registrado.
      await admin
        .from('subscriptions')
        .update({ status: 'cancelled', ...vinculos })
        .eq('tenant_id', tenantId)
    } else {
      await admin.from('subscriptions').update(vinculos).eq('tenant_id', tenantId)
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro no webhook Asaas:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
