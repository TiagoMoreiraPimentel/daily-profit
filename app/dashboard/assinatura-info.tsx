import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { CancelarAssinatura } from './cancelar-assinatura'
import { getLocalidade } from '@/lib/i18n-server'
import { formatDateOnlyLocalidade, type Localidade } from '@/lib/localidade'
import { AssinarButton } from './assinar-button'

function formatarData(dataISO: string | null, localidade: Localidade = 'BR') {
  if (!dataISO) return null
  const data = dataISO.slice(0, 10)
  return formatDateOnlyLocalidade(data, localidade)
}

export async function AssinaturaInfo() {
  const localidade = await getLocalidade()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('users')
    .select('tenant_id, tenants(plano, plano_vencimento)')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) return null

  const tenant = profile.tenants as
    | { plano?: string; plano_vencimento?: string | null }
    | null
  const plano = tenant?.plano ?? 'free'
  const vencimento = formatarData(tenant?.plano_vencimento ?? null, localidade)

  // Super não tem cobrança
  if (plano === 'super') {
    return (
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-6">
        <p className="text-sm font-medium text-purple-900">
          ⭐ Plano Super (acesso administrativo)
        </p>
        <p className="text-xs text-purple-700 mt-1">Sem cobrança recorrente.</p>
      </div>
    )
  }

  const status = await getStatusPlano()

  // =========================
  // 7 dias grátis - todas funcionalidades
  // =========================
  if (status?.trial_active) {
    const dias = status.trial_days_remaining
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-6">
        <p className="text-sm font-medium text-emerald-900">
          ⏳ Período grátis ativo
        </p>
        <p className="text-xs text-emerald-700 mt-1">
          <span>{`${dias} ${dias === 1 ? 'dia restante' : 'dias restantes'}`}</span>.{' '}
          <span>Todas as funcionalidades liberadas por 7 dias.</span>
        </p>
        <div className="mt-3 max-w-xs">
          <AssinarButton />
        </div>
      </div>
    )
  }

  // Pro: verificar assinatura
  const { data: assinatura } = await supabase
    .from('subscriptions')
    .select('status, ultimo_pagamento, proxima_cobranca')
    .eq('tenant_id', profile.tenant_id)
    .maybeSingle()

  const proxima = formatarData(assinatura?.proxima_cobranca ?? null, localidade)
  const ultimo = formatarData(assinatura?.ultimo_pagamento ?? null, localidade)

  // Pro com assinatura registrada no banco
  if (assinatura && assinatura.status === 'authorized') {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
        <p className="text-sm font-medium text-green-900">
          ⭐ Assinatura Pro ativa
        </p>
        {proxima && (
          <p className="text-xs text-green-700 mt-1">
            Renova em <strong>{proxima}</strong>
          </p>
        )}
        <CancelarAssinatura />
      </div>
    )
  }

  // Assinatura cancelada, mas o período já pago continua valendo
  if (assinatura?.status === 'cancelled' && (status?.subscribed || plano === 'pro')) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
        <p className="text-sm font-medium text-amber-900">
          ⏹️ Assinatura cancelada
        </p>
        {vencimento && (
          <p className="text-xs text-amber-800 mt-1">
            <span>Você mantém o acesso até</span> <strong>{vencimento}</strong>.
          </p>
        )}
        <p className="text-xs text-amber-800 mt-1">Não haverá novas cobranças.</p>
      </div>
    )
  }

  // Pro sem assinatura (liberado manualmente)
  if (status?.subscribed || plano === 'pro') {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
        <p className="text-sm font-medium text-green-900">
          ⭐ Plano Pro ativo
        </p>
        <p className="text-xs text-green-700 mt-1">
          Aproveite todos os recursos do Pro.
          {ultimo && ` Último pagamento: ${ultimo}.`}
        </p>
        {vencimento && (
          <p className="text-xs text-green-700 mt-1">
            Vence em <strong>{vencimento}</strong>. Renovação combinada pelo WhatsApp.
          </p>
        )}
      </div>
    )
  }

  return null
}
