import enMessages from '../messages/en.json'

export type Locale = 'pt-BR' | 'en'

const en = enMessages as Record<string, string>

export function normalizeLocale(value: unknown): Locale {
  return value === 'en' ? 'en' : 'pt-BR'
}

export function normalizeKey(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

export function translateString(original: string, locale: Locale = 'pt-BR'): string {
  if (normalizeLocale(locale) !== 'en' || !original) return original
  const key = normalizeKey(original)
  return en[key] ?? original
}
