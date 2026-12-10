'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DateField } from '@/components/date-field'
import { useLanguage } from '@/lib/i18n'
import {
  type PresetPeriodo,
  derivePreset,
  isValidISODate,
  labelPeriodo,
  presetRange,
} from '@/lib/periodo'

const PRESETS: { value: PresetPeriodo; label: string }[] = [
  { value: 'este-mes', label: 'Este mês' },
  { value: 'mes-passado', label: 'Mês passado' },
  { value: 'ultimos-3-meses', label: 'Últimos 3 meses' },
  { value: 'ultimos-6-meses', label: 'Últimos 6 meses' },
  { value: 'este-ano', label: 'Este ano' },
  { value: 'personalizado', label: 'Personalizado' },
]

export function PeriodFilter({
  inicio,
  fim,
  hoje,
}: {
  inicio: string // YYYY-MM-DD
  fim: string // YYYY-MM-DD
  hoje: string // YYYY-MM-DD (hoje no fuso BR)
}) {
  const router = useRouter()
  const { localidade } = useLanguage()
  const [preset, setPreset] = useState<PresetPeriodo>(() => derivePreset(inicio, fim, hoje))
  const [customInicio, setCustomInicio] = useState(inicio)
  const [customFim, setCustomFim] = useState(fim)
  const [erro, setErro] = useState<string | null>(null)

  // Sincroniza com a URL quando o servidor re-renderiza com novo período
  useEffect(() => {
    setPreset(derivePreset(inicio, fim, hoje))
    setCustomInicio(inicio)
    setCustomFim(fim)
  }, [inicio, fim, hoje])

  function navigate(i: string, f: string) {
    const params = new URLSearchParams()
    params.set('inicio', i)
    params.set('fim', f)
    router.push(`/pro/relatorio?${params.toString()}`)
  }

  function applyPreset(p: PresetPeriodo) {
    setPreset(p)
    setErro(null)
    if (p === 'personalizado') return
    const range = presetRange(p, hoje)
    if (range) navigate(range.inicio, range.fim)
  }

  function applyCustom() {
    setErro(null)
    if (!isValidISODate(customInicio) || !isValidISODate(customFim)) {
      setErro('Digite datas válidas.')
      return
    }
    if (customInicio > customFim) {
      setErro('A data inicial deve ser anterior à data final.')
      return
    }
    navigate(customInicio, customFim)
  }

  const periodoAplicado = labelPeriodo(inicio, fim, localidade)

  return (
    <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-4 mb-8">
      <div className="flex flex-col md:flex-row md:items-end gap-4">
        <div className="space-y-1.5 w-full md:w-56">
          <Label htmlFor="periodo">Período</Label>
          <select
            id="periodo"
            value={preset}
            onChange={(e) => applyPreset(e.target.value as PresetPeriodo)}
            className="flex h-11 w-full rounded-xl border border-zinc-300/90 bg-white px-3.5 py-2 text-sm text-zinc-900 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
          >
            {PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {preset === 'personalizado' && (
          <>
            <div className="space-y-1.5 w-full md:w-44">
              <Label htmlFor="inicio">Início</Label>
              <DateField
                id="inicio"
                value={customInicio}
                max={customFim}
                onChange={setCustomInicio}
                className="w-full"
              />
            </div>
            <div className="space-y-1.5 w-full md:w-44">
              <Label htmlFor="fim">Fim</Label>
              <DateField
                id="fim"
                value={customFim}
                min={customInicio}
                onChange={setCustomFim}
                className="w-full"
              />
            </div>
            <Button type="button" variant="brand" onClick={applyCustom} className="w-full md:w-auto">
              Aplicar
            </Button>
          </>
        )}

        <div className="md:ml-auto text-sm text-zinc-600 whitespace-nowrap">
          <span className="text-zinc-500 text-xs uppercase tracking-wide block md:inline md:mr-2">
            Período aplicado
          </span>
          <span className="font-medium text-zinc-900">{periodoAplicado}</span>
        </div>
      </div>

      {erro && <p className="text-xs text-red-600 mt-3">{erro}</p>}

      <p className="text-xs text-zinc-500 mt-3">
        Saldos por carteira sempre mostram o valor atual; os demais indicadores
        refletem o período selecionado.
      </p>
    </div>
  )
}
