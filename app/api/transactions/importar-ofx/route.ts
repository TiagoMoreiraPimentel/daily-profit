import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'

type Item = {
  external_id?: string | null
  data?: string
  valor?: number | string
  tipo?: 'entrada' | 'saida'
  descricao?: string | null
  categoria?: string | null
  natureza?: 'negocio' | 'pessoal'
}

function isValidDateISO(v: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v)
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const access = await getStatusPlano()
    if (!access?.acesso_ativo) {
      return NextResponse.json(
        { error: 'Seu período grátis de 7 dias terminou. Assine para continuar; sem assinatura ativa, o acesso fica desativado automaticamente.' },
        { status: 403 }
      )
    }

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }

    const body = await request.json().catch(() => null) as {
      carteira_id?: string | null
      natureza?: 'negocio' | 'pessoal'
      categoria_padrao?: string | null
      origem?: 'ofx' | 'csv'
      transacoes?: Item[]
      vinculos?: Array<{ id?: string; external_id?: string }>
    } | null

    const carteiraId = body?.carteira_id || null
    const natureza = body?.natureza === 'pessoal' ? 'pessoal' : 'negocio'
    const categoriaPadrao = ((body?.categoria_padrao ?? '').toString().trim().slice(0, 80) || null)
    const transacoes = Array.isArray(body?.transacoes) ? body!.transacoes! : []
    const vinculosBrutos = Array.isArray(body?.vinculos) ? body!.vinculos! : []
    const origem: 'ofx' | 'csv' = body?.origem === 'csv' ? 'csv' : 'ofx'

    if (!carteiraId) {
      return NextResponse.json({ error: 'Selecione uma carteira para importar.' }, { status: 400 })
    }

    // valida carteira do tenant
    const { data: carteira, error: carteiraErr } = await supabase
      .from('carteiras')
      .select('id')
      .eq('id', carteiraId)
      .eq('tenant_id', profile.tenant_id)
      .maybeSingle()

    if (carteiraErr || !carteira) {
      return NextResponse.json({ error: 'Carteira inválida.' }, { status: 400 })
    }

    // Pode vir só com vínculos (linhas que já existiam e foram confirmadas na conciliação).
    if (transacoes.length === 0 && vinculosBrutos.length === 0) {
      return NextResponse.json({ error: 'Nenhuma transação para importar.' }, { status: 400 })
    }
    if (transacoes.length > 1000) {
      return NextResponse.json({ error: 'Arquivo muito grande (limite de 1000 transações por importação).' }, { status: 400 })
    }

    const normalizadas: Array<{
      tenant_id: string
      tipo: 'entrada' | 'saida'
      valor: number
      descricao: string | null
      natureza: 'negocio' | 'pessoal'
      categoria: string | null
      carteira_id: string
      data: string
      origem: 'ofx' | 'csv'
      external_id: string | null
    }> = []

    for (const t of transacoes) {
      const tipo = t.tipo === 'entrada' ? 'entrada' : t.tipo === 'saida' ? 'saida' : null
      const data = typeof t.data === 'string' ? t.data : ''
      const valorNum = typeof t.valor === 'number' ? t.valor : Number(String(t.valor ?? '').replace(',', '.'))
      const descricao = (t.descricao ?? '').toString().trim().slice(0, 200) || null
      const externalId = (t.external_id ?? '').toString().trim().slice(0, 150) || null

      if (!tipo || !isValidDateISO(data) || !Number.isFinite(valorNum) || valorNum <= 0) {
        continue
      }

      normalizadas.push({
        tenant_id: profile.tenant_id,
        tipo,
        valor: Math.round(valorNum * 100) / 100,
        descricao,
        // Negócio/pessoal por linha (prévia); sem escolha, vale a do arquivo inteiro.
        natureza: t.natureza === 'pessoal' || t.natureza === 'negocio' ? t.natureza : natureza,
        categoria: ((t.categoria ?? '').toString().trim().slice(0, 80) || categoriaPadrao),
        carteira_id: carteiraId,
        data,
        origem,
        external_id: externalId,
      })
    }

    if (normalizadas.length === 0 && vinculosBrutos.length === 0) {
      return NextResponse.json({ error: 'Nenhuma transação válida encontrada no arquivo.' }, { status: 400 })
    }

    // dedupe por external_id dentro do payload
    const seen = new Set<string>()
    const dedup = normalizadas.filter((t) => {
      if (!t.external_id) return true
      if (seen.has(t.external_id)) return false
      seen.add(t.external_id)
      return true
    })

    const ids = dedup.map((t) => t.external_id).filter((v): v is string => !!v)
    let existentes = new Set<string>()
    if (ids.length > 0) {
      const { data: existentesRows, error: exErr } = await supabase
        .from('transactions')
        .select('external_id')
        .eq('tenant_id', profile.tenant_id)
        .in('external_id', ids)
      if (exErr) {
        console.error('Erro ao verificar duplicadas OFX:', exErr)
        return NextResponse.json({ error: 'Erro ao verificar duplicadas.' }, { status: 500 })
      }
      existentes = new Set((existentesRows ?? []).map((r: any) => String(r.external_id)))
    }

    const paraInserir = dedup.filter((t) => !t.external_id || !existentes.has(t.external_id))
    const duplicadas = dedup.length - paraInserir.length

    let inseridas = 0
    if (paraInserir.length > 0) {
      const { data: inserted, error: insErr } = await supabase
        .from('transactions')
        .insert(paraInserir)
        .select('id')

      if (insErr) {
        // Compatibilidade: alguns bancos já têm constraint em transactions.origem
        // com valores diferentes de 'ofx'. Nesse caso, re-tenta sem o campo origem.
        if ((insErr as any).code === '23514' && String((insErr as any).message || '').includes('transactions_origem_check')) {
          const semOrigem = paraInserir.map(({ origem, ...rest }) => rest)
          const retry = await supabase
            .from('transactions')
            .insert(semOrigem)
            .select('id')

          if (retry.error) {
            console.error('Erro ao importar OFX (retry sem origem):', retry.error)
            return NextResponse.json({ error: 'Erro ao importar transações.' }, { status: 500 })
          }

          inseridas = retry.data?.length ?? semOrigem.length
        } else {
          console.error('Erro ao importar OFX:', insErr)
          return NextResponse.json({ error: 'Erro ao importar transações.' }, { status: 500 })
        }
      } else {
        inseridas = inserted?.length ?? paraInserir.length
      }
    }

    // Conciliação: grava o external_id do banco no lançamento já existente,
    // para a próxima importação do mesmo arquivo não perguntar de novo.
    const vinculos = vinculosBrutos
    let vinculadas = 0
    for (const v of vinculos.slice(0, 1000)) {
      const id = typeof v?.id === 'string' ? v.id : ''
      const externalId = (v?.external_id ?? '').toString().trim().slice(0, 150)
      if (!id || !externalId) continue

      const { error: vincErr } = await supabase
        .from('transactions')
        .update({ external_id: externalId })
        .eq('id', id)
        .eq('tenant_id', profile.tenant_id)
        .is('external_id', null)

      if (vincErr) console.error('Erro ao vincular lançamento conciliado:', vincErr)
      else vinculadas++
    }

    const datas = paraInserir.map((t) => t.data).sort()
    return NextResponse.json({
      ok: true,
      inseridas,
      duplicadas,
      vinculadas,
      ignoradas: transacoes.length - normalizadas.length,
      total_lidas: transacoes.length,
      periodo_importado: datas.length > 0 ? { inicio: datas[0], fim: datas[datas.length - 1] } : null,
    })
  } catch (error) {
    console.error('Erro inesperado importar OFX:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
