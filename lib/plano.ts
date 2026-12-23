import { createClient } from '@/lib/supabase-server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getHojeFuso, resolverFuso } from '@/lib/date'
import { normalizeLocalidade } from '@/lib/localidade'

export const TRIAL_DAYS = 7
const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000

export type PlanoAtivo = 'free' | 'pro' | 'super' | 'expired'
export type PlanoBruto = 'free' | 'pro' | 'super' | string

export type StatusPlano = {
  /** `pro` inclui trial; `expired` = período grátis terminou e sem assinatura */
  plano: PlanoAtivo
  plano_bruto?: PlanoBruto
  acesso_ativo: boolean
  /** mantido para compatibilidade; agora significa `acesso_ativo`, não limite */
  podeInserir: boolean
  trial_active: boolean
  trial_ends_at: string | null
  trial_days_remaining: number
  subscribed: boolean
  /** campos antigos preservados; sem limite após mudança de modelo */
  transacoesMes: number
  limite: number | null
  percentual: number
}

function parseTimestamp(value: unknown): number | null {
  if (typeof value !== 'string' && !(value instanceof Date)) return null
  const raw = value instanceof Date ? value.toISOString() : value.trim()
  if (!raw) return null

  // `YYYY-MM-DD` salvo como data pura; assume início do dia local/BR aproximado
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00` : raw
  const time = new Date(normalized).getTime()
  return Number.isFinite(time) ? time : null
}

function isoDateTime(time: number | null): string | null {
  return time === null ? null : new Date(time).toISOString()
}

async function disableExpiredTenant(tenantId: string) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!serviceKey || !supabaseUrl) return

  try {
    const admin = createAdminClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    await admin
      .from('tenants')
      .update({ plano: 'free', plano_vencimento: null })
      .eq('id', tenantId)
  } catch (error) {
    console.error('Erro ao desativar tenant expirado:', error)
  }
}

export async function getStatusPlano(): Promise<StatusPlano | null> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('users')
    .select('tenant_id, tenants(plano, criado_em, plano_vencimento)')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) return null

  const tenant = (profile.tenants as {
    plano?: string | null
    criado_em?: string | null
    plano_vencimento?: string | null
    trial_ends_at?: string | null
  } | null) ?? null

  const planoBruto: PlanoBruto = tenant?.plano ?? 'free'
  const tenantId = profile.tenant_id
  const hoje = getHojeFuso(
    resolverFuso(normalizeLocalidade(user.user_metadata?.localidade), user.user_metadata?.fuso)
  )

  // =========================
  // 7 dias de teste grátis
  // =========================
  const authCreatedAt = (user as { created_at?: string }).created_at ?? null
  const createdAtMs =
    parseTimestamp(tenant?.criado_em) ??
    parseTimestamp(authCreatedAt) ??
    Date.now()
  const trialEndsAtMs =
    parseTimestamp(tenant?.trial_ends_at) ?? createdAtMs + TRIAL_MS
  const trialActive = trialEndsAtMs > Date.now()
  const trialDaysRemaining = trialActive
    ? Math.max(0, Math.ceil((trialEndsAtMs - Date.now()) / (24 * 60 * 60 * 1000)))
    : 0

  // =========================
  // Assinatura ativa
  // =========================
  let subscriptionAuthorized = false
  try {
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('status, proxima_cobranca')
      .eq('tenant_id', tenantId)
      .maybeSingle()
    const proxima = subscription?.proxima_cobranca
      ? String(subscription.proxima_cobranca).slice(0, 10)
      : null
    subscriptionAuthorized =
      subscription?.status === 'authorized' && (!proxima || proxima >= hoje)
  } catch {
    subscriptionAuthorized = false
  }

  const planoVencimento = tenant?.plano_vencimento ?? null
  const planoVencimentoValido = !!planoVencimento && planoVencimento >= hoje
  const proVigente =
    subscriptionAuthorized || (planoBruto === 'pro' && planoVencimentoValido)

  const ehSuper = planoBruto === 'super'
  const subscribed = ehSuper || proVigente
  const accessActive = trialActive || subscribed

  let plano: PlanoAtivo
  if (ehSuper) plano = 'super'
  else if (proVigente) plano = 'pro'
  else if (trialActive) plano = 'pro'
  else if (accessActive) plano = 'pro'
  else plano = 'expired'

  // =========================
  // Desativa automaticamente
  // =========================
  if (!accessActive && planoBruto !== 'super') {
    // Fire-and-forget para não travar render; permissão checada em memória nesta request.
    void disableExpiredTenant(tenantId)
  }

  return {
    plano,
    plano_bruto: planoBruto,
    acesso_ativo: accessActive,
    podeInserir: accessActive,
    trial_active: trialActive && !subscribed,
    trial_ends_at: isoDateTime(trialEndsAtMs),
    trial_days_remaining: trialDaysRemaining,
    subscribed,
    transacoesMes: 0,
    limite: null,
    percentual: 0,
  }
}

export async function hasActiveAccess(): Promise<boolean> {
  const status = await getStatusPlano()
  return !!status?.acesso_ativo
}
