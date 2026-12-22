import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase-server'
import { DEFAULT_LOCALIDADE, normalizeLocalidade, type Localidade } from './localidade'
import { getHojeFuso, resolverFuso } from './date'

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

export async function getLocalidade(): Promise<Localidade> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    return normalizeLocalidade(user?.user_metadata?.localidade) ?? DEFAULT_LOCALIDADE
  } catch {
    return DEFAULT_LOCALIDADE
  }
}

/** Fuso do usuário logado (gravado no cadastro); sem ele, o da localidade. */
export async function getFusoUsuario(): Promise<string> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const localidade = normalizeLocalidade(user?.user_metadata?.localidade) ?? DEFAULT_LOCALIDADE
    return resolverFuso(localidade, user?.user_metadata?.fuso)
  } catch {
    return resolverFuso(DEFAULT_LOCALIDADE)
  }
}

/** Data de hoje (AAAA-MM-DD) no fuso do usuário logado. */
export async function getHojeUsuario(): Promise<string> {
  return getHojeFuso(await getFusoUsuario())
}
