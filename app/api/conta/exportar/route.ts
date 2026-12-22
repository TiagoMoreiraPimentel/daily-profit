import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

// "Baixar meus dados": tudo o que é da conta, em JSON (pedido de portabilidade da LGPD / CCPA).
const TABELAS = ['transactions', 'carteiras', 'categorias', 'recurring', 'metas', 'meta_aportes', 'transferencias', 'cartoes'] as const

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const { data: perfil } = await supabase
    .from('users')
    .select('tenant_id, nome, email, tenants(nome_negocio, tipo, plano, criado_em)')
    .eq('id', user.id)
    .single()
  if (!perfil?.tenant_id) return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })

  const dados: Record<string, unknown[]> = {}
  for (const t of TABELAS) {
    const linhas: unknown[] = []
    for (let de = 0; de < 100000; de += 1000) {
      const { data, error } = await supabase.from(t).select('*').eq('tenant_id', perfil.tenant_id).range(de, de + 999)
      if (error) break // tabela sem tenant_id ou sem acesso: segue com as outras
      linhas.push(...(data ?? []))
      if (!data || data.length < 1000) break
    }
    dados[t] = linhas
  }

  const corpo = {
    exportado_em: new Date().toISOString(),
    conta: { email: user.email, nome: perfil.nome, negocio: perfil.tenants, preferencias: user.user_metadata },
    ...dados,
  }
  return new NextResponse(JSON.stringify(corpo, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="daily-profit-dados-${new Date().toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  })
}
