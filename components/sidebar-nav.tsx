'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { AjudaBotao, abrirAjudaDaTela } from '@/components/ajuda/ajuda-botao'
import { Icone, type NomeIcone } from '@/components/icones-app'
import { useTema } from '@/lib/tema'
import { LogoIcone } from '@/components/logo'

type NavItem = {
  href: string
  label: string
  icon: NomeIcone
  show?: boolean
}

// SOX 22/12: no celular a barra de baixo mostra o que se usa todo dia (Início, Lançamentos,
// Recorrentes e Previsão). O resto fica no painel "Mais", com ajuda da tela e suporte.
const NO_RODAPE = ['/dashboard', '/lancamentos', '/pro/recorrentes', '/pro/previsao']

// Evita mandar o acesso duas vezes enquanto a primeira resposta não volta.
let acessoEmAndamento = false

// SOX 22/12: troca de tema à vista no menu (antes só em Configurações > Aparência).
function BotaoTema({ className = '' }: { className?: string }) {
  const [tema, setTema] = useTema()
  const escuro = tema === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={escuro}
      onClick={() => setTema(escuro ? 'light' : 'dark')}
      className={`flex items-center gap-3 w-full text-sm font-medium transition-colors ${className}`}
    >
      <Icone nome={escuro ? 'lua' : 'sol'} className="w-5 h-5 text-zinc-500" />
      <span className="flex-1 text-left">Tema escuro</span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${escuro ? 'bg-emerald-600' : 'bg-zinc-300'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-[#fff] shadow transition-transform ${escuro ? 'translate-x-4' : ''}`}
        />
      </span>
    </button>
  )
}

export function SidebarNav({
  ehSuper,
  ehFree,
}: {
  ehSuper: boolean
  ehFree: boolean
}) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [suporteBadge, setSuporteBadge] = useState(0)

  // Notificações do suporte (respondidos para o usuário, aguardando para o super).
  useEffect(() => {
    let cancelado = false

    const buscar = () => {
      fetch('/api/suporte/notificacoes', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : { count: 0 }))
        .then((d) => {
          if (!cancelado && Number.isFinite(d?.count)) setSuporteBadge(Number(d.count))
        })
        .catch(() => {})
    }

    buscar()
    const intervalo = window.setInterval(buscar, 60000)
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') buscar()
    }
    document.addEventListener('visibilitychange', aoVoltar)
    window.addEventListener('dp:suporte', buscar)

    return () => {
      cancelado = true
      window.clearInterval(intervalo)
      document.removeEventListener('visibilitychange', aoVoltar)
      window.removeEventListener('dp:suporte', buscar)
    }
  }, [pathname])

  const itens: NavItem[] = [
    { href: '/dashboard', label: 'Início', icon: 'inicio' },
    { href: '/lancamentos', label: 'Lançamentos', icon: 'lancamentos' },
    { href: '/pro/recorrentes', label: 'Recorrentes', icon: 'recorrentes', show: !ehFree },
    { href: '/pro/previsao', label: 'Previsão', icon: 'previsao' },
    { href: '/metas', label: 'Metas', icon: 'metas' },
    { href: '/pro/relatorio', label: 'Relatório', icon: 'relatorio' },
    { href: '/ajuda', label: 'Ajuda', icon: 'ajuda' },
    { href: ehSuper ? '/admin/suporte' : '/suporte', label: 'Suporte', icon: 'suporte' },
    { href: '/configuracoes', label: 'Configurações', icon: 'configuracoes' },
    { href: '/admin', label: 'Admin', icon: 'admin', show: ehSuper },
  ]

  const visiveis = itens.filter((i) => i.show !== false)
  const rodape = visiveis.filter((i) => NO_RODAPE.includes(i.href))
  const noPainel = visiveis.filter((i) => !NO_RODAPE.includes(i.href))

  // SOX 22/12: registra o último acesso (uma vez por dia por aparelho) para o painel admin
  // mostrar quem continua usando.
  useEffect(() => {
    try {
      const hoje = new Date().toLocaleDateString('en-CA')
      if (acessoEmAndamento || localStorage.getItem('dp-ultimo-acesso') === hoje) return
      acessoEmAndamento = true
      fetch('/api/perfil', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acesso: true }),
      })
        .then((r) => {
          if (r.ok) localStorage.setItem('dp-ultimo-acesso', hoje)
        })
        .catch(() => {})
        .finally(() => {
          acessoEmAndamento = false
        })
    } catch {
      // sem localStorage: não registra
    }
  }, [])

  // Fecha o painel ao trocar de tela e com Esc.
  useEffect(() => {
    setMenuAberto(false)
  }, [pathname])

  useEffect(() => {
    if (!menuAberto) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuAberto(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuAberto])

  async function handleLogout() {
    setLoading(true)
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  function estaAtivo(href: string) {
    if (href === '/dashboard') {
      return pathname === '/dashboard'
    }
    return pathname.startsWith(href)
  }

  const painelAtivo = noPainel.some((i) => estaAtivo(i.href))

  // =====================================================
  // SIDEBAR DESKTOP (md+)
  // =====================================================
  const SidebarDesktop = (
    <aside className="hidden md:flex md:flex-col md:w-56 md:shrink-0 md:h-screen md:sticky md:top-0 bg-white border-r border-zinc-200/80">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-zinc-100">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 text-lg font-bold text-zinc-900 tracking-tight"
        >
          <span className="w-8 h-8 flex items-center justify-center shrink-0">
            <LogoIcone tamanho={32} />
          </span>
          <span>
            Daily <span className="text-emerald-600">Profit</span>
          </span>
        </Link>
      </div>

      {/* Navegação */}
      <nav data-tour="menu" className="flex-1 px-3 py-4 space-y-1">
        {visiveis.map((item) => {
          const ativo = estaAtivo(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              data-tour={item.href === '/pro/recorrentes' ? 'recorrentes' : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${ativo ? 'bg-emerald-50 text-emerald-700' : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'}`}
            >
              <Icone nome={item.icon} className={`w-[18px] h-[18px] ${ativo ? 'text-emerald-600' : 'text-zinc-400'}`} />
              <span>{item.label}</span>
              {item.icon === 'suporte' && suporteBadge > 0 && (
                <span className="ml-auto inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                  {suporteBadge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Tema + Sair */}
      <div className="p-3 border-t border-zinc-100 space-y-1">
        <BotaoTema className="px-3 py-2.5 rounded-xl text-zinc-600 hover:bg-zinc-50" />
        <button
          onClick={handleLogout}
          disabled={loading}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 transition-colors disabled:opacity-50"
        >
          <Icone nome="sair" className="w-[18px] h-[18px] text-zinc-400" />
          <span>{loading ? 'Saindo...' : 'Sair'}</span>
        </button>
      </div>
    </aside>
  )

  // =====================================================
  // BARRA DE BAIXO NO CELULAR (< md)
  // =====================================================
  const BottomNavMobile = (
    <nav
      data-tour="menu"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-zinc-200 md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16">
        {rodape.map((item) => {
          const ativo = estaAtivo(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              data-tour={item.href === '/pro/recorrentes' ? 'recorrentes' : undefined}
              aria-current={ativo ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${ativo ? 'text-emerald-700' : 'text-zinc-500'}`}
            >
              <span className={`flex items-center justify-center w-12 h-7 rounded-full transition-colors ${ativo ? 'bg-emerald-100' : ''}`}>
                <Icone nome={item.icon} className="w-[22px] h-[22px]" />
              </span>
              <span className={`text-[11px] leading-none ${ativo ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
            </Link>
          )
        })}

        <button
          type="button"
          onClick={() => setMenuAberto(true)}
          aria-expanded={menuAberto}
          className={`flex flex-col items-center justify-center gap-1 transition-colors ${painelAtivo || menuAberto ? 'text-emerald-700' : 'text-zinc-500'}`}
        >
          <span className={`relative flex items-center justify-center w-12 h-7 rounded-full transition-colors ${painelAtivo || menuAberto ? 'bg-emerald-100' : ''}`}>
            <Icone nome="mais" className="w-[22px] h-[22px]" />
            {suporteBadge > 0 && (
              <span className="absolute top-0 right-2.5 w-2 h-2 rounded-full bg-red-500" aria-hidden="true" />
            )}
          </span>
          <span className={`text-[11px] leading-none ${painelAtivo ? 'font-semibold' : 'font-medium'}`}>Mais</span>
        </button>
      </div>
    </nav>
  )

  // =====================================================
  // PAINEL "MAIS" NO CELULAR (sobe de baixo)
  // =====================================================
  const MenuMobile = menuAberto && (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-end md:hidden"
      onClick={() => setMenuAberto(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
    >
      <div
        className="w-full bg-white rounded-t-3xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-zinc-200 rounded-full mx-auto mb-3" />

        <div className="flex items-center justify-between mb-3 px-1">
          <p className="text-base font-semibold text-zinc-900">Menu</p>
          <button
            type="button"
            onClick={() => setMenuAberto(false)}
            aria-label="Fechar"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100"
          >
            <Icone nome="fechar" className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {noPainel.map((item) => {
            const ativo = estaAtivo(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuAberto(false)}
                aria-current={ativo ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-2 rounded-2xl border py-4 text-xs font-medium transition-colors ${ativo ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'}`}
              >
                <span className="relative">
                  <Icone nome={item.icon} className={`w-6 h-6 ${ativo ? 'text-emerald-600' : 'text-zinc-500'}`} />
                  {item.icon === 'suporte' && suporteBadge > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500" aria-hidden="true" />
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>

        <div className="mt-3 rounded-2xl border border-zinc-200">
          <BotaoTema className="px-4 py-3.5 text-zinc-700 border-b border-zinc-100" />
          <button
            type="button"
            onClick={() => {
              setMenuAberto(false)
              abrirAjudaDaTela()
            }}
            className="flex items-center gap-3 w-full px-4 py-3.5 text-sm font-medium text-zinc-700"
          >
            <Icone nome="ajuda" className="w-5 h-5 text-zinc-500" />
            <span>Ajuda desta tela</span>
          </button>
          <Link
            href={ehSuper ? '/admin/suporte' : '/suporte'}
            onClick={() => setMenuAberto(false)}
            className="flex items-center gap-3 w-full px-4 py-3.5 text-sm font-medium text-zinc-700 border-t border-zinc-100"
          >
            <Icone nome="suporte" className="w-5 h-5 text-emerald-600" />
            <span>Falar com o suporte</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loading}
          className="mt-3 flex items-center justify-center gap-2 w-full px-4 py-3 rounded-2xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
        >
          <Icone nome="sair" className="w-5 h-5" />
          <span>{loading ? 'Saindo...' : 'Sair'}</span>
        </button>
      </div>
    </div>
  )

  return (
    <>
      {SidebarDesktop}
      {BottomNavMobile}
      {MenuMobile}
      <AjudaBotao />
    </>
  )
}
