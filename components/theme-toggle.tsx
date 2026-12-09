'use client'

import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

function applyTheme(theme: Theme) {
  if (typeof window === 'undefined') return
  const root = window.document.documentElement
  root.classList.remove('light', 'dark')
  root.classList.add(theme)
  localStorage.setItem('theme', theme)
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light')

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
