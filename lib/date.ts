import { getTimeZone, type Localidade } from './localidade'

/** Fuso IANA válido (ex.: "America/Los_Angeles") ou null. */
export function fusoValido(fuso: unknown): string | null {
  if (typeof fuso !== 'string' || !fuso || fuso.length > 64) return null
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: fuso })
    return fuso
  } catch {
    return null
  }
}

/** Fuso do usuário: o do aparelho gravado no cadastro; sem ele, o padrão da localidade. */
export function resolverFuso(localidade: Localidade = 'BR', fuso?: unknown): string {
  return fusoValido(fuso) ?? getTimeZone(localidade)
}

export function getHojeFuso(fuso: string, date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function getHojeBR(date: Date = new Date()): string {
  return getHojeLocalidade('BR', date)
}

export function getHojeEUA(date: Date = new Date()): string {
  return getHojeLocalidade('EUA', date)
}

export function getHojeLocalidade(
  localidade: Localidade = 'BR',
  date: Date = new Date(),
  fuso?: unknown
): string {
  return getHojeFuso(resolverFuso(localidade, fuso), date)
}

export function getInicioMesBR(date: Date = new Date()): string {
  const hojeBR = getHojeBR(date)
  return `${hojeBR.slice(0, 7)}-01`
}

export function getInicioMesLocalidade(localidade: Localidade = 'BR', date: Date = new Date()): string {
  const hoje = getHojeLocalidade(localidade, date)
  return `${hoje.slice(0, 7)}-01`
}
