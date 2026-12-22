// Leitura de extrato bancário em CSV: separador, cabeçalho, datas e valores nos formatos BR e EUA.
// O usuário confirma o mapeamento das colunas na tela; aqui só adivinhamos o ponto de partida.
import type { Localidade } from './localidade'
import type { OfxTransacao } from './ofx'

export type CsvTabela = { cabecalho: string[]; linhas: string[][] }

export type CsvMapeamento = {
  data: number
  descricao: number
  /** Coluna única com valor positivo/negativo. -1 quando o banco separa débito e crédito. */
  valor: number
  debito: number
  credito: number
  /** Formato das datas no arquivo. */
  formatoData: 'iso' | 'dmy' | 'mdy'
  /** Alguns bancos mostram gasto como positivo; aí invertemos o sinal. */
  inverterSinal: boolean
}

function detectarSeparador(texto: string): string {
  const amostra = texto.split(/\r?\n/).slice(0, 5).join('\n')
  const conta = (c: string) => (amostra.match(new RegExp(c === '\t' ? '\t' : `\\${c}`, 'g')) ?? []).length
  const opcoes = [',', ';', '\t', '|'].map((c) => [c, conta(c)] as const).sort((a, b) => b[1] - a[1])
  return opcoes[0][1] > 0 ? opcoes[0][0] : ','
}

/** CSV com aspas (RFC 4180), aceitando vírgula, ponto e vírgula, tab ou barra vertical. */
export function lerCsv(texto: string): CsvTabela {
  const sep = detectarSeparador(texto)
  const linhas: string[][] = []
  let campo = ''
  let linha: string[] = []
  let aspas = false
  const t = texto.replace(/^\uFEFF/, '')
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (aspas) {
      if (ch === '"' && t[i + 1] === '"') { campo += '"'; i++ }
      else if (ch === '"') aspas = false
      else campo += ch
      continue
    }
    if (ch === '"') aspas = true
    else if (ch === sep) { linha.push(campo.trim()); campo = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[i + 1] === '\n') i++
      linha.push(campo.trim()); campo = ''
      if (linha.some((c) => c !== '')) linhas.push(linha)
      linha = []
    } else campo += ch
  }
  linha.push(campo.trim())
  if (linha.some((c) => c !== '')) linhas.push(linha)

  // Cabeçalho = primeira linha sem nenhuma data nem valor.
  const pareceDado = (l: string[]) => l.some((c) => paraISO(c, 'iso') || paraISO(c, 'dmy') || paraISO(c, 'mdy'))
  const temCabecalho = linhas.length > 1 && !pareceDado(linhas[0])
  const cabecalho = temCabecalho ? linhas[0] : linhas[0]?.map((_, i) => `Coluna ${i + 1}`) ?? []
  return { cabecalho, linhas: temCabecalho ? linhas.slice(1) : linhas }
}

export function paraISO(raw: string, formato: CsvMapeamento['formatoData']): string | null {
  const s = (raw ?? '').trim()
  let y: number, m: number, d: number
  let r = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (r && formato === 'iso') { y = +r[1]; m = +r[2]; d = +r[3] }
  else {
    r = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/)
    if (!r || formato === 'iso') return null
    const ano = r[3].length === 2 ? 2000 + +r[3] : +r[3]
    if (formato === 'dmy') { d = +r[1]; m = +r[2] } else { m = +r[1]; d = +r[2] }
    y = ano
  }
  const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const dt = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === iso ? iso : null
}

/** "1.234,56" (BR), "1,234.56" (EUA), "(12.00)", "-R$ 10", "$5" -> número com sinal. */
export function paraNumero(raw: string): number | null {
  let s = (raw ?? '').trim()
  if (!s) return null
  let negativo = false
  if (/^\(.*\)$/.test(s)) { negativo = true; s = s.slice(1, -1) }
  if (s.includes('-')) negativo = true
  s = s.replace(/[^\d.,]/g, '')
  if (!s) return null
  const ultimoPonto = s.lastIndexOf('.')
  const ultimaVirgula = s.lastIndexOf(',')
  if (ultimaVirgula > ultimoPonto) s = s.replace(/\./g, '').replace(',', '.')
  else s = s.replace(/,/g, '')
  const n = Number(s)
  if (!Number.isFinite(n)) return null
  return negativo ? -n : n
}

const achar = (cab: string[], re: RegExp) => cab.findIndex((c) => re.test(c.toLowerCase()))

/** Primeiro palpite do mapeamento, pelo nome das colunas e pelo conteúdo. */
export function adivinharMapeamento(tab: CsvTabela, localidade: Localidade): CsvMapeamento {
  const cab = tab.cabecalho
  let data = achar(cab, /(^|\b)(data|date|posted|transaction date|dt)/)
  const descricao = achar(cab, /(descri|hist[oó]rico|memo|payee|name|lan[cç]amento|details|description)/)
  const debito = achar(cab, /(d[eé]bito|debit|withdrawal|sa[ií]da)/)
  const credito = achar(cab, /(cr[eé]dito|credit|deposit|entrada)/)
  let valor = achar(cab, /(valor|amount|quantia|value)/)

  const amostra = tab.linhas.slice(0, 30)
  if (data < 0) data = cab.findIndex((_, i) => amostra.some((l) => /\d{1,4}[-/.]\d{1,2}[-/.]\d{2,4}/.test(l[i] ?? '')))
  if (valor < 0 && (debito < 0 || credito < 0)) {
    valor = cab.findIndex((_, i) => i !== data && amostra.length > 0 && amostra.every((l) => !l[i] || paraNumero(l[i]) !== null))
  }

  // Formato da data: se algum primeiro número passa de 12, é dia/mês; se o segundo passa, é mês/dia.
  let formatoData: CsvMapeamento['formatoData'] = localidade === 'EUA' ? 'mdy' : 'dmy'
  const datas = amostra.map((l) => l[data] ?? '')
  if (datas.some((s) => /^\d{4}[-/.]/.test(s))) formatoData = 'iso'
  else if (datas.some((s) => Number(s.split(/[-/.]/)[0]) > 12)) formatoData = 'dmy'
  else if (datas.some((s) => Number(s.split(/[-/.]/)[1]) > 12)) formatoData = 'mdy'

  const separado = valor < 0 && debito >= 0 && credito >= 0
  return {
    data,
    descricao: descricao >= 0 ? descricao : cab.findIndex((_, i) => i !== data && i !== valor),
    valor: separado ? -1 : valor,
    debito: separado ? debito : -1,
    credito: separado ? credito : -1,
    formatoData,
    inverterSinal: false,
  }
}

function hash(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0
  return h.toString(36)
}

/** Converte as linhas em transações. Linhas sem data ou valor válidos são contadas como ignoradas. */
export function csvParaTransacoes(tab: CsvTabela, map: CsvMapeamento): { itens: OfxTransacao[]; ignoradas: number } {
  const itens: OfxTransacao[] = []
  const vistos = new Map<string, number>()
  let ignoradas = 0
  for (const l of tab.linhas) {
    const data = paraISO(l[map.data] ?? '', map.formatoData)
    let valor: number | null = null
    if (map.valor >= 0) valor = paraNumero(l[map.valor] ?? '')
    else {
      const deb = paraNumero(l[map.debito] ?? '')
      const cred = paraNumero(l[map.credito] ?? '')
      if (cred) valor = Math.abs(cred)
      else if (deb) valor = -Math.abs(deb)
    }
    if (!data || valor === null || valor === 0) { ignoradas++; continue }
    if (map.inverterSinal) valor = -valor
    const descricao = (l[map.descricao] ?? '').trim().slice(0, 200) || 'Lançamento importado (CSV)'
    // ID estável para não importar a mesma linha duas vezes (mesmo arquivo baixado de novo).
    const base = `${data}|${valor.toFixed(2)}|${descricao.toLowerCase()}`
    const n = (vistos.get(base) ?? 0) + 1
    vistos.set(base, n)
    itens.push({
      external_id: `csv:${hash(base)}:${n}`,
      data,
      valor: Math.round(Math.abs(valor) * 100) / 100,
      tipo: valor > 0 ? 'entrada' : 'saida',
      descricao,
    })
  }
  return { itens, ignoradas }
}

export async function lerArquivoTexto(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  const utf8 = new TextDecoder('utf-8').decode(buf)
  // Banco brasileiro costuma exportar em Latin-1: sem caractere inválido, fica o UTF-8.
  return utf8.includes('\uFFFD') ? new TextDecoder('iso-8859-1').decode(buf) : utf8
}
