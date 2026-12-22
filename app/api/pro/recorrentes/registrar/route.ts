import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getHojeUsuario } from '@/lib/i18n-server'
import { getStatusPlano } from '@/lib/plano'
import { addMonthsClamped, proximaOcorrenciaMensal } from '@/lib/recorrentes'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const access = await getStatusPlano()
    if (!access?.acesso_ativo || (access.plano !== 'pro' && access.plano !== 'super')) {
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
      id?: string
      data?: string
      natureza?: 'negocio' | 'pessoal'
      carteira_id?: string | null
      categoria?: string | null
    } | null
    const id = body?.id
    const dataLanc = (body?.data && /^\d{4}-\d{2}-\d{2}$/.test(body.data)) ? body.data : (await getHojeUsuario())
    const natureza = body?.natureza === 'pessoal' ? 'pessoal' : 'negocio'
    const carteiraId = (body?.carteira_id ?? '').toString().trim() || null
    const categoria = (body?.categoria ?? '').toString().trim().slice(0, 80) || null

    if (!id) {
      return NextResponse.json({ error: 'ID do lançamento não informado.' }, { status: 400 })
    }

    if (carteiraId) {
      const { data: carteira } = await supabase
        .from('carteiras')
        .select('id')
        .eq('id', carteiraId)
        .eq('tenant_id', profile.tenant_id)
        .maybeSingle()
      if (!carteira) {
        return NextResponse.json({ error: 'Carteira inválida.' }, { status: 400 })
      }
    }

    const { data: rec, error: recErr } = await supabase
      .from('recurring')
      .select('*')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .maybeSingle()

    if (recErr || !rec) {
      return NextResponse.json({ error: 'Lançamento não encontrado.' }, { status: 404 })
    }

    if (!rec.ativo) {
      return NextResponse.json({ error: 'Este lançamento está inativo/concluído.' }, { status: 400 })
    }

    const frequencia = rec.frequencia ?? 'mensal'
    const totalParcelas = rec.total_parcelas ?? (frequencia === 'unico' ? 1 : null)
    const parcelasPagas = rec.parcelas_pagas ?? 0

    if (frequencia === 'parcelado' && totalParcelas && parcelasPagas >= totalParcelas) {
      return NextResponse.json({ error: 'Este parcelamento já foi concluído.' }, { status: 400 })
    }

    const valor = Number(rec.valor)
    if (!Number.isFinite(valor) || valor <= 0) {
      return NextResponse.json({ error: 'Valor inválido no lançamento.' }, { status: 400 })
    }

    const { data: tx, error: txErr } = await supabase
      .from('transactions')
      .insert({
        tenant_id: profile.tenant_id,
        tipo: rec.tipo,
        valor,
        descricao: rec.descricao,
        natureza,
        categoria,
        carteira_id: carteiraId,
        data: dataLanc,
        recurring_id: rec.id,
      })
      .select('id')
      .single()

    if (txErr || !tx) {
      console.error('Erro ao registrar recorrente como transação:', txErr)
      return NextResponse.json({ error: 'Erro ao registrar no histórico.' }, { status: 500 })
    }

    const updates: Record<string, any> = { natureza }
    if (frequencia === 'unico') {
      updates.parcelas_pagas = 1
      updates.ativo = false
    } else if (frequencia === 'parcelado') {
      const novasPagas = parcelasPagas + 1
      updates.parcelas_pagas = novasPagas
      if (totalParcelas && novasPagas >= totalParcelas) {
        updates.ativo = false
      }
    } else {
      // mensal: cada baixa quita a competência pendente e avança o próximo vencimento
      const base = rec.proximo_vencimento
        ? String(rec.proximo_vencimento).slice(0, 10)
        : proximaOcorrenciaMensal(rec.dia_do_mes ?? 1, (await getHojeUsuario()))
      updates.proximo_vencimento = addMonthsClamped(base, 1)
    }

    if (Object.keys(updates).length > 0) {
      const { error: upErr } = await supabase
        .from('recurring')
        .update(updates)
        .eq('id', rec.id)
        .eq('tenant_id', profile.tenant_id)

      if (upErr) {
        console.error('Transação criada, mas falhou ao atualizar recorrente:', upErr)
        return NextResponse.json({
          ok: true,
          transaction_id: tx.id,
          aviso: 'Lançamento registrado, mas não foi possível atualizar o status do recorrente.',
        })
      }
    }

    return NextResponse.json({ ok: true, transaction_id: tx.id, frequencia, ...updates })
  } catch (error) {
    console.error('Erro ao registrar recorrente:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
