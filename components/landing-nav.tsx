'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ThemeToggle } from '@/components/theme-toggle'

export function LandingNav({ logado }: { logado: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const close = () => setMenuOpen(false)

  return (
    <nav aria-label="Sections" className={menuOpen ? 'menu-aberto' : undefined}>
      <div className="nav-content" id="landing-mobile-menu">
        <Link className="link" href="#como-funciona" onClick={close}>
          How it works
        </Link>
        <Link className="link" href="#recursos" onClick={close}>
          Features
        </Link>
        <Link className="link" href="#depoimentos" onClick={close}>
          Client stories
        </Link>
        <Link className="link" href="#planos" onClick={close}>
          Plans
        </Link>

        {logado ? (
          <Link className="link" href="/dashboard" onClick={close}>
            Dashboard
          </Link>
        ) : (
          <Link className="link" href="/login" onClick={close}>
            Sign in
          </Link>
        )}

        <Link className="botao botao-verde" href={logado ? '/dashboard' : '/cadastro'} onClick={close}>
          {logado ? 'Go to dashboard' : 'Create account'}
        </Link>
      </div>

      <div className="nav-preferences" aria-label="Preferences">
        <ThemeToggle compact />
      </div>

      <button
        type="button"
        className="menu-toggle"
        aria-expanded={menuOpen}
        aria-controls="landing-mobile-menu"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        onClick={() => setMenuOpen((v) => !v)}
      >
        <span className="menu-icon" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="menu-label">{menuOpen ? 'Close' : 'Menu'}</span>
      </button>
    </nav>
  )
}
