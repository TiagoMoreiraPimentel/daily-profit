import { type Localidade } from './localidade'

export function getHojeBR(date: Date = new Date()): string {
  return getHojeLocalidade('BR', date)
}

export function getHojeEUA(date: Date = new Date()): string {
  return getHojeLocalidade('EUA', date)
}

export function getHojeLocalidade(localidade: Localidade = 'BR', date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: localidade === 'EUA' ? 'America/New_York' : 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function getInicioMesBR(date: Date = new Date()): string {
  const hojeBR = getHojeBR(date)
  return `${hojeBR.slice(0, 7)}-01`
}

export function getInicioMesLocalidade(localidade: Localidade = 'BR', date: Date = new Date()): string {
  const hoje = getHojeLocalidade(localidade, date)
  return `${hoje.slice(0, 7)}-01`
}
