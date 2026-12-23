import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-server'
import { SidebarNav } from '@/components/sidebar-nav'
import { getStatusPlano } from '@/lib/plano'
import { SuporteContent } from './content'

export default function SuportePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 p-8 text-center text-sm text-zinc-500">
          Carregando...
        </div>
      }
    >
      <SuporteWrapper />
    </Suspense>
  )
}

async function SuporteWrapper() {
  await connection()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('tenant_id, tenants(plano)')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) {
    return <p className="text-red-600 p-8">Erro: perfil sem tenant.</p>
  }

  const plano = (profile.tenants as { plano?: string } | null)?.plano ?? 'free'
  const accessStatus = await getStatusPlano()

  if (plano === 'super') {
    return (
      <div className="min-h-screen bg-zinc-50 flex">
        <SidebarNav ehSuper ehFree={!accessStatus?.acesso_ativo} />
        <main className="flex-1 min-w-0 p-4 md:p-8 pb-24 md:pb-8">
          <div className="max-w-xl mx-auto bg-white rounded-xl border border-zinc-200/80 shadow-sm p-8 text-center">
            <p className="text-3xl mb-2" aria-hidden="true">🛠️</p>
            <h1 className="text-lg font-semibold text-zinc-900">Você é super</h1>
            <p className="text-sm text-zinc-500 mt-1">
              Os tickets dos clientes são atendidos no painel admin.
            </p>
            <Link
              href="/admin/suporte"
              className="inline-flex mt-5 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              Ir para o suporte do admin
            </Link>
          </div>
        </main>
      </div>
    )
  }

  const [ticketsRes, mensagensRes] = await Promise.all([
    supabase
      .from('tickets')
      .select('*')
      .eq('tenant_id', profile.tenant_id)
      .order('atualizado_em', { ascending: false }),
    supabase
      .from('ticket_mensagens')
      .select('*')
      .eq('tenant_id', profile.tenant_id)
      .order('criado_em', { ascending: true }),
  ])

  return (
    <div className="min-h-screen bg-zinc-50 flex">
      <SidebarNav ehSuper={plano === 'super'} ehFree={!accessStatus?.acesso_ativo} />
      <main className="flex-1 min-w-0 pb-24 md:pb-0">
        <SuporteContent
          tickets={ticketsRes.data ?? []}
          mensagens={mensagensRes.data ?? []}
        />
      </main>
    </div>
  )
}
