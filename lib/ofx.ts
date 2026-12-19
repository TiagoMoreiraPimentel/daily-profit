import { type Localidade } from './localidade'

export type OfxTransacao = {
  external_id: string | null
  data: string // YYYY-MM-DD
  valor: number
  tipo: 'entrada' | 'saida'
  descricao: string
  categoria?: string | null
}

function parseOfxDate(raw: string | undefined): string | null {
  if (!raw) return null
  const m = raw.match(/(\d{4})(\d{2})(\d{2})/)
  if (!m) return null
  const [, y, mo, d] = m
  const iso = `${y}-${mo}-${d}`
  const dt = new Date(`${iso}T00:00:00Z`)
  if (Number.isNaN(dt.getTime())) return null
  if (dt.toISOString().slice(0, 10) !== iso) return null
  return iso
}

function finishOfxAmount(s: string): number | null {
  if (!s || s === '-' || s === '+') return null
  const n = Number(s)
  if (!Number.isFinite(n) || n === 0) return null
  return Math.round(n * 100) / 100
}

/** Valores OFX em localidade EUA: separador de milhar `,`, decimal `.`. */
export function parseOfxAmountEUA(raw: string | undefined): number | null {
  if (!raw) return null
  let s = raw.trim().replace(/\s+/g, '').replace(/[$]/g, '')
  if (!s) return null

  const negative = s.startsWith('-') || /^\(.*\)$/.test(s)
  const positive = s.startsWith('+')
  s = s.replace(/^[+-]/, '').replace(/^\((.*)\)$/, '$1')

  const hasComma = s.includes(',')
  const hasDot = s.includes('.')
  if (hasComma && hasDot) {
    if (s.lastIndexOf('.') > s.lastIndexOf(',')) {
      // US: 1,234.56
      s = s.replace(/,/g, '')
    } else {
      // Tolera extratos com separador decimal `,` e milhar `.`.
      s = s.replace(/\./g, '').replace(',', '.')
    }
  } else if (hasComma) {
    // US: 1,234 ou 1,234,567; não trata vírgula como decimal.
    s = s.replace(/,/g, '')
  }

  s = s.replace(/[^0-9.\-+]/g, '')
  const result = finishOfxAmount((negative ? '-' : positive ? '+' : '') + s)
  return result === null ? null : result
}

function parseOfxAmount(raw: string | undefined): number | null {
  if (!raw) return null
  let s = raw.trim().replace(/\s+/g, '')
  if (!s) return null

  const hasComma = s.includes(',')
  const hasDot = s.includes('.')
  if (hasComma && hasDot) {
    // assume formato BR: 1.234,56
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (hasComma) {
    s = s.replace(',', '.')
  }
  // remove qualquer caractere não numérico além de sinal e ponto
  s = s.replace(/[^0-9.\-+]/g, '')
  if (!s || s === '-' || s === '+') return null
  const n = Number(s)
  if (!Number.isFinite(n) || n === 0) return null
  return Math.round(n * 100) / 100
}

function stripTags(text: string): string {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function getTag(block: string, tag: string): string | undefined {
  // XML: <TAG>value</TAG>  | SGML: <TAG>value (até próxima tag/linha)
  const re = new RegExp(`<${tag}[^>]*>\\s*([^<\\r\\n]*)`, 'i')
  const m = block.match(re)
  if (m && m[1] !== undefined) {
    const value = stripTags(m[1]).trim()
    if (value) return value
  }
  // valor na linha seguinte (raro)
  const re2 = new RegExp(`<${tag}[^>]*>\\s*\\r?\\n\\s*([^<\\r\\n]+)`, 'i')
  const m2 = block.match(re2)
  if (m2 && m2[1] !== undefined) {
    const value = stripTags(m2[1]).trim()
    if (value) return value
  }
  return undefined
}

function hashFallback(parts: string[]): string {
  let h = 5381
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) {
      h = ((h << 5) + h) ^ part.charCodeAt(i)
    }
  }
  return `ofx_${(h >>> 0).toString(16)}`
}

/** Junta os campos descritivos do OFX sem repetir o mesmo texto. */
function montarDescricao(...partes: Array<string | undefined>): string {
  const vistas: string[] = []
  for (const parte of partes) {
    const valor = (parte ?? '').trim()
    if (!valor) continue
    const normalizado = valor.toLowerCase()
    if (vistas.some((v) => v.toLowerCase() === normalizado)) continue
    if (vistas.some((v) => v.toLowerCase().includes(normalizado))) continue
    vistas.push(valor)
  }
  return vistas.join(' · ')
}

function decodeOfxText(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)

  // UTF-16 BOM
  if (bytes.length >= 2) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) {
      return new TextDecoder('utf-16le').decode(bytes)
    }
    if (bytes[0] === 0xfe && bytes[1] === 0xff) {
      try { return new TextDecoder('utf-16be').decode(bytes) } catch { return new TextDecoder('utf-16le').decode(bytes) }
    }
  }

  // Se declarar charset 1252/latin1, prefere windows-1252
  const headAscii = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 500)).toLowerCase()
  const declares1252 =
    /charset\s*=\s*(1252|windows-1252|iso-8859-1|latin1|iso8859-1)/i.test(headAscii) ||
    /charset\s*:\s*(1252|windows-1252|iso-8859-1|latin1|iso8859-1|1)\b/i.test(headAscii)

  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
  if (declares1252) {
    try { return new TextDecoder('windows-1252').decode(bytes) } catch { return utf8 }
  }
  // Heurística: se houver caracteres quebrados/mojibake, tenta windows-1252
  const replacementCount = (utf8.match(/\uFFFD/g) || []).length
  const mojibakeCount = (utf8.match(/[\u00C3\u00C2]/g) || []).length
  if (replacementCount > 0 || mojibakeCount > 2) {
    try {
      const w = new TextDecoder('windows-1252').decode(bytes)
      const wBad = (w.match(/\uFFFD/g) || []).length
      if (wBad <= replacementCount) return w
    } catch {}
  }
  return utf8
}

export async function readOfxFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer()
  return decodeOfxText(buf)
}

function parseBlock(block: string, localidade: Localidade = 'BR'): OfxTransacao | null {
  const dtPosted = getTag(block, 'DTPOSTED')
  const trnAmt = getTag(block, 'TRNAMT')
  const trnType = (getTag(block, 'TRNTYPE') ?? '').toUpperCase()
  const fitId = getTag(block, 'FITID')
  const name = getTag(block, 'NAME')
  const memo = getTag(block, 'MEMO')
  const checkNum = getTag(block, 'CHECKNUM')
  const refNum = getTag(block, 'REFNUM')

  const data = parseOfxDate(dtPosted)
  const valorNum = localidade === 'EUA' ? parseOfxAmountEUA(trnAmt) : parseOfxAmount(trnAmt)
  if (!data || valorNum === null) return null

  // O sinal de TRNAMT é a fonte principal. TRNTYPE só desempata tipos
  // claramente de débito quando o banco manda tudo positivo.
  // XFER/CREDIT_CARD são ambíguos (PIX recebido também é XFER), então ficam de fora.
  const tiposSaida = ['DEBIT', 'CHECK', 'PAYMENT', 'FEE', 'SRVCHG', 'ATM', 'POS', 'DIRECTDEBIT']
  const tipo: 'entrada' | 'saida' =
    valorNum < 0 || (valorNum > 0 && tiposSaida.includes(trnType)) ? 'saida' : 'entrada'
  const valor = Math.abs(valorNum)

  // Descrição rica: nome do favorecido + memo do banco + nº do cheque/referência.
  const descricaoLegada = (memo || name || checkNum || refNum || 'Transação importada (OFX)').trim()
  const descricao =
    (montarDescricao(name, memo, checkNum, refNum) || descricaoLegada).slice(0, 200)

  const fit = (fitId || checkNum || refNum || '').trim()
  const external_id = fit
    ? `ofx_${fit.slice(0, 120)}`
    : hashFallback([data, String(valorNum), descricaoLegada, tipo])

  return { external_id, data, valor, tipo, descricao, categoria: null }
}

/** Parser separado para extratos OFX americanos (USD, separadores `1,234.56`, `MM/DD` não é usado). */
export function parseOfxEUA(content: string): OfxTransacao[] {
  return parseOfx(content, 'EUA')
}

export function parseOfx(content: string, localidade: Localidade = 'BR'): OfxTransacao[] {
  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n')

  // Divide por abertura de STMTTRN (mais tolerante que regex de bloco completo)
  const parts = normalized.split(/<STMTTRN\b[^>]*>/i)
  const blocks = parts.slice(1).map((p) => p.split(/<\/STMTTRN>|<\/BANKTRANLIST>|<\/CCSTMTRS>|<\/STMTRS>/i)[0])

  const result: OfxTransacao[] = []

  for (const block of blocks) {
    const item = parseBlock(block, localidade)
    if (item) result.push(item)
  }

  // fallback 1: alguns OFX usam formato diferente; tenta capturar pares DTPOSTED/TRNAMT soltos
  if (result.length === 0) {
    const re = /<DTPOSTED[^>]*>\s*([^<\r\n]+)[\s\S]*?<TRNAMT[^>]*>\s*([^<\r\n]+)/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(normalized))) {
      const data = parseOfxDate(m[1])
      const valorNum = localidade === 'EUA' ? parseOfxAmountEUA(m[2]) : parseOfxAmount(m[2])
      if (!data || valorNum === null) continue
      const tipo: 'entrada' | 'saida' = valorNum < 0 ? 'saida' : 'entrada'
      const valor = Math.abs(valorNum)
      const descricao = 'Transação importada (OFX)'
      result.push({
        external_id: hashFallback([data, String(valorNum), String(result.length), descricao]),
        data,
        valor,
        tipo,
        descricao,
        categoria: null,
      })
    }
  }

  // fallback 2: parser linha a linha (SGML sem blocos claros)
  if (result.length === 0) {
    const lines = normalized.split('\n')
    let current: Record<string, string> = {}
    const flush = () => {
      if (current.DTPOSTED && current.TRNAMT) {
        const fake = Object.entries(current).map(([k, v]) => `<${k}>${v}`).join('\n')
        const item = parseBlock(fake, localidade)
        if (item) result.push(item)
      }
      current = {}
    }
    for (const line of lines) {
      const tagMatch = line.match(/<([A-Z0-9.]+)[^>]*>\s*(.*)$/i)
      if (!tagMatch) continue
      const tag = tagMatch[1].toUpperCase()
      const value = tagMatch[2].replace(/<[^>]*>/g, '').trim()
      if (tag === 'STMTTRN') {
        if (Object.keys(current).length) flush()
        current = {}
        continue
      }
      if (tag === '/STMTTRN') {
        flush()
        continue
      }
      if (['DTPOSTED', 'TRNAMT', 'TRNTYPE', 'FITID', 'NAME', 'MEMO', 'CHECKNUM', 'REFNUM'].includes(tag)) {
        if (tag === 'DTPOSTED' && current.DTPOSTED && current.TRNAMT) {
          // novo lançamento sem fechar o anterior
          flush()
        }
        current[tag] = value
      }
    }
    flush()
  }

  const seen = new Set<string>()
  return result.filter((t) => {
    const key = t.external_id ?? `${t.data}|${t.tipo}|${t.valor}|${t.descricao}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
