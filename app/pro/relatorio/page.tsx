import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { ProBloqueio } from '@/components/pro-bloqueio'
import { hojeBR, sanitizePeriodo } from '@/lib/periodo'
import { getLocalidade } from '@/lib/i18n-server'
import { RelatorioContent } from './content'

// SOX 22/12: título da aba por tela (vira "Relatório | Daily Profit"; o tradutor do app passa para inglês)
export const metadata = { title: 'Relatório' }

type SearchParams = Promise<{ inicio?: string; fim?: string }>

export default function RelatorioPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 p-8 text-center text-sm text-zinc-500">
          Carregando...
        </div>
      }
    >
      <RelatorioWrapper searchParams={searchParams} />
    </Suspense>
  )
}

async function RelatorioWrapper({ searchParams }: { searchParams: SearchParams }) {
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
          titulo="Relatório Mensal é exclusivo do Pro"
          descricao="Veja o resumo completo do seu mês, por categoria, e exporte em CSV."
        />
      </div>
    )
  }

  const params = (await searchParams) ?? {}
  const localidade = await getLocalidade()
  const { dataInicio, dataFim } = sanitizePeriodo(params.inicio, params.fim, hojeBR(localidade))

  return <RelatorioContent dataInicio={dataInicio} dataFim={dataFim} />
}
