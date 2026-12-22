import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { getStatusPlano } from '@/lib/plano'
import { getLocale, getLocalidade } from '@/lib/i18n-server'
import { aplicarFiltro, lerFiltro } from '@/lib/filtro-lancamentos'

/**
 * Exporta os lançamentos linha a linha em CSV, com os mesmos filtros da tela /lancamentos.
 * Números vão como números (sem símbolo de moeda): EUA usa vírgula como separador e ponto decimal;
 * BR usa ponto e vírgula e vírgula decimal, que é o que o Excel em português abre direto.
 */
export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })

  const status = await getStatusPlano()
  if (!status?.acesso_ativo) return NextResponse.json({ error: 'Assinatura inativa' }, { status: 403 })

  const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
  if (!profile?.tenant_id) return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })

  const [localidade, locale] = await Promise.all([getLocalidade(), getLocale()])
  const en = locale === 'en' || localidade === 'EUA'
  const sep = localidade === 'EUA' ? ',' : ';'
  const filtro = lerFiltro(new URL(request.url).searchParams)

  const { data: carteiras } = await supabase.from('carteiras').select('id, nome').eq('tenant_id', profile.tenant_id)
  const nomeCarteira = Object.fromEntries(((carteiras ?? []) as Array<{ id: string; nome: string }>).map((c) => [c.id, c.nome]))

  // Pagina de 1000 em 1000 (limite padrão do Supabase por consulta).
  const linhas: any[] = []
  for (let de = 0; de < 50000; de += 1000) {
    let q = supabase
      .from('transactions')
      .select('data, tipo, valor, descricao, natureza, categoria, carteira_id')
      .eq('tenant_id', profile.tenant_id)
    q = aplicarFiltro(q, filtro)
    const { data, error } = await q.order('data', { ascending: true }).range(de, de + 999)
    if (error) return NextResponse.json({ error: 'Erro ao exportar' }, { status: 500 })
    linhas.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }

  const campo = (v: string) => (/[",;\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const numero = (n: number) => {
    const s = n.toFixed(2)
    return localidade === 'EUA' ? s : s.replace('.', ',')
  }
  const cab = en
    ? ['Date', 'Description', 'Category', 'Business/Personal', 'Type', 'Amount', 'Wallet']
    : ['Data', 'Descrição', 'Categoria', 'Negócio/Pessoal', 'Tipo', 'Valor', 'Carteira']
  const rotulo = {
    negocio: en ? 'Business' : 'Negócio',
    pessoal: en ? 'Personal' : 'Pessoal',
    entrada: en ? 'Income' : 'Entrada',
    saida: en ? 'Expense' : 'Saída',
  } as Record<string, string>

  const corpo = [cab.join(sep)]
  for (const t of linhas) {
    const valor = Number(t.valor) * (t.tipo === 'saida' ? -1 : 1)
    corpo.push(
      [
        t.data, // ISO: o Excel reconhece como data nos dois idiomas
        campo(t.descricao ?? ''),
        campo(t.categoria ?? ''),
        rotulo[t.natureza] ?? '',
        rotulo[t.tipo] ?? '',
        numero(valor),
        campo((t.carteira_id && nomeCarteira[t.carteira_id]) || ''),
      ].join(sep)
    )
  }

  const nome = `daily-profit-${en ? 'transactions' : 'lancamentos'}-${new Date().toISOString().slice(0, 10)}.csv`
  // BOM para o Excel abrir acentos corretamente.
  return new NextResponse('\uFEFF' + corpo.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nome}"`,
      'Cache-Control': 'no-store',
    },
  })
}
