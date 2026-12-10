export type Localidade = 'BR' | 'EUA'

export const LOCALIDADES: Array<{ value: Localidade; label: string }> = [
  { value: 'BR', label: 'Brasil (BR)' },
  { value: 'EUA', label: 'Estados Unidos (EUA)' },
]

export const DEFAULT_LOCALIDADE: Localidade = 'BR'

export function normalizeLocalidade(value: unknown): Localidade {
  if (typeof value !== 'string') return DEFAULT_LOCALIDADE
  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, '_')
  if (normalized === 'BR' || normalized === 'BRASIL' || normalized === 'BRAZIL') return 'BR'
  if (
    normalized === 'EUA' ||
    normalized === 'US' ||
    normalized === 'USA' ||
    normalized === 'UNITED_STATES' ||
    normalized === 'ESTADOS_UNIDOS'
  ) {
    return 'EUA'
  }
  return DEFAULT_LOCALIDADE
}

export function getCurrency(localidade: Localidade): 'BRL' | 'USD' {
  return localidade === 'EUA' ? 'USD' : 'BRL'
}

export function getIntlLocale(localidade: Localidade, appLocale: 'pt-BR' | 'en' = 'pt-BR'): string {
  if (localidade === 'EUA') return 'en-US'
  return appLocale === 'en' ? 'en-US' : 'pt-BR'
}

export function getTimeZone(localidade: Localidade): string {
  return localidade === 'EUA' ? 'America/New_York' : 'America/Sao_Paulo'
}

export function formatMoneyUSD(value: number, options: Intl.NumberFormatOptions = {}): string {
  const safe = Number.isFinite(value) ? value : 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    ...options,
  }).format(safe)
}

/** Alias em português para a localidade EUA. */
export const formatMoneyEUA = formatMoneyUSD

/** Formata o mesmo valor numérico na moeda da localidade (sem conversão FX). */
export function formatMoneyLocalidade(
  value: number,
  localidade: Localidade = DEFAULT_LOCALIDADE,
  appLocale: 'pt-BR' | 'en' = 'pt-BR',
  options: Intl.NumberFormatOptions = {}
): string {
  const safe = Number.isFinite(value) ? value : 0
  if (localidade === 'EUA') return formatMoneyUSD(safe, options)

  return new Intl.NumberFormat(appLocale === 'en' ? 'en-US' : 'pt-BR', {
    style: 'currency',
    currency: 'BRL',
    ...options,
  }).format(safe)
}

export function formatDateOnlyEUA(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const [y, m, d] = value.split('-')
  return `${m}/${d}/${y}`
}

export function formatDateOnlyBR(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const [y, m, d] = value.split('-')
  return `${d}/${m}/${y}`
}

export function formatDateOnlyLocalidade(value: string, localidade: Localidade = 'BR'): string {
  return localidade === 'EUA' ? formatDateOnlyEUA(value) : formatDateOnlyBR(value)
}

export const formatDateOnlyUS = formatDateOnlyEUA

export function formatDate(
  value: string | Date,
  appLocale: 'pt-BR' | 'en' = 'pt-BR',
  options: Intl.DateTimeFormatOptions = {},
  localidade: Localidade = DEFAULT_LOCALIDADE
): string {
  const date = typeof value === 'string' ? new Date(value) : value
  if (isNaN(date.getTime())) return typeof value === 'string' ? value : ''
  return new Intl.DateTimeFormat(
    localidade === 'EUA' ? 'en-US' : appLocale === 'en' ? 'en-US' : 'pt-BR',
    {
      timeZone: localidade === 'EUA' ? 'America/New_York' : 'America/Sao_Paulo',
      ...options,
    }
  ).format(date)
}

/** Alias explícito para data em localidade EUA. */
export function formatDateUS(value: string | Date, options: Intl.DateTimeFormatOptions = {}): string {
  return formatDate(value, 'en', options, 'EUA')
}

/** Aceita data `YYYY-MM-DD` local (não converte fuso). */
export function formatDateOnly(
  value: string,
  appLocale: 'pt-BR' | 'en' = 'pt-BR',
  localidade: Localidade = DEFAULT_LOCALIDADE
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const [y, m, d] = value.split('-')
  if (localidade === 'EUA') return `${m}/${d}/${y}`
  return appLocale === 'en' ? `${m}/${d}/${y}` : `${d}/${m}/${y}`
}
