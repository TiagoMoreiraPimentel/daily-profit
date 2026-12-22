'use client'

import { useRef } from 'react'
import { RecorrentesForm } from './form'
import { RecorrentesLista, type RecorrentesListaHandle } from './lista'
import { WhatsAppButton } from '@/components/whatsapp-button'
import { AppFooter } from '@/components/app-footer'
import type { Recorrente } from './tipos'

type Carteira = { id: string; nome: string }
type Categoria = { id: string; nome: string; natureza: string }

export function RecorrentesContent({
  tenantId,
  carteiras,
  categorias,
  recorrentesIniciais,
}: {
  tenantId: string
  carteiras: Carteira[]
  categorias: Categoria[]
  recorrentesIniciais: Recorrente[]
}) {
  const listaRef = useRef<RecorrentesListaHandle>(null)

  function handleSucesso() {
    listaRef.current?.recarregar()
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">
          Lançamentos futuros
        </h1>
        <p className="text-zinc-500 text-sm">
          Cadastre entradas/saídas futuras: recorrentes (todo mês), parceladas (ex.: 7x) ou Únicas (uma data).
          A previsão de caixa usa esses lançamentos.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div data-tour="recorrentes-form" className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-zinc-900 mb-4">
            Cadastrar novo
          </h2>
          <RecorrentesForm tenantId={tenantId} onSucesso={handleSucesso} />
        </div>

        <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
          <h2 className="text-lg font-semibold text-zinc-900 mb-4">
            Cadastrados
          </h2>
          <RecorrentesLista ref={listaRef} recorrentes={recorrentesIniciais} carteiras={carteiras} categorias={categorias} />
        </div>
      </div>

      <AppFooter />
      <WhatsAppButton />
    </div>
  )
}
