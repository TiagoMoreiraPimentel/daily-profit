import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase-server'
import { ExportarCSV } from './exportar-csv'
import { GraficoEvolucao } from './grafico'
import { GraficoEntradasSaidas } from './grafico-entradas-saidas'
import { SaldosCarteiras } from './saldos-carteiras'
import { PeriodFilter } from './period-filter'
import { AppFooter } from '@/components/app-footer'
import { hojeBR, labelPeriodo, listarMeses } from '@/lib/periodo'
import { formatMoneyLocalidade } from '@/lib/localidade'
import { getLocale, getLocalidade } from '@/lib/i18n-server'
import type { CategoriaResumo, PontoGrafico, RelatorioDados, TotaisNatureza } from './tipos'

const PAGINA = 1000

type TransacaoRelatorio = {
  tipo: string
  valor: number
  natureza: string
  categoria: string | null
  data: string
}

function addDiasISO(dateISO: string, dias: number): string {
  const d = new Date(`${dateISO}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

function diasEntre(inicio: string, fim: string): number {
  const a = Date.parse(`${inicio}T00:00:00Z`)
  const b = Date.parse(`${fim}T00:00:00Z`)
  return Math.round((b - a) / 86400000)
}

async function buscarTransacoes(
  supabase: SupabaseClient,
  tenantId: string,
  inicio: string,
  fim: string
): Promise<TransacaoRelatorio[]> {
  const todas: TransacaoRelatorio[] = []

  for (let from = 0; ; from += PAGINA) {
    const { data, error } = await supabase
      .from('transactions')
      .select('tipo, valor, natureza, categoria, data')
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
        tipo: String(t.tipo),
        valor: Number(t.valor) || 0,
        natureza: String(t.natureza),
        categoria: t.categoria ? String(t.categoria) : null,
        data: String(t.data).slice(0, 10),
      })
    }
    if (data.length < PAGINA) break
  }

  return todas
}

function totais(lista: TransacaoRelatorio[]): TotaisNatureza {
  let entradas = 0
  let saidas = 0
  for (const t of lista) {
    if (t.tipo === 'entrada') entradas += t.valor
    else saidas += t.valor
  }
  const transacoes = lista.length
  return {
    entradas,
    saidas,
    resultado: entradas - saidas,
    transacoes,
    ticketMedio: transacoes > 0 ? (entradas + saidas) / transacoes : 0,
  }
}

function categorias(lista: TransacaoRelatorio[]): CategoriaResumo[] {
  const mapa = new Map<string, { entrada: number; saida: number }>()
  for (const t of lista) {
    const nome = t.categoria || 'Sem categoria'
    const atual = mapa.get(nome) ?? { entrada: 0, saida: 0 }
    if (t.tipo === 'entrada') atual.entrada += t.valor
    else atual.saida += t.valor
    mapa.set(nome, atual)
  }
  return [...mapa.entries()]
    .map(([nome, v]) => ({ nome, entrada: v.entrada, saida: v.saida, saldo: v.entrada - v.saida }))
    .sort((a, b) => Math.abs(b.saldo) - Math.abs(a.saldo))
}

async function buscarRelatorio(
  dataInicio: string,
  dataFim: string
): Promise<RelatorioDados | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('users')
    .select('tenant_id, tenants(nome_negocio)')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) return null

  const nomeNegocio =
    (profile.tenants as { nome_negocio?: string } | null)?.nome_negocio ?? 'Meu Negócio'

  // Mesmo tamanho de período, imediatamente antes do selecionado
  const duracao = diasEntre(dataInicio, dataFim) + 1
  const fimAnterior = addDiasISO(dataInicio, -1)
  const inicioAnterior = addDiasISO(fimAnterior, -(duracao - 1))

  const [transacoes, anteriores] = await Promise.all([
    buscarTransacoes(supabase, profile.tenant_id, dataInicio, dataFim),
    buscarTransacoes(supabase, profile.tenant_id, inicioAnterior, fimAnterior),
  ])

  const negocioLista = transacoes.filter((t) => t.natureza === 'negocio')
  const pessoalLista = transacoes.filter((t) => t.natureza === 'pessoal')

  const negocioBase = totais(negocioLista)
  const pessoal = totais(pessoalLista)
  const negocio = {
    ...negocioBase,
    margem: negocioBase.entradas > 0 ? (negocioBase.resultado / negocioBase.entradas) * 100 : 0,
  }

  const sobrouDeVerdade = negocio.resultado + pessoal.resultado
  const resultadoAnterior = anteriores.reduce(
    (acc, t) => acc + (t.tipo === 'entrada' ? t.valor : -t.valor),
    0
  )
  const variacao =
    resultadoAnterior !== 0
      ? ((sobrouDeVerdade - resultadoAnterior) / Math.abs(resultadoAnterior)) * 100
      : null

  const pontos = new Map<string, PontoGrafico>()
  for (const mes of listarMeses(dataInicio, dataFim)) {
    pontos.set(mes, {
      mes,
      negocio: { entradas: 0, saidas: 0 },
      pessoal: { entradas: 0, saidas: 0 },
    })
  }
  for (const t of transacoes) {
    const ponto = pontos.get(t.data.slice(0, 7))
    if (!ponto) continue
    const alvo = t.natureza === 'pessoal' ? ponto.pessoal : ponto.negocio
    if (t.tipo === 'entrada') alvo.entradas += t.valor
    else alvo.saidas += t.valor
  }

  return {
    nomeNegocio,
    negocio,
    pessoal,
    sobrouDeVerdade,
    porCategoria: {
      negocio: categorias(negocioLista),
      pessoal: categorias(pessoalLista),
    },
    grafico: [...pontos.values()].sort((a, b) => a.mes.localeCompare(b.mes)),
    resultadoAnterior,
    variacao,
  }
}

function CardNatureza({
  icone,
  titulo,
  t,
  rotulos,
  margem,
  formatarMoeda,
}: {
  icone: string
  titulo: string
  t: TotaisNatureza
  rotulos: [string, string, string]
  margem?: string
  formatarMoeda: (valor: number) => string
}) {
  const valores = [t.entradas, t.saidas, t.resultado]
  const cores = [
    'text-emerald-600',
    'text-red-600',
    t.resultado >= 0 ? 'text-emerald-600' : 'text-red-600',
  ]

  return (
    <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-5">
      <p className="text-sm font-semibold text-zinc-900 mb-3">
        {icone} {titulo}
      </p>
      <div className="grid grid-cols-3 gap-3">
        {rotulos.map((rotulo, i) => (
          <div key={i}>
            <p className="text-xs text-zinc-500">{rotulo}</p>
            <p className={`text-xl font-bold mt-1 tracking-tight ${cores[i]}`}>
              {formatarMoeda(valores[i])}
            </p>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-zinc-500 mt-3 flex flex-wrap gap-x-3 gap-y-1">
        <span>
          Transações: <b className="text-zinc-700">{t.transacoes}</b>
        </span>
        <span>
          Ticket médio: <b className="text-zinc-700">{formatarMoeda(t.ticketMedio)}</b>
        </span>
        {margem !== undefined && (
          <span>
            Margem: <b className="text-zinc-700">{margem}</b>
          </span>
        )}
      </p>
    </div>
  )
}

function SecaoCategorias({
  icone,
  titulo,
  categorias,
  vazio,
  formatarMoeda,
}: {
  icone: string
  titulo: string
  categorias: CategoriaResumo[]
  vazio: string
  formatarMoeda: (valor: number) => string
}) {
  const maior = categorias.length > 0 ? Math.max(...categorias.map((c) => Math.abs(c.saldo)), 1) : 1

  return (
    <div>
      <p className="text-sm font-semibold text-zinc-900">
        {icone} {titulo}
      </p>
      {categorias.length === 0 ? (
        <p className="text-sm text-zinc-500 text-center py-6">{vazio}</p>
      ) : (
        <div className="space-y-4 mt-4">
          {categorias.map((cat) => {
            const percentual = (Math.abs(cat.saldo) / maior) * 100
            const positivo = cat.saldo >= 0
            return (
              <div key={cat.nome}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-zinc-900 truncate pr-3">{cat.nome}</span>
                  <span className={`font-semibold whitespace-nowrap ${positivo ? 'text-emerald-600' : 'text-red-600'}`}>
                    {positivo ? '+' : '−'} {formatarMoeda(Math.abs(cat.saldo))}
                  </span>
                </div>
                <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${positivo ? 'bg-emerald-500' : 'bg-red-500'}`}
                    style={{ width: `${percentual}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export async function RelatorioContent({
  dataInicio,
  dataFim,
}: {
  dataInicio: string // YYYY-MM-DD
  dataFim: string // YYYY-MM-DD
}) {
  const [dados, localidade, appLocale] = await Promise.all([
    buscarRelatorio(dataInicio, dataFim),
    getLocalidade(),
    getLocale(),
  ])
  const formatarMoeda = (valor: number) => formatMoneyLocalidade(valor, localidade, appLocale)
  const formatarPercentual = (valor: number) =>
    `${new Intl.NumberFormat(appLocale === 'en' ? 'en-US' : 'pt-BR', {
      maximumFractionDigits: 1,
    }).format(valor)}%`

  if (!dados) {
    return <p className="text-red-600">Erro ao carregar relatório.</p>
  }

  const periodoLabel = labelPeriodo(dataInicio, dataFim, localidade)
  const hoje = hojeBR(localidade)

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
      <div className="flex justify-between items-start mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 mb-2">Relatório por período</h1>
          <p className="text-zinc-500 text-sm">{periodoLabel}</p>
        </div>
        <ExportarCSV dados={dados} mes={periodoLabel} nomeNegocio={dados.nomeNegocio} />
      </div>

      {/* Filtro de período (não afeta saldos atuais por carteira) */}
      <PeriodFilter inicio={dataInicio} fim={dataFim} hoje={hoje} />

      {/* Saldos por carteira (valor atual, sem filtro de período) */}
      <SaldosCarteiras />

      {/* Resumo por natureza */}
      <div data-tour="relatorio-resumo" className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <CardNatureza
          icone="💼"
          titulo="Negócio"
          t={dados.negocio}
          rotulos={['Entradas', 'Saídas', 'Lucro']}
          margem={formatarPercentual(dados.negocio.margem)}
          formatarMoeda={formatarMoeda}
        />
        <CardNatureza
          icone="🏠"
          titulo="Pessoal"
          t={dados.pessoal}
          rotulos={['Recebeu', 'Gastou', 'Líquido']}
          formatarMoeda={formatarMoeda}
        />
      </div>

      {/* Sobrou de verdade + comparação */}
      <div className="bg-zinc-900 rounded-xl p-6 mb-8 text-white shadow-sm">
        <p className="text-xs uppercase tracking-wide text-zinc-400">Sobrou de verdade</p>
        <p
          className={`text-3xl font-bold mt-1 tracking-tight ${
            dados.sobrouDeVerdade >= 0 ? 'text-white' : 'text-red-400'
          }`}
        >
          {formatarMoeda(dados.sobrouDeVerdade)}
        </p>
        <p className="text-xs text-zinc-400 mt-2">
          <span>Período anterior: </span>
          <b className="text-zinc-200">{formatarMoeda(dados.resultadoAnterior)}</b>
          {dados.variacao !== null && (
            <span className={dados.variacao >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              {' · '}
              {dados.variacao >= 0 ? '▲' : '▼'} {formatarPercentual(Math.abs(dados.variacao))}
            </span>
          )}
        </p>
      </div>

      {/* Gráficos de entradas vs. saídas por natureza */}
      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 mb-8">
        <p className="text-xs text-zinc-500 uppercase tracking-wide mb-6">
          🥧 Entradas e saídas do período
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <p className="text-sm font-medium text-zinc-900 mb-4">💼 Negócio</p>
            <GraficoEntradasSaidas entradas={dados.negocio.entradas} saidas={dados.negocio.saidas} />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-900 mb-4">🏠 Pessoal</p>
            <GraficoEntradasSaidas entradas={dados.pessoal.entradas} saidas={dados.pessoal.saidas} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 mb-8">
        <p className="text-xs text-zinc-500 uppercase tracking-wide mb-4">
          📈 Evolução do período
        </p>
        <GraficoEvolucao dados={dados.grafico} />
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <p className="text-xs text-zinc-500 uppercase tracking-wide mb-6">
          📊 Por categoria
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <SecaoCategorias
            icone="💼"
            titulo="Negócio"
            categorias={dados.porCategoria.negocio}
            vazio="Nenhuma transação de negócio registrada neste período."
            formatarMoeda={formatarMoeda}
          />
          <SecaoCategorias
            icone="🏠"
            titulo="Pessoal"
            categorias={dados.porCategoria.pessoal}
            vazio="Nenhuma transação pessoal registrada neste período."
            formatarMoeda={formatarMoeda}
          />
        </div>
      </div>

      <AppFooter />
    </div>
  )
}
