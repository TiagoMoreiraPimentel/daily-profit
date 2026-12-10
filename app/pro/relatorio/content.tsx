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

async function buscarRelatorio(dataInicio: string, dataFim: string) {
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
    (profile.tenants as { nome_negocio?: string } | null)?.nome_negocio ??
    'Meu Negócio'

  // Transações no período selecionado
  const { data: transacoes } = await supabase
    .from('transactions')
    .select('tipo, valor, natureza, categoria, data')
    .gte('data', dataInicio)
    .lte('data', dataFim)

  const periodo = transacoes ?? []

  // ---- Evolução por mês (negócio) dentro do período ----
  const meses = listarMeses(dataInicio, dataFim)
  const porMes: Record<string, { entradas: number; saidas: number }> = {}
  meses.forEach((m) => {
    porMes[m] = { entradas: 0, saidas: 0 }
  })

  periodo.forEach((t) => {
    if (t.natureza !== 'negocio') return
    const chave = (t.data || '').substring(0, 7)
    if (!porMes[chave]) return
    if (t.tipo === 'entrada') porMes[chave].entradas += Number(t.valor)
    else porMes[chave].saidas += Number(t.valor)
  })

  const dadosGrafico = Object.entries(porMes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, v]) => ({
      mes,
      entradas: v.entradas,
      saidas: v.saidas,
      lucro: v.entradas - v.saidas,
    }))

  const negocio = periodo.filter((t) => t.natureza === 'negocio')
  const pessoal = periodo.filter((t) => t.natureza === 'pessoal')

  const entrouNegocio = negocio
    .filter((t) => t.tipo === 'entrada')
    .reduce((acc, t) => acc + Number(t.valor), 0)
  const saiuNegocio = negocio
    .filter((t) => t.tipo === 'saida')
    .reduce((acc, t) => acc + Number(t.valor), 0)
  const entrouPessoal = pessoal
    .filter((t) => t.tipo === 'entrada')
    .reduce((acc, t) => acc + Number(t.valor), 0)
  const saiuPessoal = pessoal
    .filter((t) => t.tipo === 'saida')
    .reduce((acc, t) => acc + Number(t.valor), 0)

  const porCategoria: Record<string, { entrada: number; saida: number }> = {}
  negocio.forEach((t) => {
    const cat = t.categoria || 'Sem categoria'
    if (!porCategoria[cat]) porCategoria[cat] = { entrada: 0, saida: 0 }
    if (t.tipo === 'entrada') porCategoria[cat].entrada += Number(t.valor)
    else porCategoria[cat].saida += Number(t.valor)
  })

  return {
    nomeNegocio,
    negocio: {
      entrou: entrouNegocio,
      saiu: saiuNegocio,
      lucro: entrouNegocio - saiuNegocio,
    },
    pessoal: {
      entrou: entrouPessoal,
      saiu: saiuPessoal,
      liquido: entrouPessoal - saiuPessoal,
    },
    sobrouDeVerdade: entrouNegocio - saiuNegocio + entrouPessoal - saiuPessoal,
    porCategoria,
    dadosGrafico,
  }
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

  if (!dados) {
    return <p className="text-red-600">Erro ao carregar relatório.</p>
  }

  const periodoLabel = labelPeriodo(dataInicio, dataFim, localidade)
  const hoje = hojeBR(localidade)

  const categoriasOrdenadas = Object.entries(dados.porCategoria)
    .map(([nome, valores]) => ({
      nome,
      entrada: valores.entrada,
      saida: valores.saida,
      saldo: valores.entrada - valores.saida,
    }))
    .sort((a, b) => Math.abs(b.saldo) - Math.abs(a.saldo))

  const maiorAbsoluto =
    categoriasOrdenadas.length > 0
      ? Math.max(...categoriasOrdenadas.map((c) => Math.abs(c.saldo)), 1)
      : 1

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
      <div className="flex justify-between items-start mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 mb-2">Relatório por período</h1>
          <p className="text-zinc-500 text-sm">{periodoLabel}</p>
        </div>
        <ExportarCSV
          dados={dados}
          mes={periodoLabel}
          nomeNegocio={dados.nomeNegocio}
        />
      </div>

      {/* Filtro de período (não afeta saldos atuais por carteira) */}
      <PeriodFilter inicio={dataInicio} fim={dataFim} hoje={hoje} />

      {/* Saldos por carteira (valor atual, sem filtro de período) */}
      <SaldosCarteiras />

      {/* Gráfico de entradas vs. saídas */}
      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 mb-8">
        <p className="text-xs text-zinc-500 uppercase tracking-wide mb-6">
          🥧 Entradas e saídas do período
        </p>
        <GraficoEntradasSaidas
          entradas={dados.negocio.entrou}
          saidas={dados.negocio.saiu}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Lucro do negócio</p>
          <p
            className={`text-2xl font-bold mt-1 tracking-tight ${
              dados.negocio.lucro >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {formatarMoeda(dados.negocio.lucro)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Pessoal líquido</p>
          <p
            className={`text-2xl font-bold mt-1 tracking-tight ${
              dados.pessoal.liquido >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {formatarMoeda(dados.pessoal.liquido)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">Sobrou de verdade</p>
          <p
            className={`text-2xl font-bold mt-1 tracking-tight ${
              dados.sobrouDeVerdade >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {formatarMoeda(dados.sobrouDeVerdade)}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 mb-8">
        <p className="text-xs text-zinc-500 uppercase tracking-wide mb-4">
          📈 Evolução do período
        </p>
        <GraficoEvolucao dados={dados.dadosGrafico} />
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <p className="text-xs text-zinc-500 uppercase tracking-wide mb-6">
          📊 Por categoria (negócio)
        </p>

        {categoriasOrdenadas.length === 0 ? (
          <p className="text-sm text-zinc-500 text-center py-6">
            Nenhuma transação de negócio registrada neste período.
          </p>
        ) : (
          <div className="space-y-4">
            {categoriasOrdenadas.map((cat) => {
              const percentual = (Math.abs(cat.saldo) / maiorAbsoluto) * 100
              const positivo = cat.saldo >= 0

              return (
                <div key={cat.nome}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-zinc-900 truncate pr-3">
                      {cat.nome}
                    </span>
                    <span
                      className={`font-semibold whitespace-nowrap ${
                        positivo ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {positivo ? '+' : '−'} {formatarMoeda(Math.abs(cat.saldo))}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        positivo ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${percentual}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <AppFooter />

    </div>
  )
}
