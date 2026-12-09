export function getHojeBR(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function getInicioMesBR(date: Date = new Date()): string {
  const hojeBR = getHojeBR(date)
  return `${hojeBR.slice(0, 7)}-01`
}
