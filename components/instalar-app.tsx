'use client'

import { useEffect, useState } from 'react'

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/**
 * Cartão "Instalar o app". Android/Chrome: botão que abre o pedido de instalação do navegador.
 * iPhone (Safari não tem esse pedido): passo a passo do "Adicionar à Tela de Início".
 * Some quando o app já está aberto instalado.
 */
export function InstalarApp() {
  const [evento, setEvento] = useState<EventoInstalar | null>(null)
  const [ios, setIos] = useState(false)
  const [instalado, setInstalado] = useState(false)

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    setInstalado(!!standalone)
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent))
    const guardar = (e: Event) => {
      e.preventDefault()
      setEvento(e as EventoInstalar)
    }
    const fim = () => setInstalado(true)
    window.addEventListener('beforeinstallprompt', guardar)
    window.addEventListener('appinstalled', fim)
    return () => {
      window.removeEventListener('beforeinstallprompt', guardar)
      window.removeEventListener('appinstalled', fim)
    }
  }, [])

  if (instalado) return null

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 mb-6">
      <h2 className="text-lg font-semibold text-zinc-900 mb-1">📱 Instalar o app</h2>
      <p className="text-sm text-zinc-600 mb-3">Abra o Daily Profit direto da tela inicial do celular, em tela cheia.</p>
      {evento ? (
        <button
          type="button"
          onClick={async () => {
            await evento.prompt()
            setEvento(null)
          }}
          className="text-sm font-semibold px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
        >
          Instalar
        </button>
      ) : ios ? (
        <ol className="text-sm text-zinc-700 list-decimal pl-5 space-y-1">
          <li>No Safari, toque no botão Compartilhar (quadrado com seta para cima).</li>
          <li>Escolha &quot;Adicionar à Tela de Início&quot;.</li>
          <li>Toque em &quot;Adicionar&quot;.</li>
        </ol>
      ) : (
        <p className="text-sm text-zinc-700">No menu do navegador (⋮), toque em &quot;Instalar app&quot; ou &quot;Adicionar à tela inicial&quot;.</p>
      )}
    </div>
  )
}
