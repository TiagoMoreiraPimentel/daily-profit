'use client'

import { useRef } from 'react'
import { formatDateOnlyLocalidade } from '@/lib/localidade'
import { useLanguage } from '@/lib/i18n'

type Props = {
  value: string
  onChange: (value: string) => void
  id?: string
  min?: string
  max?: string
  disabled?: boolean
  className?: string
  modo?: 'campo' | 'icone'
  title?: string
}

/**
 * Campo de data que exibe o formato da localidade escolhida.
 *
 * O `<input type="date">` nativo é renderizado pelo navegador/SO e ignora a
 * localidade do app (num navegador pt-BR mostra DD/MM/AAAA mesmo com EUA).
 * Aqui o texto visível é formatado pelo app e o input nativo fica oculto,
 * servindo apenas para abrir o seletor de calendário.
 */
export function DateField({
  value,
  onChange,
  id,
  min,
  max,
  disabled = false,
  className,
  modo = 'campo',
  title,
}: Props) {
  const { localidade } = useLanguage()
  const inputRef = useRef<HTMLInputElement>(null)

  const display = value
    ? formatDateOnlyLocalidade(value, localidade)
    : localidade === 'EUA'
      ? 'MM/DD/YYYY'
      : 'DD/MM/AAAA'

  function abrirSeletor() {
    if (disabled) return
    const el = inputRef.current
    if (!el) return
    const comPicker = el as HTMLInputElement & { showPicker?: () => void }
    try {
      if (typeof comPicker.showPicker === 'function') {
        comPicker.showPicker()
      } else {
        el.focus()
      }
    } catch {
      el.focus()
    }
  }

  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white text-sm text-zinc-900 shadow-sm transition-colors hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed'

  return (
    <span className={`relative inline-flex ${className ?? ''}`}>
      <button
        type="button"
        id={id}
        onClick={abrirSeletor}
        disabled={disabled}
        title={title ?? display}
        className={`${base} ${modo === 'icone' ? 'h-10 w-10' : 'h-11 w-full justify-between px-3.5'}`}
      >
        {modo === 'icone' ? (
          <span aria-hidden>📅</span>
        ) : (
          <>
            <span className="truncate">{display}</span>
            <span aria-hidden className="text-zinc-400">
              📅
            </span>
          </>
        )}
      </button>
      <input
        ref={inputRef}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
    </span>
  )
}
