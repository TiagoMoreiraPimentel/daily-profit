import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { normalizeLocalidade } from '@/lib/localidade'
import { fusoValido } from '@/lib/date'
import { normalizarAtividadeMei, normalizarPct } from '@/lib/impostos'

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }

    const { nome_negocio, tipo, idioma, fuso, reserva_pct, mei_atividade, imposto_pago, acesso, telefone } = await request.json() as {
      nome_negocio?: string
      tipo?: string
      idioma?: string
      fuso?: string
      reserva_pct?: number
      mei_atividade?: string
      imposto_pago?: { chave?: string; pago?: boolean }
      acesso?: boolean
      telefone?: string
    }

    if (nome_negocio !== undefined && !nome_negocio?.trim()) {
      return NextResponse.json(
        { error: 'Nome do negócio é obrigatório' },
        { status: 400 }
      )
    }

    const tiposValidos = ['autonomo', 'mei', 'informal', 'outro']
    if (tipo && !tiposValidos.includes(tipo)) {
      return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
    }

    const updates: Record<string, any> = {}
    if (nome_negocio !== undefined) updates.nome_negocio = nome_negocio.trim()
    if (tipo) updates.tipo = tipo

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase
        .from('tenants')
        .update(updates)
        .eq('id', profile.tenant_id)

      if (error) {
        console.error('Erro ao atualizar perfil:', error)
        return NextResponse.json({ error: 'Erro ao salvar' }, { status: 500 })
      }
    }

    const metadata: Record<string, unknown> = {}
    if (idioma !== undefined) {
      metadata.idioma = idioma === 'en' ? 'en' : 'pt-BR'
    }
    // Fuso do aparelho: grava para contas antigas que não têm (ou quando o usuário muda de fuso).
    const fusoOk = fusoValido(fuso)
    if (fusoOk && fusoOk !== user.user_metadata?.fuso) {
      metadata.fuso = fusoOk
    }
    // Impostos (reserva EUA / MEI BR): guardados no perfil, sem tabela nova.
    if (reserva_pct !== undefined) {
      const pct = normalizarPct(reserva_pct)
      if (pct === null) return NextResponse.json({ error: 'Percentual inválido' }, { status: 400 })
      metadata.reserva_pct = pct
    }
    if (mei_atividade !== undefined) metadata.mei_atividade = normalizarAtividadeMei(mei_atividade)
    if (imposto_pago?.chave && /^(\d{4}-Q[1-4]|das-\d{4}-\d{2})$/.test(imposto_pago.chave)) {
      const atuais = (user.user_metadata?.impostos_pagos ?? {}) as Record<string, boolean>
      const novos = { ...atuais, [imposto_pago.chave]: !!imposto_pago.pago }
      // Guarda só os 12 mais recentes para não inchar o perfil.
      metadata.impostos_pagos = Object.fromEntries(Object.entries(novos).sort().slice(-12))
    }

    // SOX 22/12: último acesso ao app (o app manda uma vez por dia). O login do Supabase só registra
    // quando a pessoa digita a senha, e no celular ela fica logada por semanas.
    if (acesso === true) metadata.ultimo_acesso = new Date().toISOString()

    if (telefone !== undefined) {
      const digitos = telefone.replace(/\D/g, '')
      if (digitos.length < 10 || digitos.length > 15) {
        return NextResponse.json({ error: 'Telefone inválido' }, { status: 400 })
      }
      metadata.telefone = digitos
    }

    if (Object.keys(metadata).length > 0) {
      const { error } = await supabase.auth.updateUser({ data: metadata })
      if (error) {
        console.error('Erro ao atualizar preferências do perfil:', error)
        return NextResponse.json({ error: 'Erro ao salvar preferências' }, { status: 500 })
      }
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('users')
      .select('tenant_id, tenants(nome_negocio, tipo)')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }

    const tenant = profile.tenants as
      | { nome_negocio?: string; tipo?: string }
      | null

    return NextResponse.json({
      nome_negocio: tenant?.nome_negocio ?? '',
      tipo: tenant?.tipo ?? 'autonomo',
      localidade: normalizeLocalidade(user.user_metadata?.localidade),
      idioma:
        user.user_metadata?.idioma === 'en' || user.user_metadata?.idioma === 'pt-BR'
          ? user.user_metadata.idioma
          : null,
      fuso: fusoValido(user.user_metadata?.fuso),
      telefone: user.user_metadata?.telefone ?? null,
      email: user.email,
    })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}