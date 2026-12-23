'use client'

// SOX 22/12: aplica o tema certo a cada troca de tela. A página inicial fica sempre clara;
// ao entrar no app, volta o tema que a pessoa escolheu (inclusive navegando sem recarregar).

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { aplicarTemaNaPagina, lerTema, rotaSempreClara } from '@/lib/tema'

export function TemaSync() {
  const pathname = usePathname()
  useEffect(() => {
    aplicarTemaNaPagina(rotaSempreClara(pathname) ? 'light' : lerTema())
  }, [pathname])
  return null
}
