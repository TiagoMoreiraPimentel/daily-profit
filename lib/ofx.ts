export type OfxTransacao = {
  external_id: string | null
  data: string // YYYY-MM-DD
  valor: number
  tipo: 'entrada' | 'saida'
  descricao: string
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
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)(?=<[A-Z0-9.]+[^>]*>|$)`, 'i')
  const m = block.match(re)
  if (!m) return undefined
  const value = stripTags(m[1]).trim()
  return value || undefined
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

export function parseOfx(content: string): OfxTransacao[] {
  const normalized = content.replace(/\r\n/g, '\n')
  const blocks = normalized.match(/<STMTTRN>[\s\S]*?(?=<STMTTRN>|<\/STMTTRN>|<\/BANKTRANLIST>|$)/gi) ?? []

  const result: OfxTransacao[] = []

  for (const rawBlock of blocks) {
    const block = rawBlock.replace(/<\/STMTTRN>/i, '')
    const dtPosted = getTag(block, 'DTPOSTED')
    const trnAmt = getTag(block, 'TRNAMT')
    const fitId = getTag(block, 'FITID')
    const name = getTag(block, 'NAME')
    const memo = getTag(block, 'MEMO')

    const data = parseOfxDate(dtPosted)
    const valorNum = parseOfxAmount(trnAmt)
    if (!data || valorNum === null) continue

    const tipo: 'entrada' | 'saida' = valorNum < 0 ? 'saida' : 'entrada'
    const valor = Math.abs(valorNum)
    const descricao = (memo || name || 'Transacao importada (OFX)').slice(0, 200)

    const external_id = fitId
      ? `ofx_${fitId.slice(0, 120)}`
      : hashFallback([data, String(valorNum), descricao, tipo])

    result.push({ external_id, data, valor, tipo, descricao })
  }

  const seen = new Set<string>()
  return result.filter((t) => {
    const key = t.external_id ?? `${t.data}|${t.tipo}|${t.valor}|${t.descricao}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
