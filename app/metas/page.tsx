import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { ProBloqueio } from '@/components/pro-bloqueio'
import { getHojeUsuario, getLocalidade } from '@/lib/i18n-server'
import {
  calcularProgresso,
  periodoDaMeta,
  type AporteMeta,
  type Meta,
  type TransacaoMeta,
} from '@/lib/metas'
import { MetasContent } from './content'

// SOX 22/12: título da aba por tela (vira "Metas | Daily Profit"; o tradutor do app passa para inglês)
export const metadata = { title: 'Metas' }

const PAGINA = 1000

async function buscarTransacoes(
  supabase: SupabaseClient,
  tenantId: string,
  inicio: string,
  fim: string
): Promise<TransacaoMeta[]> {
  const todas: TransacaoMeta[] = []

  for (let from = 0; ; from += PAGINA) {
    const { data, error } = await supabase
      .from('transactions')
      .select('data, tipo, valor, natureza, categoria')
      .eq('tenant_id', tenantId)
      .gte('data', inicio)
      .lte('data', fim)
      .order('data', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGINA - 1)

    if (error) throw error
    if (!data?.length) break

    for (const t of data) {
      todas.push({
        data: String(t.data).slice(0, 10),
        tipo: String(t.tipo),
        valor: Number(t.valor) || 0,
        natureza: String(t.natureza),
        categoria: t.categoria ? String(t.categoria) : null,
      })
    }
    if (data.length < PAGINA) break
  }

  return todas
}

export default function MetasPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 p-8 text-center text-sm text-zinc-500">
          Carregando...
        </div>
      }
    >
      <MetasWrapper />
    </Suspense>
  )
}

async function MetasWrapper() {
  await connection()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const access = await getStatusPlano()
  if (!access?.acesso_ativo) {
    return (
      <div className="min-h-screen bg-zinc-50 p-4 md:p-8">
        <ProBloqueio
          titulo="Seu período grátis de 7 dias terminou"
          descricao="Assine para continuar e acompanhar suas metas."
        />
      </div>
    )
  }

  const { data: profile } = await supabase
    .from('users')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) {
    return <p className="text-red-600">Erro: perfil sem tenant associado.</p>
  }

  const localidade = await getLocalidade()
  const hoje = await getHojeUsuario()

  const [metasRes, aportesRes, categoriasRes] = await Promise.all([
    supabase
      .from('metas')
      .select('*')
      .eq('tenant_id', profile.tenant_id)
      .order('criado_em', { ascending: false }),
    supabase
      .from('meta_aportes')
      .select('*')
      .eq('tenant_id', profile.tenant_id)
      .order('data', { ascending: false }),
    supabase
      .from('categorias')
      .select('nome, natureza')
      .eq('tenant_id', profile.tenant_id)
      .order('nome'),
  ])

  const metas = (metasRes.data ?? []) as Meta[]
  const aportes = (aportesRes.data ?? []) as AporteMeta[]

  let transacoes: TransacaoMeta[] = []
  if (metas.length > 0) {
    const periodos = metas.map((m) => periodoDaMeta(m, hoje))
    const inicio = periodos.reduce((min, p) => (p.inicio < min ? p.inicio : min), periodos[0].inicio)
    const fim = periodos.reduce((max, p) => {
      const f = p.fim ?? hoje
      return f > max ? f : max
    }, hoje)
    transacoes = await buscarTransacoes(supabase, profile.tenant_id, inicio, fim)
  }

  const metasComputadas = metas.map((meta) => ({
    meta,
    progresso: calcularProgresso(meta, transacoes, aportes, hoje),
    aportes: aportes.filter((a) => a.meta_id === meta.id),
  }))

  return (
    <MetasContent
      hoje={hoje}
      metas={metasComputadas}
      categorias={(categoriasRes.data ?? []).map((c) => ({
        nome: c.nome as string,
        natureza: c.natureza as string,
      }))}
    />
  )
}
