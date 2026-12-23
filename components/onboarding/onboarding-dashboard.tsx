'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { OnboardingDados } from '@/lib/onboarding'
import { useTour } from './tour-provider'

async function marcar(acao: 'welcome_visto' | 'checklist_dispensado') {
  try {
    await fetch('/api/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao }),
    })
  } catch {
    // noop
  }
}

export function OnboardingDashboard({ dados }: { dados: OnboardingDados }) {
  const { iniciarTour } = useTour()
  const [welcomeOpen, setWelcomeOpen] = useState(!dados.welcomeVisto)
  const [checklistVisivel, setChecklistVisivel] = useState(!dados.checklistDispensado)
  const [aparenciaFeita, setAparenciaFeita] = useState(false)

  // Tema e idioma escolhidos ficam no navegador (localStorage), então só o client vê.
  // Escuta as trocas para o passo completar na hora, sem recarregar.
  useEffect(() => {
    const atualizar = () => {
      try {
        const tema = !!localStorage.getItem('theme-escolhido')
        const idioma = !!localStorage.getItem('language-escolhido')
        if (tema || idioma) setAparenciaFeita(true)
      } catch {
        // noop
      }
    }
    const id = window.setTimeout(atualizar, 0)
    window.addEventListener('dp:tema', atualizar)
    window.addEventListener('dp:idioma', atualizar)
    window.addEventListener('storage', atualizar)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('dp:tema', atualizar)
      window.removeEventListener('dp:idioma', atualizar)
      window.removeEventListener('storage', atualizar)
    }
  }, [])

  const passos = dados.passos.map((p) =>
    p.id === 'aparencia' && aparenciaFeita ? { ...p, concluido: true } : p
  )

  const concluidos = passos.filter((p) => p.concluido).length
  const pendentes = passos.length - concluidos
  const percentual = (concluidos / passos.length) * 100

  function fecharWelcome() {
    setWelcomeOpen(false)
    void marcar('welcome_visto')
  }

  function comecarTour() {
    setWelcomeOpen(false)
    void marcar('welcome_visto')
    iniciarTour()
  }

  function dispensarChecklist() {
    setChecklistVisivel(false)
    void marcar('checklist_dispensado')
  }

  return (
    <>
      {checklistVisivel && pendentes > 0 && (
        <div data-tour="checklist" className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-5 mb-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-zinc-900">🚀 Primeiros passos</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                {concluidos} de {passos.length} concluídos
              </p>
            </div>
            <button
              type="button"
              onClick={dispensarChecklist}
              className="text-xs text-zinc-400 hover:text-zinc-700 underline shrink-0"
            >
              Dispensar
            </button>
          </div>

          <div className="h-1.5 bg-zinc-100 rounded-full mt-3 mb-4 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${percentual}%` }} />
          </div>

          <ul className="space-y-1.5">
            {passos.map((passo) => (
              <li key={passo.id}>
                <Link
                  href={passo.href}
                  className="flex items-center gap-3 p-2 -mx-2 rounded-lg hover:bg-zinc-50 transition-colors"
                >
                  <span
                    className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                      passo.concluido
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-zinc-100 text-zinc-400'
                    }`}
                  >
                    {passo.concluido ? '✓' : ''}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span
                      className={`block text-sm ${
                        passo.concluido ? 'text-zinc-400 line-through' : 'text-zinc-800 font-medium'
                      }`}
                    >
                      {passo.titulo}
                    </span>
                    {!passo.concluido && (
                      <span className="block text-[11px] text-zinc-500">{passo.descricao}</span>
                    )}
                  </span>
                  {!passo.concluido && (
                    <span className="text-xs font-medium text-emerald-600 whitespace-nowrap">
                      {passo.cta} →
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {welcomeOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={fecharWelcome}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-3xl mb-2">👋</p>
            <h2 className="text-xl font-bold text-zinc-900 tracking-tight">
              Bem-vindo ao Daily Profit
            </h2>
            <p className="text-sm text-zinc-600 mt-2">
              Em poucos minutos você entende o essencial: lance entradas e saídas, separe
              pessoal de negócio e veja o que sobrou de verdade.
            </p>
            <ul className="mt-4 space-y-1.5 text-sm text-zinc-600">
              <li>⚡ Registre em 5 segundos pelo botão +</li>
              <li>🏦 Organize o dinheiro por carteira</li>
              <li>🎯 Acompanhe metas e previsões</li>
            </ul>
            <div className="flex flex-col sm:flex-row gap-2 mt-6">
              {!dados.tourConcluido && (
                <button
                  type="button"
                  onClick={comecarTour}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                >
                  Fazer tour rápido
                </button>
              )}
              <button
                type="button"
                onClick={fecharWelcome}
                className="flex-1 px-4 py-2.5 rounded-lg border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Começar sozinho
              </button>
            </div>
            <p className="text-[11px] text-zinc-400 mt-3 text-center">
              Você pode rever tudo depois em Ajuda.
            </p>
          </div>
        </div>
      )}
    </>
  )
}
