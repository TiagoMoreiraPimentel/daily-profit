import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { ProBloqueio } from '@/components/pro-bloqueio'
import { getLocale, getLocalidade } from '@/lib/i18n-server'
import { formatDateOnlyLocalidade, formatMoneyLocalidade } from '@/lib/localidade'
import { aplicarFiltro, filtroParaQuery, lerFiltro } from '@/lib/filtro-lancamentos'
import { AcoesTransacao } from '../dashboard/acoes-transacao'

// SOX 22/12: título da aba por tela (vira "Lançamentos | Daily Profit"; o tradutor do app passa para inglês)
export const metadata = { title: 'Lançamentos' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const POR_PAGINA = 50

export default function LancamentosPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-zinc-500">Carregando...</div>}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

type Linha = {
  id: string
  data: string
  tipo: 'entrada' | 'saida'
  valor: number
  descricao: string | null
  natureza: 'negocio' | 'pessoal'
  categoria: string | null
  carteira_id: string | null
}

async function Conteudo({ searchParams }: { searchParams: SearchParams }) {
  await connection()
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const status = await getStatusPlano()
  if (!status?.acesso_ativo) {
    return (
      <div className="p-4 md:p-8">
        <ProBloqueio titulo="Lançamentos" descricao="Assine para continuar e ver todos os seus lançamentos." />
      </div>
    )
  }

  const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
  if (!profile?.tenant_id) return <p className="p-8 text-red-600">Erro: perfil sem tenant associado.</p>
  const tenantId = profile.tenant_id as string

  const params = await searchParams
  const filtro = lerFiltro(params)
  const pagina = Math.max(1, Number(params.pagina) || 1)
  const [localidade, appLocale] = await Promise.all([getLocalidade(), getLocale()])
  const moeda = (v: number) => formatMoneyLocalidade(v, localidade, appLocale)

  let consulta = supabase
    .from('transactions')
    .select('id, data, tipo, valor, descricao, natureza, categoria, carteira_id', { count: 'exact' })
    .eq('tenant_id', tenantId)
  consulta = aplicarFiltro(consulta, filtro)
  const desde = (pagina - 1) * POR_PAGINA
  const [{ data, count }, carteirasRes, categoriasRes] = await Promise.all([
    consulta.order('data', { ascending: false }).order('criado_em', { ascending: false }).range(desde, desde + POR_PAGINA - 1),
    supabase.from('carteiras').select('id, nome').eq('tenant_id', tenantId),
    supabase.from('categorias').select('nome').eq('tenant_id', tenantId),
  ])
  const linhas = (data ?? []) as Linha[]
  const total = count ?? linhas.length
  const carteiras = (carteirasRes.data ?? []) as Array<{ id: string; nome: string }>
  const nomeCarteira = Object.fromEntries(carteiras.map((c) => [c.id, c.nome]))
  const categorias = [...new Set(((categoriasRes.data ?? []) as Array<{ nome: string }>).map((c) => c.nome))].sort()

  // Totais do recorte (até 5 mil linhas, suficiente para o uso normal).
  let totalConsulta = supabase.from('transactions').select('tipo, valor').eq('tenant_id', tenantId)
  totalConsulta = aplicarFiltro(totalConsulta, filtro)
  const { data: todas } = await totalConsulta.range(0, 4999)
  const entradas = (todas ?? []).filter((t: any) => t.tipo === 'entrada').reduce((s: number, t: any) => s + Number(t.valor), 0)
  const saidas = (todas ?? []).filter((t: any) => t.tipo === 'saida').reduce((s: number, t: any) => s + Number(t.valor), 0)

  const query = filtroParaQuery(filtro)
  const temFiltro = query.length > 0
  const campo = 'w-full h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900'

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Lançamentos</h1>
          <p className="text-sm text-zinc-500">Todos os lançamentos, com busca e filtros.</p>
        </div>
        <a
          href={`/api/transactions/exportar${query ? `?${query}` : ''}`}
          className="shrink-0 text-xs font-medium px-3 py-2 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
        >
          Exportar CSV
        </a>
      </div>

      <form method="get" data-tour="lancamentos-filtros" className="bg-white border border-zinc-200 rounded-xl p-4 mb-5 grid grid-cols-2 md:grid-cols-4 gap-3">
        <input name="q" defaultValue={filtro.q} placeholder="Buscar descrição ou categoria" className={`${campo} col-span-2`} />
        <input type="date" name="de" defaultValue={filtro.de} aria-label="De" className={campo} />
        <input type="date" name="ate" defaultValue={filtro.ate} aria-label="Até" className={campo} />
        <select name="tipo" defaultValue={filtro.tipo} aria-label="Entrada ou saída" className={campo}>
          <option value="">Entradas e saídas</option>
          <option value="entrada">Só entradas</option>
          <option value="saida">Só saídas</option>
        </select>
        <select name="natureza" defaultValue={filtro.natureza} aria-label="Negócio ou pessoal" className={campo}>
          <option value="">Negócio e pessoal</option>
          <option value="negocio">💼 Negócio</option>
          <option value="pessoal">🏠 Pessoal</option>
        </select>
        <select name="categoria" defaultValue={filtro.categoria} aria-label="Categoria" className={campo}>
          <option value="">Todas as categorias</option>
          {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select name="carteira" defaultValue={filtro.carteira} aria-label="Carteira" className={campo}>
          <option value="">Todas as carteiras</option>
          {carteiras.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <div className="col-span-2 md:col-span-4 flex gap-2 justify-end">
          {temFiltro && (
            <Link href="/lancamentos" className="text-sm px-4 py-2 rounded-lg border border-zinc-200 text-zinc-700">Limpar</Link>
          )}
          <button type="submit" className="text-sm font-semibold px-4 py-2 rounded-lg bg-zinc-900 text-white">Filtrar</button>
        </div>
      </form>

      <div className="grid grid-cols-3 gap-2 mb-5 text-center">
        <div className="bg-white border border-zinc-200 rounded-xl p-3">
          <p className="text-xs text-zinc-500">Entradas</p>
          <p className="text-sm font-bold text-emerald-600">{moeda(entradas)}</p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-3">
          <p className="text-xs text-zinc-500">Saídas</p>
          <p className="text-sm font-bold text-red-600">{moeda(saidas)}</p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-3">
          <p className="text-xs text-zinc-500">Saldo</p>
          <p className={`text-sm font-bold ${entradas - saidas >= 0 ? 'text-zinc-900' : 'text-red-600'}`}>{moeda(entradas - saidas)}</p>
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl px-4">
        {linhas.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">Nenhum lançamento encontrado.</p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {linhas.map((t) => (
              <li key={t.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-900 truncate">
                    {t.descricao || (t.tipo === 'entrada' ? 'Entrada' : 'Saída')}
                  </p>
                  <p className="text-xs text-zinc-500 truncate mt-0.5">
                    <span>{formatDateOnlyLocalidade(t.data, localidade)}</span>
                    <span>{t.natureza === 'pessoal' ? ' · 🏠 ' : ' · 💼 '}</span>
                    {t.categoria && <span>{t.categoria}</span>}
                    {t.carteira_id && nomeCarteira[t.carteira_id] && <span>{` · ${nomeCarteira[t.carteira_id]}`}</span>}
                  </p>
                </div>
                <span className={`text-sm font-semibold whitespace-nowrap ${t.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}`}>
                  {t.tipo === 'entrada' ? '+' : '−'} {moeda(Number(t.valor))}
                </span>
                <AcoesTransacao tenantId={tenantId} transacao={{ ...t, valor: Number(t.valor) }} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {total > POR_PAGINA && (
        <div className="flex items-center justify-between mt-4 text-sm">
          {pagina > 1 ? (
            <Link href={`/lancamentos?${filtroParaQuery(filtro)}&pagina=${pagina - 1}`} className="px-3 py-2 rounded-lg border border-zinc-200 bg-white">← Anterior</Link>
          ) : <span />}
          <span className="text-zinc-500"><span>Página</span> {pagina} <span>de</span> {Math.ceil(total / POR_PAGINA)}</span>
          {pagina * POR_PAGINA < total ? (
            <Link href={`/lancamentos?${filtroParaQuery(filtro)}&pagina=${pagina + 1}`} className="px-3 py-2 rounded-lg border border-zinc-200 bg-white">Próxima →</Link>
          ) : <span />}
        </div>
      )}
    </div>
  )
}
