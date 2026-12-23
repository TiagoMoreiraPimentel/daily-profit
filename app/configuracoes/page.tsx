import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { ProBloqueio } from '@/components/pro-bloqueio'
import { ConfiguracoesContent } from './content'

// SOX 22/12: título da aba por tela (vira "Configurações | Daily Profit"; o tradutor do app passa para inglês)
export const metadata = { title: 'Configurações' }

type SearchParams = Promise<{ aba?: string }>

export default function ConfiguracoesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 p-8 text-center text-sm text-zinc-500">
          Carregando...
        </div>
      }
    >
      <ConfiguracoesWrapper searchParams={searchParams} />
    </Suspense>
  )
}

async function ConfiguracoesWrapper({ searchParams }: { searchParams: SearchParams }) {
  await connection()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const accessStatus = await getStatusPlano()
  if (!accessStatus?.acesso_ativo) {
    return (
      <div className="min-h-screen bg-zinc-50 p-4 md:p-8">
        <ProBloqueio
          titulo="Seu período grátis de 7 dias terminou"
          descricao="Assine para continuar. Sem assinatura ativa, o acesso fica desativado automaticamente."
        />
      </div>
    )
  }

  const params = (await searchParams) ?? {}
  return (
    <ConfiguracoesContent
      key={params.aba ?? 'perfil'}
      abaInicial={params.aba}
    />
  )
}