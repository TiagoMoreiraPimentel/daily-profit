'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type TourPasso = { alvo: string; titulo: string; texto: string; rota?: string }

const PASSOS: TourPasso[] = [
  {
    alvo: '[data-tour="menu"]',
    titulo: 'Tudo começa pelo menu',
    texto: 'Navegue entre dashboard, previsão, recorrentes, metas, relatórios e ajuda por aqui.',
    rota: '/dashboard',
  },
  {
    alvo: '[data-tour="nova-transacao"]',
    titulo: 'Lance em 5 segundos',
    texto: 'Toque no + e escolha entrada ou saída. Depois marque se é pessoal ou negócio.',
    rota: '/dashboard',
  },
  {
    alvo: '[data-tour="proximos"]',
    titulo: 'Veja o que está por vir',
    texto: 'Seus lançamentos futuros e atrasados aparecem aqui, com vencimentos corretos.',
    rota: '/dashboard',
  },
  {
    alvo: '[data-tour="historico"]',
    titulo: 'O histórico do dia',
    texto: 'Cada transação do dia fica aqui, com edição e exclusão.',
    rota: '/dashboard',
  },
  {
    alvo: '[data-tour="lancamentos-filtros"]',
    titulo: 'Todos os lançamentos',
    texto: 'Ache qualquer lançamento por texto, período, tipo, natureza, carteira ou categoria, e exporte o filtro em CSV.',
    rota: '/lancamentos',
  },
  {
    alvo: '[data-tour="recorrentes-form"]',
    titulo: 'Automatize o que repete',
    texto: 'Cadastre aluguel, assinaturas e parcelamentos; o app controla vencimentos e baixas.',
    rota: '/pro/recorrentes',
  },
  {
    alvo: '[data-tour="previsao-main"]',
    titulo: 'Previsão de caixa',
    texto: 'Uma estimativa do próximo mês separada em negócio e pessoal, com saldo projetado.',
    rota: '/pro/previsao',
  },
  {
    alvo: '[data-tour="relatorio-resumo"]',
    titulo: 'Relatórios por período',
    texto: 'Filtre o período e veja movimentações, margem, ticket médio e categorias.',
    rota: '/pro/relatorio',
  },
  {
    alvo: '[data-tour="metas-resumo"]',
    titulo: 'Defina metas',
    texto: 'Economia, receita, lucro ou limite: o app mostra o progresso e se você está no ritmo.',
    rota: '/metas',
  },
  {
    alvo: '[data-tour="configuracoes-abas"]',
    titulo: 'Ajuste tudo aqui',
    texto: 'Perfil, categorias, carteiras, cartões, tema e idioma.',
    rota: '/configuracoes',
  },
  {
    alvo: '[data-tour="aba-carteiras"]',
    titulo: 'Carteiras e transferências',
    texto: 'Crie contas e bancos e transfira dinheiro entre carteiras sem virar receita ou despesa.',
    rota: '/configuracoes',
  },
  {
    alvo: '[data-tour="aba-cartoes"]',
    titulo: 'Cartões de crédito',
    texto: 'Cadastre seus cartões para acompanhar fatura, limite e vencimento.',
    rota: '/configuracoes',
  },
  {
    alvo: '[data-tour="ajuda"]',
    titulo: 'Ajuda sempre à mão',
    texto: 'O botão ? abre o guia da tela atual; aqui está a central com todos os guias.',
    rota: '/ajuda',
  },
]

type TourContextValue = { iniciarTour: () => void }

const TourContext = createContext<TourContextValue>({ iniciarTour: () => {} })

export function useTour() {
  return useContext(TourContext)
}

type Retangulo = { top: number; left: number; width: number; height: number }

function encontrarVisivel(seletor: string): HTMLElement | null {
  const elementos = Array.from(document.querySelectorAll(seletor)) as HTMLElement[]
  return (
    elementos.find((e) => {
      const r = e.getBoundingClientRect()
      const cs = window.getComputedStyle(e)
      return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'
    }) ?? null
  )
}

async function marcarTourConcluido() {
  try {
    await fetch('/api/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'tour_concluido' }),
    })
  } catch {
    // noop
  }
}

export function TourProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [indice, setIndice] = useState<number | null>(null)
  const [rect, setRect] = useState<Retangulo | null>(null)

  const iniciarTour = useCallback(() => setIndice(0), [])

  const concluir = useCallback(() => {
    setIndice(null)
    setRect(null)
    void marcarTourConcluido()
    if (window.location.pathname !== '/dashboard') router.push('/dashboard')
  }, [router])

  useEffect(() => {
    if (indice === null) return
    const passo = PASSOS[indice]
    if (passo.rota && window.location.pathname !== passo.rota) {
      router.push(passo.rota)
    }

    let ativo = true
    let tentativas = 0
    let timer: number | undefined

    const tentar = () => {
      if (!ativo) return
      const el = encontrarVisivel(passo.alvo)
      if (!el) {
        setRect(null)
        if (tentativas++ < 40) timer = window.setTimeout(tentar, 250)
        return
      }
      el.scrollIntoView({ block: 'center', behavior: 'smooth' })
      const r = el.getBoundingClientRect()
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height })
    }

    const raf = window.requestAnimationFrame(tentar)
    window.addEventListener('resize', tentar)
    window.addEventListener('scroll', tentar, true)
    return () => {
      ativo = false
      window.cancelAnimationFrame(raf)
      if (timer) window.clearTimeout(timer)
      window.removeEventListener('resize', tentar)
      window.removeEventListener('scroll', tentar, true)
    }
  }, [indice, router])

  useEffect(() => {
    if (indice === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') concluir()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [indice, concluir])

  const passo = indice !== null ? PASSOS[indice] : null
  const ultimo = indice !== null && indice === PASSOS.length - 1

  return (
    <TourContext.Provider value={{ iniciarTour }}>
      {children}
      {passo && indice !== null && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={passo.titulo}>
          <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />

          {rect ? (
            <div
              className="absolute rounded-xl ring-2 ring-emerald-400 transition-all pointer-events-none"
              style={{
                top: rect.top - 6,
                left: rect.left - 6,
                width: rect.width + 12,
                height: rect.height + 12,
                boxShadow: '0 0 0 9999px rgba(9, 9, 11, 0.6)',
              }}
            />
          ) : (
            <div className="absolute inset-0 bg-zinc-900/60" />
          )}

          <div className="absolute z-10 bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 w-[min(360px,calc(100vw-2rem))] bg-white rounded-xl shadow-2xl border border-zinc-200 p-5">
            <div className="flex items-center justify-between gap-3 mb-2">
              <p className="text-sm font-semibold text-zinc-900">{passo.titulo}</p>
              <span className="text-[11px] text-zinc-400">
                {indice + 1} de {PASSOS.length}
              </span>
            </div>
            <p className="text-sm text-zinc-600">{passo.texto}</p>
            <div className="flex items-center justify-between gap-2 mt-4">
              <button
                type="button"
                onClick={concluir}
                className="text-xs text-zinc-500 hover:text-zinc-900 underline"
              >
                Pular tour
              </button>
              <div className="flex gap-2">
                {indice > 0 && (
                  <button
                    type="button"
                    onClick={() => setIndice((i) => (i === null ? null : i - 1))}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                  >
                    Anterior
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (ultimo ? concluir() : setIndice((i) => (i === null ? null : i + 1)))}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  {ultimo ? 'Concluir' : 'Próximo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </TourContext.Provider>
  )
}
