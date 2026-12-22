import type { SupabaseClient } from '@supabase/supabase-js'
import { getHojeLocalidade } from './date'
import type { Localidade } from './localidade'
import { addMonthsClamped, statusRecorrente } from './recorrentes'

export type Totais = { entradas: number; saidas: number; lucro: number }
export type Natureza = 'negocio' | 'pessoal'

export type TransacaoPrevisao = {
  data: string
  tipo: string
  valor: number
  natureza: string
  descricao: string
  recorrenteId: string | null
}

export type RecorrentePrevisao = {
  id: string
  descricao: string
  valor: number | string
  tipo: string
  natureza?: string | null
  frequencia?: string | null
  ativo?: boolean | null
  data_inicio?: string | null
  dia_do_mes?: number | null
  total_parcelas?: number | null
  parcelas_pagas?: number | null
  proximo_vencimento?: string | null
  criado_em?: string | null
}

export type ItemRecorrentePrevisao = {
  id: string
  descricao: string
  tipo: 'entrada' | 'saida'
  valor: number
  data: string | null
  parcela: string | null
}

export type ResultadoNatureza = {
  previsao: Totais
  mediaHistorica: Totais & { meses: number }
  ritmoAtual: Totais & { diasDecorridos: number; diasNoMes: number }
  realizadoMes: Totais
  recorrentesProximoMes: { entradas: number; saidas: number; itens: ItemRecorrentePrevisao[] }
  ajusteRecorrentes: Totais
  atrasos: Totais & { itens: number }
  confianca: 'baixa' | 'media' | 'alta'
}

export type ResultadoPrevisao = {
  mesAlvo: string
  ehMesAtual: boolean
  saldoAtual: number
  saldoProjetado: number
  /** O que ainda falta acontecer neste mês (só lançamentos já cadastrados). */
  restoMesAtual: Totais
  restoPorNatureza: Record<Natureza, Totais>
  negocio: ResultadoNatureza
  pessoal: ResultadoNatureza
}

const ZERO = { entradas: 0, saidas: 0 }

function diasNoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

function ultimoDiaDoMes(mesISO: string): number {
  const [ano, mes] = mesISO.split('-').map(Number)
  return diasNoMes(ano, mes)
}

function somarMesesMes(mesISO: string, meses: number): string {
  const [ano, mes] = mesISO.split('-').map(Number)
  const total = ano * 12 + (mes - 1) + meses
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}

function monthDiff(mesA: string, mesB: string): number {
  const [aA, aM] = mesA.split('-').map(Number)
  const [bA, bM] = mesB.split('-').map(Number)
  return (bA - aA) * 12 + (bM - aM)
}

function dataNoMes(mesISO: string, dia: number): string {
  const d = Math.min(Math.max(dia, 1), ultimoDiaDoMes(mesISO))
  return `${mesISO}-${String(d).padStart(2, '0')}`
}

/** Ocorrências ainda pendentes em um mês futuro. */
function ocorrenciasFuturas(r: RecorrentePrevisao, mesISO: string): number {
  if (r.ativo === false) return 0
  const frequencia = r.frequencia ?? 'mensal'
  const total = r.total_parcelas ?? (frequencia === 'unico' ? 1 : 0)
  const pagas = r.parcelas_pagas ?? 0

  if (frequencia === 'mensal') {
    const proximo = r.proximo_vencimento?.slice(0, 7)
    if (!proximo) return 1
    return proximo <= mesISO ? 1 : 0
  }

  if (frequencia === 'unico') {
    if (pagas >= 1 || !r.data_inicio) return 0
    return r.data_inicio.slice(0, 7) === mesISO ? 1 : 0
  }

  if (!r.data_inicio || !total) return 0
  const k = monthDiff(r.data_inicio.slice(0, 7), mesISO)
  if (k < 0 || k >= total) return 0
  return k + 1 > pagas ? 1 : 0
}

function dataDaOcorrencia(r: RecorrentePrevisao, mesISO: string): string | null {
  const frequencia = r.frequencia ?? 'mensal'

  if (frequencia === 'unico') return r.data_inicio?.slice(0, 10) ?? null

  if (frequencia === 'mensal') {
    const proximo = r.proximo_vencimento?.slice(0, 10)
    if (proximo && proximo.slice(0, 7) === mesISO) return proximo
    if (proximo && proximo.slice(0, 7) > mesISO) return null
    return dataNoMes(mesISO, r.dia_do_mes ?? 1)
  }

  if (!r.data_inicio) return null
  const dia = Number(r.data_inicio.slice(8, 10)) || 1
  return dataNoMes(mesISO, dia)
}

function rotuloParcela(r: RecorrentePrevisao, mesISO: string): string | null {
  if ((r.frequencia ?? 'mensal') !== 'parcelado' || !r.data_inicio || !r.total_parcelas) return null
  const k = monthDiff(r.data_inicio.slice(0, 7), mesISO)
  if (k < 0 || k >= r.total_parcelas) return null
  return `${k + 1}/${r.total_parcelas}`
}

function totais(entradas: number, saidas: number): Totais {
  return { entradas, saidas, lucro: entradas - saidas }
}

function normalizarTexto(value: string): string {
  return value.trim().toLowerCase()
}

function calcularNatureza(args: {
  hoje: string
  criadoEm: string | null
  transacoes: TransacaoPrevisao[]
  recorrentes: RecorrentePrevisao[]
  natureza: Natureza
  mesAlvo: string
}): ResultadoNatureza {
  const { hoje, criadoEm, transacoes, recorrentes, natureza, mesAlvo } = args
  const doTipo = transacoes.filter((t) => t.natureza === natureza)

  const [anoAtual, mesAtualNum, diaAtual] = hoje.split('-').map(Number)
  const ultimoDia = diasNoMes(anoAtual, mesAtualNum)
  const mesAtual = hoje.slice(0, 7)

  // Totais por mês da natureza (ignorando lançamentos com data futura)
  const porMes = new Map<string, { entradas: number; saidas: number }>()
  const porMesLista = new Map<string, TransacaoPrevisao[]>()

  for (const t of doTipo) {
    if (t.data > hoje) continue
    const mes = t.data.slice(0, 7)
    const atual = porMes.get(mes) ?? { ...ZERO }
    if (t.tipo === 'entrada') atual.entradas += t.valor
    else atual.saidas += t.valor
    porMes.set(mes, atual)

    const lista = porMesLista.get(mes) ?? []
    lista.push(t)
    porMesLista.set(mes, lista)
  }

  const realizadoMes = porMes.get(mesAtual) ?? { ...ZERO }
  const ritmoEntradas = diaAtual > 0 ? (realizadoMes.entradas / diaAtual) * ultimoDia : 0
  const ritmoSaidas = diaAtual > 0 ? (realizadoMes.saidas / diaAtual) * ultimoDia : 0

  // Média dos meses fechados, considerando só meses após a criação da conta
  const mesesFechados = [-3, -2, -1].map((d) => somarMesesMes(mesAtual, d))
  const mesCriacao = criadoEm ? criadoEm.slice(0, 7) : null
  const mesesValidos = mesesFechados.filter((m) => !mesCriacao || m >= mesCriacao)
  const n = mesesValidos.length

  let somaEntradas = 0
  let somaSaidas = 0
  for (const m of mesesValidos) {
    const v = porMes.get(m) ?? ZERO
    somaEntradas += v.entradas
    somaSaidas += v.saidas
  }
  const mediaEntradas = n > 0 ? somaEntradas / n : 0
  const mediaSaidas = n > 0 ? somaSaidas / n : 0

  const baseEntradas = n > 0 ? mediaEntradas : ritmoEntradas
  const baseSaidas = n > 0 ? mediaSaidas : ritmoSaidas

  // Recorrências: delta entre o próximo mês e o que a média histórica já embute
  let histEntradas = 0
  let histSaidas = 0
  let futEntradas = 0
  let futSaidas = 0
  let atrasoEntradas = 0
  let atrasoSaidas = 0
  let atrasoItens = 0
  const itens: ItemRecorrentePrevisao[] = []

  // A recorrência aparece no histórico quando há um pagamento que casa com ela:
  // pelo vínculo (recurring_id) ou por descrição + valor + tipo no mesmo mês.
  const presencaHistorica = (r: RecorrentePrevisao, mes: string): number => {
    const lista = porMesLista.get(mes) ?? []
    const valor = Number(r.valor) || 0
    const descricao = normalizarTexto(r.descricao ?? '')
    const achou = lista.some(
      (t) =>
        t.tipo === r.tipo &&
        ((t.recorrenteId && t.recorrenteId === r.id) ||
          (Math.abs(t.valor - valor) < 0.01 && normalizarTexto(t.descricao) === descricao))
    )
    return achou ? 1 : 0
  }

  for (const r of recorrentes) {
    if ((r.natureza ?? 'negocio') !== natureza) continue
    const valor = Number(r.valor) || 0
    const tipo: 'entrada' | 'saida' = r.tipo === 'entrada' ? 'entrada' : 'saida'

    const histOcorrencias =
      n > 0 ? mesesValidos.reduce((acc, m) => acc + presencaHistorica(r, m), 0) / n : 0
    const histValor = histOcorrencias * valor
    const futValor = ocorrenciasFuturas(r, mesAlvo) * valor

    if (tipo === 'entrada') {
      histEntradas += histValor
      futEntradas += futValor
    } else {
      histSaidas += histValor
      futSaidas += futValor
    }

    if (r.ativo !== false) {
      const st = statusRecorrente(r, hoje)
      if (st.estado === 'vencido' && st.ocorrenciasVencidas > 0) {
        const pendente = valor * st.ocorrenciasVencidas
        if (tipo === 'entrada') atrasoEntradas += pendente
        else atrasoSaidas += pendente
        atrasoItens++
      }
    }

    if (futValor > 0) {
      itens.push({
        id: r.id,
        descricao: r.descricao,
        tipo,
        valor: futValor,
        data: dataDaOcorrencia(r, mesAlvo),
        parcela: rotuloParcela(r, mesAlvo),
      })
    }
  }

  itens.sort((a, b) => (a.data ?? '').localeCompare(b.data ?? ''))

  const ajusteRecorrentes = totais(futEntradas - histEntradas, futSaidas - histSaidas)

  const previsaoEntradas = Math.max(0, baseEntradas + ajusteRecorrentes.entradas)
  const previsaoSaidas = Math.max(0, baseSaidas + ajusteRecorrentes.saidas)

  const confianca: ResultadoNatureza['confianca'] =
    n >= 3 ? 'alta' : n === 2 ? 'media' : 'baixa'

  return {
    previsao: totais(previsaoEntradas, previsaoSaidas),
    mediaHistorica: { ...totais(mediaEntradas, mediaSaidas), meses: n },
    ritmoAtual: {
      ...totais(ritmoEntradas, ritmoSaidas),
      diasDecorridos: diaAtual,
      diasNoMes: ultimoDia,
    },
    realizadoMes: totais(realizadoMes.entradas, realizadoMes.saidas),
    recorrentesProximoMes: { entradas: futEntradas, saidas: futSaidas, itens },
    ajusteRecorrentes,
    atrasos: { ...totais(atrasoEntradas, atrasoSaidas), itens: atrasoItens },
    confianca,
  }
}

export function calcularPrevisao(entrada: {
  hoje: string
  criadoEm: string | null
  transacoes: TransacaoPrevisao[]
  saldoInicialCarteiras: number
  recorrentes: RecorrentePrevisao[]
  mesAlvo?: string
}): ResultadoPrevisao {
  const { hoje, criadoEm, transacoes, saldoInicialCarteiras, recorrentes } = entrada
  const mesAtual = hoje.slice(0, 7)
  const proximoMes = somarMesesMes(mesAtual, 1)
  const mesAlvo =
    entrada.mesAlvo && /^\d{4}-\d{2}$/.test(entrada.mesAlvo) && entrada.mesAlvo >= mesAtual
      ? entrada.mesAlvo
      : proximoMes
  const ehMesAtual = mesAlvo === mesAtual

  let saldoAtual = saldoInicialCarteiras
  for (const t of transacoes) {
    saldoAtual += t.tipo === 'entrada' ? t.valor : -t.valor
  }

  const negocio = calcularNatureza({ hoje, criadoEm, transacoes, recorrentes, natureza: 'negocio', mesAlvo })
  const pessoal = calcularNatureza({ hoje, criadoEm, transacoes, recorrentes, natureza: 'pessoal', mesAlvo })

  // Restante do mês atual (só lançamentos cadastrados, ainda não vencidos:
  // os vencidos entram nas pendências e não podem ser contados duas vezes).
  const fimMesAtual = `${mesAtual}-${String(ultimoDiaDoMes(mesAtual)).padStart(2, '0')}`
  const restoPorNatureza: Record<Natureza, { entradas: number; saidas: number }> = {
    negocio: { entradas: 0, saidas: 0 },
    pessoal: { entradas: 0, saidas: 0 },
  }

  for (const r of recorrentes) {
    if (r.ativo === false) continue
    const frequencia = r.frequencia ?? 'mensal'
    let data: string | null = null

    if (frequencia === 'mensal') {
      data = r.proximo_vencimento ? r.proximo_vencimento.slice(0, 10) : null
    } else if (frequencia === 'unico') {
      data = (r.parcelas_pagas ?? 0) < 1 && r.data_inicio ? r.data_inicio.slice(0, 10) : null
    } else if (r.data_inicio && r.total_parcelas) {
      data = addMonthsClamped(r.data_inicio.slice(0, 10), r.parcelas_pagas ?? 0)
    }

    // `data < hoje` (e não <=): o que vence hoje ainda não foi pago e não está vencido.
    if (!data || data < hoje || data > fimMesAtual) continue
    const valor = Number(r.valor) || 0
    const nat: Natureza = (r.natureza ?? 'negocio') === 'pessoal' ? 'pessoal' : 'negocio'
    if (r.tipo === 'entrada') restoPorNatureza[nat].entradas += valor
    else restoPorNatureza[nat].saidas += valor
  }

  const restoMesAtual = totais(
    restoPorNatureza.negocio.entradas + restoPorNatureza.pessoal.entradas,
    restoPorNatureza.negocio.saidas + restoPorNatureza.pessoal.saidas
  )

  // Soma a previsão de cada mês entre o próximo e o mês alvo
  let lucroAcumulado = 0
  let cursor = proximoMes
  for (let i = 0; i < 12 && cursor <= mesAlvo; i++) {
    const n = calcularNatureza({ hoje, criadoEm, transacoes, recorrentes, natureza: 'negocio', mesAlvo: cursor })
    const p = calcularNatureza({ hoje, criadoEm, transacoes, recorrentes, natureza: 'pessoal', mesAlvo: cursor })
    lucroAcumulado += n.previsao.lucro + p.previsao.lucro
    cursor = somarMesesMes(cursor, 1)
  }

  // Pendências entram uma única vez no saldo (podem ser pagas em qualquer mês do horizonte)
  const atrasosLucro =
    negocio.atrasos.entradas -
    negocio.atrasos.saidas +
    pessoal.atrasos.entradas -
    pessoal.atrasos.saidas

  return {
    mesAlvo,
    ehMesAtual,
    saldoAtual,
    saldoProjetado: saldoAtual + restoMesAtual.lucro + atrasosLucro + lucroAcumulado,
    restoMesAtual,
    restoPorNatureza: {
      negocio: totais(restoPorNatureza.negocio.entradas, restoPorNatureza.negocio.saidas),
      pessoal: totais(restoPorNatureza.pessoal.entradas, restoPorNatureza.pessoal.saidas),
    },
    negocio,
    pessoal,
  }
}

const PAGINA = 1000

async function buscarTodasTransacoes(
  supabase: SupabaseClient,
  tenantId: string
): Promise<TransacaoPrevisao[]> {
  const todas: TransacaoPrevisao[] = []

  for (let inicio = 0; ; inicio += PAGINA) {
    const { data, error } = await supabase
      .from('transactions')
      .select('data, tipo, valor, natureza, descricao, recurring_id')
      .eq('tenant_id', tenantId)
      .order('data', { ascending: true })
      .order('id', { ascending: true })
      .range(inicio, inicio + PAGINA - 1)

    if (error) throw error
    if (!data?.length) break

    for (const t of data) {
      todas.push({
        data: String(t.data).slice(0, 10),
        tipo: String(t.tipo),
        valor: Number(t.valor) || 0,
        natureza: String(t.natureza),
        descricao: String(t.descricao ?? ''),
        recorrenteId: t.recurring_id ? String(t.recurring_id) : null,
      })
    }
    if (data.length < PAGINA) break
  }

  return todas
}

export async function carregarPrevisao(
  supabase: SupabaseClient,
  tenantId: string,
  localidade: Localidade,
  mesAlvo?: string,
  fuso?: string
): Promise<ResultadoPrevisao> {
  const hoje = getHojeLocalidade(localidade, new Date(), fuso)

  const [transacoes, carteirasRes, recorrentesRes, tenantRes] = await Promise.all([
    buscarTodasTransacoes(supabase, tenantId),
    supabase.from('carteiras').select('saldo_inicial').eq('tenant_id', tenantId),
    supabase.from('recurring').select('*').eq('tenant_id', tenantId),
    supabase.from('tenants').select('criado_em').eq('id', tenantId).maybeSingle(),
  ])

  if (carteirasRes.error) throw carteirasRes.error
  if (recorrentesRes.error) throw recorrentesRes.error

  const saldoInicialCarteiras = (carteirasRes.data ?? []).reduce(
    (acc, c) => acc + (Number(c.saldo_inicial) || 0),
    0
  )

  return calcularPrevisao({
    hoje,
    criadoEm: (tenantRes.data as { criado_em?: string | null } | null)?.criado_em ?? null,
    transacoes,
    saldoInicialCarteiras,
    recorrentes: (recorrentesRes.data ?? []) as RecorrentePrevisao[],
    mesAlvo,
  })
}
