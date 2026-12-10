import { NextResponse, connection } from 'next/server'

import { createClient } from '@/lib/supabase-server'
import { getHojeBR } from '@/lib/date'
import { getStatusPlano } from '@/lib/plano'

function monthDiff(anoA: number, mesA0: number, anoB: number, mesB0: number) {
  return (anoB - anoA) * 12 + (mesB0 - mesA0)
}

export async function GET() {
  await connection()
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id, tenants(plano)')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }

    const access = await getStatusPlano()
    if (!access?.acesso_ativo || (access.plano !== 'pro' && access.plano !== 'super')) {
      return NextResponse.json(
        { error: 'Seu período grátis de 7 dias terminou. Assine para continuar; sem assinatura ativa, o acesso fica desativado automaticamente.' },
        { status: 403 }
      )
    }

    const hojeBR = getHojeBR()
    const [anoAtual, mesAtualNum, diaAtual] = hojeBR.split('-').map(Number)
    const mesAtual = mesAtualNum - 1 // 0-11
    const ultimoDiaMes = new Date(Date.UTC(anoAtual, mesAtual + 1, 0)).getUTCDate()

    // Próximo mês (alvo da previsão)
    const prox = new Date(Date.UTC(anoAtual, mesAtual + 1, 1))
    const proxAno = prox.getUTCFullYear()
    const proxMes = prox.getUTCMonth() // 0-11
    const proxMesNum = proxMes + 1

    // =============================================
    // 1. Ritmo do mês atual (extrapola o que já foi feito)
    // =============================================
    const dataInicioAtual = new Date(Date.UTC(anoAtual, mesAtual, 1)).toISOString().split('T')[0]

    const { data: transacoesMesAtual } = await supabase
      .from('transactions')
      .select('tipo, valor, natureza')
      .gte('data', dataInicioAtual)

    const entradasMesAtual =
      transacoesMesAtual
        ?.filter((t) => t.tipo === 'entrada' && t.natureza === 'negocio')
        .reduce((acc, t) => acc + Number(t.valor), 0) ?? 0

    const saidasMesAtual =
      transacoesMesAtual
        ?.filter((t) => t.tipo === 'saida' && t.natureza === 'negocio')
        .reduce((acc, t) => acc + Number(t.valor), 0) ?? 0

    const ritmoEntradas =
      diaAtual > 0 ? (entradasMesAtual / diaAtual) * ultimoDiaMes : 0
    const ritmoSaidas = diaAtual > 0 ? (saidasMesAtual / diaAtual) * ultimoDiaMes : 0

    // =============================================
    // 2. Média dos últimos 3 meses fechados
    // =============================================
    const dataInicio3Meses = new Date(Date.UTC(anoAtual, mesAtual - 3, 1)).toISOString().split('T')[0]
    const dataFim3Meses = new Date(Date.UTC(anoAtual, mesAtual, 0)).toISOString().split('T')[0]

    const { data: transacoes3Meses } = await supabase
      .from('transactions')
      .select('tipo, valor, natureza, data')
      .gte('data', dataInicio3Meses)
      .lte('data', dataFim3Meses)

    const porMes: Record<string, { entradas: number; saidas: number }> = {}

    transacoes3Meses
      ?.filter((t) => t.natureza === 'negocio')
      .forEach((t) => {
        const mes = t.data.substring(0, 7) // YYYY-MM
        if (!porMes[mes]) porMes[mes] = { entradas: 0, saidas: 0 }
        if (t.tipo === 'entrada') porMes[mes].entradas += Number(t.valor)
        else porMes[mes].saidas += Number(t.valor)
      })

    const mesesComDados = Object.values(porMes)
    const qtdMeses = mesesComDados.length

    const mediaEntradas =
      qtdMeses > 0
        ? mesesComDados.reduce((acc, m) => acc + m.entradas, 0) / qtdMeses
        : 0
    const mediaSaidas =
      qtdMeses > 0
        ? mesesComDados.reduce((acc, m) => acc + m.saidas, 0) / qtdMeses
        : 0

    // =============================================
    // 3. Lançamentos futuros cadastrados (recurring)
    //    - mensal: conta todo mês
    //    - parcelado: conta apenas nos meses em que ainda há parcela
    //    - unico: conta apenas no mês da data prevista
    // =============================================
    const { data: recorrentes } = await supabase
      .from('recurring')
      .select('*')
      .eq('tenant_id', profile.tenant_id)
      .eq('ativo', true)

    const lista = recorrentes ?? []

    const contaNoProximoMes = (r: any) => {
      const freq = r.frequencia ?? 'mensal'

      if (freq === 'mensal') return true

      if (freq === 'unico') {
        if (!r.data_inicio || typeof r.data_inicio !== 'string') return false
        const [y, m] = r.data_inicio.split('-').map(Number)
        return y === proxAno && m === proxMesNum
      }

      if (freq === 'parcelado') {
        const total = Number(r.total_parcelas ?? 0)
        const pagas = Number(r.parcelas_pagas ?? 0)
        if (!total || total <= 0) return false
        if (pagas >= total) return false

        if (r.data_inicio && typeof r.data_inicio === 'string') {
          const [y, m] = r.data_inicio.split('-').map(Number)
          const diff = monthDiff(y, (m - 1), proxAno, proxMes)
          const parcelaDoMes = pagas + diff + 1 // aproximação mensal
          return parcelaDoMes >= 1 && parcelaDoMes <= total
        }

        // Sem data de início: assume que ainda há parcelas pendentes
        return pagas < total
      }

      return true
    }

    const recorrentesDoMes = lista.filter(contaNoProximoMes)

    const recorrentesEntradas =
      recorrentesDoMes
        .filter((r: any) => r.tipo === 'entrada')
        .reduce((acc: number, r: any) => acc + Number(r.valor), 0) ?? 0
    const recorrentesSaidas =
      recorrentesDoMes
        .filter((r: any) => r.tipo === 'saida')
        .reduce((acc: number, r: any) => acc + Number(r.valor), 0) ?? 0

    // =============================================
    // 4. Previsão final = média (tendência + histórico) + recorrentes
    // =============================================
    const pesoMedia = qtdMeses >= 2 ? 0.7 : 0.3
    const pesoRitmo = 1 - pesoMedia

    const previsaoEntradas =
      mediaEntradas * pesoMedia + ritmoEntradas * pesoRitmo + recorrentesEntradas
    const previsaoSaidas =
      mediaSaidas * pesoMedia + ritmoSaidas * pesoRitmo + recorrentesSaidas

    return NextResponse.json({
      realizadoMes: {
        entradas: entradasMesAtual,
        saidas: saidasMesAtual,
        lucro: entradasMesAtual - saidasMesAtual,
      },
      mediaHistorica: {
        entradas: mediaEntradas,
        saidas: mediaSaidas,
        lucro: mediaEntradas - mediaSaidas,
        mesesConsiderados: qtdMeses,
      },
      ritmoAtual: {
        entradas: ritmoEntradas,
        saidas: ritmoSaidas,
        lucro: ritmoEntradas - ritmoSaidas,
      },
      recorrentes: {
        entradas: recorrentesEntradas,
        saidas: recorrentesSaidas,
        lista: recorrentesDoMes,
        totalCadastrados: lista.length,
      },
      previsaoProximoMes: {
        entradas: previsaoEntradas,
        saidas: previsaoSaidas,
        lucro: previsaoEntradas - previsaoSaidas,
      },
      diasDecorridos: diaAtual,
      diasNoMes: ultimoDiaMes,
    })
  } catch (error) {
    console.error('Erro na previsão:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
