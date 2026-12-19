'use client'

import { useRouter } from 'next/navigation'
import { useLanguage } from '@/lib/i18n'

export function MesFilter({ mesAlvo, meses }: { mesAlvo: string; meses: string[] }) {
  const router = useRouter()
  const { locale } = useLanguage()

  const formato = new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const rotulo = (mes: string) => {
    const texto = formato.format(new Date(`${mes}-01T00:00:00Z`))
    return texto.charAt(0).toUpperCase() + texto.slice(1)
  }

  return (
    <label className="flex items-center gap-2 text-xs text-zinc-500">
      <span>Projeção até</span>
      <select
        value={mesAlvo}
        onChange={(e) => router.push(`/pro/previsao?mes=${e.target.value}`)}
        className="h-9 rounded-lg border border-zinc-200 bg-white px-2.5 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      >
        {meses.map((m) => (
          <option key={m} value={m}>
            {rotulo(m)}
          </option>
        ))}
      </select>
    </label>
  )
}
