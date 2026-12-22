// Filtros da tela /lancamentos, usados também na exportação CSV (mesmo recorte nas duas).

export type FiltroLancamentos = {
  q: string
  de: string
  ate: string
  tipo: '' | 'entrada' | 'saida'
  natureza: '' | 'negocio' | 'pessoal'
  categoria: string
  carteira: string
}

const ISO = /^\d{4}-\d{2}-\d{2}$/

type Params = Record<string, string | string[] | undefined> | URLSearchParams

function ler(p: Params, k: string): string {
  const v = p instanceof URLSearchParams ? p.get(k) : p[k]
  return (Array.isArray(v) ? v[0] : v ?? '').toString().trim()
}

export function lerFiltro(p: Params): FiltroLancamentos {
  const tipo = ler(p, 'tipo')
  const natureza = ler(p, 'natureza')
  return {
    // Vírgula e parênteses quebram o filtro `or` do PostgREST: ficam de fora da busca.
    q: ler(p, 'q').replace(/[,()%*\\]/g, ' ').slice(0, 80).trim(),
    de: ISO.test(ler(p, 'de')) ? ler(p, 'de') : '',
    ate: ISO.test(ler(p, 'ate')) ? ler(p, 'ate') : '',
    tipo: tipo === 'entrada' || tipo === 'saida' ? tipo : '',
    natureza: natureza === 'negocio' || natureza === 'pessoal' ? natureza : '',
    categoria: ler(p, 'categoria').slice(0, 80),
    carteira: ler(p, 'carteira').slice(0, 64),
  }
}

export function filtroParaQuery(f: FiltroLancamentos): string {
  const u = new URLSearchParams()
  for (const [k, v] of Object.entries(f)) if (v) u.set(k, v)
  return u.toString()
}

// Tipo mínimo do construtor de consulta do supabase-js que usamos aqui.
type Consulta<T> = {
  eq(col: string, v: string): T
  gte(col: string, v: string): T
  lte(col: string, v: string): T
  or(f: string): T
}

export function aplicarFiltro<T extends Consulta<T>>(query: T, f: FiltroLancamentos): T {
  let q = query
  if (f.q) q = q.or(`descricao.ilike.*${f.q}*,categoria.ilike.*${f.q}*`)
  if (f.de) q = q.gte('data', f.de)
  if (f.ate) q = q.lte('data', f.ate)
  if (f.tipo) q = q.eq('tipo', f.tipo)
  if (f.natureza) q = q.eq('natureza', f.natureza)
  if (f.categoria) q = q.eq('categoria', f.categoria)
  if (f.carteira) q = q.eq('carteira_id', f.carteira)
  return q
}
