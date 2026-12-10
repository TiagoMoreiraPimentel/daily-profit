import { cookies } from 'next/headers'

export type Locale = 'pt-BR' | 'en'
export const DEFAULT_LOCALE: Locale = 'pt-BR'
export const LOCALE_COOKIE = 'daily-profit-locale'

export function normalizeLocale(value: unknown): Locale {
  return value === 'en' ? 'en' : DEFAULT_LOCALE
}

export async function getLocale(): Promise<Locale> {
  try {
    const store = await cookies()
    return normalizeLocale(store.get(LOCALE_COOKIE)?.value)
  } catch {
    return DEFAULT_LOCALE
  }
}
