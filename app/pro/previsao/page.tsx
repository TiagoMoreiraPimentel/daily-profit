import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { ProBloqueio } from '@/components/pro-bloqueio'
import { PrevisaoContent } from './content'

// SOX 22/12: título da aba por tela (vira "Previsão | Daily Profit"; o tradutor do app passa para inglês)
export const metadata = { title: 'Previsão' }

type SearchParams = Promise<{ mes?: string }>

export default function PrevisaoPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 p-8 text-center text-sm text-zinc-500">
          Carregando...
        </div>
      }
    >
      <PrevisaoWrapper searchParams={searchParams} />
    </Suspense>
  )
}

async function PrevisaoWrapper({ searchParams }: { searchParams: SearchParams }) {
  await connection()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const status = await getStatusPlano()

  // Pro OU Super podem acessar
  if (status?.plano !== 'pro' && status?.plano !== 'super') {
    return (
      <div className="min-h-screen bg-zinc-50 p-4 md:p-8">
        <ProBloqueio
          titulo="Previsão de Caixa é exclusiva do Pro"
          descricao="Saiba quanto você deve ter no fim do mês com base nas suas contas recorrentes."
        />
      </div>
    )
  }

  return <PrevisaoContent mesSolicitado={((await searchParams) ?? {}).mes} />
}