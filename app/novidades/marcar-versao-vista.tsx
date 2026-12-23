'use client'

import { useEffect } from 'react'

/** Marca a versão atual como vista (some o pontinho de novidade). */
export function MarcarVersaoVista({ versao }: { versao: string }) {
  useEffect(() => {
    try {
      localStorage.setItem('dp-versao-vista', versao)
    } catch {
      // noop
    }
  }, [versao])

  return null
}
