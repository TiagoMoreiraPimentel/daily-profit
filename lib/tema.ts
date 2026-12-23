'use client'

// SOX 22/12: tema claro/escuro num lugar só.
// - Todos os botões de tema (menu lateral, painel "Mais", Configurações > Aparência) leem e gravam aqui
//   e ficam sincronizados entre si.
// - A página inicial (landing) é sempre clara, mesmo para quem escolheu o escuro no app.

import { useEffect, useState } from 'react'

export type Tema = 'light' | 'dark'

const EVENTO_TEMA = 'dp:tema'

/** Rotas que ignoram a preferência e ficam sempre no tema claro. */
export const ROTAS_SEMPRE_CLARAS = ['/']

export function rotaSempreClara(pathname: string | null) {
  return !!pathname && ROTAS_SEMPRE_CLARAS.includes(pathname)
}

export function lerTema(): Tema {
  try {
    return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function aplicarTemaNaPagina(tema: Tema) {
  const root = document.documentElement
  root.classList.remove('light', 'dark')
  root.classList.add(tema)
}

export function salvarTema(tema: Tema) {
  try {
    localStorage.setItem('theme', tema)
    localStorage.setItem('theme-escolhido', '1')
  } catch {
    // sem localStorage: vale só nesta visita
  }
  aplicarTemaNaPagina(tema)
  window.dispatchEvent(new CustomEvent<Tema>(EVENTO_TEMA, { detail: tema }))
}

/** Tema atual + função para trocar. Atualiza quando outro botão muda o tema. */
export function useTema(): [Tema, (tema: Tema) => void] {
  const [tema, setTema] = useState<Tema>('light')

  useEffect(() => {
    setTema(lerTema())
    const aoMudar = (e: Event) => setTema((e as CustomEvent<Tema>).detail)
    const aoMudarEmOutraAba = (e: StorageEvent) => {
      if (e.key === 'theme') setTema(lerTema())
    }
    window.addEventListener(EVENTO_TEMA, aoMudar)
    window.addEventListener('storage', aoMudarEmOutraAba)
    return () => {
      window.removeEventListener(EVENTO_TEMA, aoMudar)
      window.removeEventListener('storage', aoMudarEmOutraAba)
    }
  }, [])

  return [tema, salvarTema]
}
