'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { getLandingCopy } from '@/components/landing-copy'
import type { Localidade } from '@/lib/localidade'

export function LandingNav({ logado, localidade }: { logado: boolean; localidade: Localidade }) {
  const c = getLandingCopy(localidade)
  const [menuOpen, setMenuOpen] = useState(false)
  const navRef = useRef<HTMLElement | null>(null)
  const close = () => setMenuOpen(false)

  useEffect(() => {
    if (!menuOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const onResize = () => {
      if (window.innerWidth > 760) setMenuOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', onResize)
    }
  }, [menuOpen])

  return (
    <nav
      ref={navRef}
      aria-label={c.nav.secoes}
      className={menuOpen ? 'menu-aberto' : undefined}
    >
      <div className="nav-content" id="landing-mobile-menu">
        <Link className="link" href="#como-funciona" onClick={close}>
          {c.nav.comoFunciona}
        </Link>
        <Link className="link" href="#recursos" onClick={close}>
          {c.nav.recursos}
        </Link>
        <Link className="link" href="#metas" onClick={close}>
          {c.nav.metas}
        </Link>
        <Link className="link" href="#depoimentos" onClick={close}>
          {c.nav.depoimentos}
        </Link>
        <Link className="link" href="#planos" onClick={close}>
          {c.nav.planos}
        </Link>

        {logado ? (
          <Link className="link link-auth" href="/dashboard" onClick={close}>
            {c.nav.painel}
          </Link>
        ) : (
          <Link className="link link-auth" href="/login" onClick={close}>
            {c.nav.entrar}
          </Link>
        )}

        <Link className="botao botao-verde" href={logado ? '/dashboard' : '/cadastro'} onClick={close}>
          {logado ? c.nav.irParaPainel : c.nav.criarConta}
        </Link>
      </div>

      {/* Celular: no lugar do botão "Menu", só o acesso à conta (o "Criar conta" já está na barra fixa de baixo) */}
      <Link className="link-celular" href={logado ? '/dashboard' : '/login'}>
        <span>{logado ? c.nav.painel : c.nav.entrar}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h13" />
          <path d="M13 6l6 6-6 6" />
        </svg>
      </Link>

      <button
        type="button"
        className="menu-toggle"
        aria-expanded={menuOpen}
        aria-controls="landing-mobile-menu"
        aria-label={menuOpen ? c.nav.fecharMenu : c.nav.abrirMenu}
        onClick={() => setMenuOpen((v) => !v)}
      >
        <span className="menu-icon" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="menu-label">{menuOpen ? c.nav.fechar : c.nav.menu}</span>
      </button>
    </nav>
  )
}
