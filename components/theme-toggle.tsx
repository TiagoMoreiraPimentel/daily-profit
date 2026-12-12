'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

type Theme = 'light' | 'dark'

function applyTheme(theme: Theme) {
  if (typeof window === 'undefined') return
  const root = window.document.documentElement
  root.classList.remove('light', 'dark')
  root.classList.add(theme)
  localStorage.setItem('theme', theme)
  localStorage.setItem('theme-escolhido', '1')
}

export function ThemeToggle({
  compact = false,
  locale,
}: {
  compact?: boolean
  locale?: 'pt-BR' | 'en'
}) {
  const [theme, setTheme] = useState<Theme>('light')
  const pathname = usePathname()
  const forceEnglish = locale ? locale === 'en' : pathname === '/'

  useEffect(() => {
    if (typeof window === 'undefined') return
    const root = window.document.documentElement
    const saved = localStorage.getItem('theme') as Theme | null
    const initial: Theme = saved === 'dark' || saved === 'light' ? saved : 'light'
    setTheme(initial)
    root.classList.remove('light', 'dark')
    root.classList.add(initial)
  }, [])

  const choose = (t: Theme) => {
    setTheme(t)
    applyTheme(t)
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => choose(theme === 'light' ? 'dark' : 'light')}
        aria-pressed={theme === 'dark'}
        aria-label={
          theme === 'light'
            ? forceEnglish
              ? 'Switch to dark theme'
              : 'Mudar para tema escuro'
            : forceEnglish
              ? 'Switch to light theme'
              : 'Mudar para tema claro'
        }
        title={
          theme === 'light'
            ? forceEnglish
              ? 'Dark theme'
              : 'Tema escuro'
            : forceEnglish
              ? 'Light theme'
              : 'Tema claro'
        }
        className="h-9 w-9 shrink-0 rounded-lg border border-zinc-300/90 bg-white text-sm shadow-sm transition-all hover:bg-zinc-50 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      >
        <span aria-hidden="true">{theme === 'light' ? '☀' : '🌙'}</span>
      </button>
    )
  }

  return (
    <div className="w-full max-w-sm">
      <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
        <button
          type="button"
          onClick={() => choose('light')}
          aria-pressed={theme === 'light'}
          className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            theme === 'light'
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <span aria-hidden="true">☀</span>
          <span>Claro</span>
        </button>
        <button
          type="button"
          onClick={() => choose('dark')}
          aria-pressed={theme === 'dark'}
          className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            theme === 'dark'
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          <span aria-hidden="true">🌙</span>
          <span>Escuro</span>
        </button>
      </div>
      <p className="text-xs text-zinc-500 mt-3">
        A preferência é salva neste navegador.
      </p>
    </div>
  )
}
