import { Suspense } from 'react'
import { connection } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { AdminSuporteContent } from './content'

export default function AdminSuportePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 p-8 text-center text-sm text-zinc-500">
          Carregando...
        </div>
      }
    >
      <AdminSuporteWrapper />
    </Suspense>
  )
}

async function AdminSuporteWrapper() {
  await connection()

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const [ticketsRes, mensagensRes, tenantsRes] = await Promise.all([
    admin.from('tickets').select('*').order('atualizado_em', { ascending: false }),
    admin.from('ticket_mensagens').select('*').order('criado_em', { ascending: true }),
    admin.from('tenants').select('id, nome_negocio'),
  ])

  const nomesTenant: Record<string, string> = {}
  for (const t of tenantsRes.data ?? []) nomesTenant[t.id] = t.nome_negocio

  return (
    <AdminSuporteContent
      tickets={ticketsRes.data ?? []}
      mensagens={mensagensRes.data ?? []}
      nomesTenant={nomesTenant}
    />
  )
}
