import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getAdminInfo } from '@/lib/admin'
import { AdminContent } from './content'

// SOX 22/12: título da aba por tela (vira "Admin | Daily Profit"; o tradutor do app passa para inglês)
export const metadata = { title: 'Admin' }

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminWrapper />
    </Suspense>
  )
}

async function AdminWrapper() {
  await connection()

  const admin = await getAdminInfo()
  if (!admin) redirect('/dashboard')

  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  // Expira planos vencidos
  try {
    await supabaseAdmin.rpc('expirar_planos_vencidos')
  } catch (e) {
    console.warn('Não foi possível expirar planos:', e)
  }

  const { data: tenants } = await supabaseAdmin
    .from('tenants')
    .select('id, nome_negocio, tipo, plano, criado_em, plano_vencimento')
    .order('criado_em', { ascending: false })

  const { data: users } = await supabaseAdmin
    .from('users')
    .select('tenant_id, nome, email')

  // Localidade fica em auth.users.user_metadata, não na tabela pública users.
  const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 })
  const localidadePorEmail: Record<string, 'BR' | 'EUA'> = {}
  // SOX 22/12: último acesso = o mais recente entre o login e a abertura do app (gravada uma vez por dia).
  const ultimoAcessoPorEmail: Record<string, string | null> = {}
  authUsers?.users?.forEach((u) => {
    if (!u.email) return
    const local = u.user_metadata?.localidade
    localidadePorEmail[u.email.toLowerCase()] = local === 'EUA' ? 'EUA' : 'BR'
    const datas = [u.user_metadata?.ultimo_acesso, u.last_sign_in_at].filter(
      (d): d is string => typeof d === 'string' && !Number.isNaN(Date.parse(d))
    )
    ultimoAcessoPorEmail[u.email.toLowerCase()] = datas.length
      ? datas.reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b))
      : null
  })

  const { data: assinaturas } = await supabaseAdmin
    .from('subscriptions')
    .select('tenant_id, status, proxima_cobranca, ultimo_pagamento')

  // SOX 22/12: contagem por tenant direto no banco. Antes lia todos os lançamentos de uma vez e o
  // Supabase devolve no máximo 1.000 linhas, então a coluna "Trans." ficava errada com o uso real.
  const contagemPorTenant: Record<string, number> = {}
  const ultimoLancamentoPorTenant: Record<string, string | null> = {}
  await Promise.all(
    (tenants ?? []).map(async (t) => {
      const { data, count } = await supabaseAdmin
        .from('transactions')
        .select('criado_em', { count: 'exact' })
        .eq('tenant_id', t.id)
        .order('criado_em', { ascending: false })
        .limit(1)
      contagemPorTenant[t.id] = count ?? 0
      ultimoLancamentoPorTenant[t.id] = data?.[0]?.criado_em ?? null
    })
  )

  const usuariosPorTenant: Record<string, { nome: string; email: string }> = {}
  users?.forEach((u) => {
    usuariosPorTenant[u.tenant_id] = { nome: u.nome ?? '', email: u.email ?? '' }
  })

  const assinaturasPorTenant: Record<
    string,
    { status: string; proxima_cobranca: string | null; ultimo_pagamento: string | null }
  > = {}
  assinaturas?.forEach((a) => {
    assinaturasPorTenant[a.tenant_id] = {
      status: a.status ?? 'pending',
      proxima_cobranca: a.proxima_cobranca ?? null,
      ultimo_pagamento: a.ultimo_pagamento ?? null,
    }
  })

  const { data: ticketsNotif } = await supabaseAdmin
    .from('tickets')
    .select('id, atualizado_em, visto_super_em')
  const ticketsNovos = (ticketsNotif ?? []).filter(
    (t) => !t.visto_super_em || new Date(t.atualizado_em) > new Date(t.visto_super_em)
  ).length

  const lista = (tenants ?? []).map((t) => ({
    id: t.id,
    nome_negocio: t.nome_negocio,
    tipo: t.tipo,
    plano: t.plano,
    criado_em: t.criado_em,
    plano_vencimento: t.plano_vencimento ?? null,
    dono: usuariosPorTenant[t.id] ?? { nome: '—', email: '—' },
    localidade:
      localidadePorEmail[(usuariosPorTenant[t.id]?.email ?? '').toLowerCase()] ?? 'BR',
    totalTransacoes: contagemPorTenant[t.id] ?? 0,
    ultimoLancamento: ultimoLancamentoPorTenant[t.id] ?? null,
    ultimoAcesso:
      ultimoAcessoPorEmail[(usuariosPorTenant[t.id]?.email ?? '').toLowerCase()] ?? null,
    assinatura: assinaturasPorTenant[t.id] ?? null,
  }))

  return <AdminContent admin={admin} tenants={lista} ticketsNovos={ticketsNovos} />
}

function AdminSkeleton() {
  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto animate-pulse">
      <div className="h-8 bg-zinc-200 rounded-lg w-64 mb-4" />
      <div className="h-96 bg-zinc-200 rounded-xl" />
    </div>
  )
}