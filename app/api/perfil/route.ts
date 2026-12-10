import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { normalizeLocalidade } from '@/lib/localidade'
import { localizarCategoriasPadrao } from '@/lib/categorias-localidade'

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

    const { nome_negocio, tipo, localidade, idioma } = await request.json() as {
      nome_negocio?: string
      tipo?: string
      localidade?: string
      idioma?: string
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

    const metadata: Record<string, string> = {}
    if (localidade !== undefined) {
      metadata.localidade = normalizeLocalidade(localidade)
    }
    if (idioma !== undefined) {
      metadata.idioma = idioma === 'en' ? 'en' : 'pt-BR'
    }

    if (Object.keys(metadata).length > 0) {
      const { error } = await supabase.auth.updateUser({ data: metadata })
      if (error) {
        console.error('Erro ao atualizar preferências do perfil:', error)
        return NextResponse.json({ error: 'Erro ao salvar preferências' }, { status: 500 })
      }
    }

    // Ao trocar a localidade, mantém as categorias padrão no idioma escolhido.
    if (localidade !== undefined) {
      await localizarCategoriasPadrao(
        supabase,
        profile.tenant_id,
        normalizeLocalidade(localidade)
      )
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
      email: user.email,
    })
  } catch (error) {
    console.error('Erro inesperado:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}