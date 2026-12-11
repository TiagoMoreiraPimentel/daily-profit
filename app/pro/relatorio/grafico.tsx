'use client'

import { useState } from 'react'
import { formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import { type Localidade } from '@/lib/localidade'
import type { PontoGrafico } from './tipos'

function formatarMes(mes: string, localidade: Localidade = 'BR') {
  const [ano, mesNum] = mes.split('-')
  const data = new Date(parseInt(ano), parseInt(mesNum) - 1, 1)
  return data
    .toLocaleDateString(localidade === 'EUA' ? 'en-US' : 'pt-BR', { month: 'short' })
    .replace('.', '')
}

export function GraficoEvolucao({ dados }: { dados: PontoGrafico[] }) {
  const { locale, localidade } = useLanguage()
  const [natureza, setNatureza] = useState<'negocio' | 'pessoal'>('negocio')
  const formatarMoeda = (valor: number) =>
    formatMoneyLocalidade(valor, localidade, locale, { maximumFractionDigits: 0 })

  const serie = dados.map((d) => {
    const v = d[natureza]
    return { mes: d.mes, entradas: v.entradas, saidas: v.saidas, lucro: v.entradas - v.saidas }
  })

  const semMovimento = serie.every((d) => d.entradas === 0 && d.saidas === 0)

  const maiorValor = Math.max(
    ...serie.map((d) => Math.max(d.entradas, d.saidas, Math.abs(d.lucro))),
    1
  )

  return (
    <div>
      {/* Alterna entre negócio e pessoal */}
      <div className="flex gap-2 mb-4">
        <button
          type="button"
          onClick={() => setNatureza('negocio')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
            natureza === 'negocio'
              ? 'bg-zinc-900 text-white border-zinc-900'
              : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
          }`}
        >
          💼 Negócio
        </button>
        <button
          type="button"
          onClick={() => setNatureza('pessoal')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
            natureza === 'pessoal'
              ? 'bg-zinc-900 text-white border-zinc-900'
              : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
          }`}
        >
          🏠 Pessoal
        </button>
      </div>

      {semMovimento ? (
        <p className="text-sm text-zinc-500 text-center py-8">
          Nenhuma movimentação registrada neste período.
        </p>
      ) : (
        <>
          {/* Legenda */}
          <div className="flex gap-4 mb-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-green-500" />
              <span className="text-zinc-600">Entradas</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-red-500" />
              <span className="text-zinc-600">Saídas</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-blue-500" />
              <span className="text-zinc-600">Lucro</span>
            </div>
          </div>

          {/* Área do gráfico */}
          <div className="flex items-end justify-between gap-2 h-64 border-b border-l border-zinc-200 pl-2 pb-0">
            {serie.map((d) => {
              const alturaEntradas = (d.entradas / maiorValor) * 100
              const alturaSaidas = (d.saidas / maiorValor) * 100
              const alturaLucro = (Math.abs(d.lucro) / maiorValor) * 100

              return (
                <div key={d.mes} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                  <div className="flex items-end gap-0.5 w-full justify-center h-full">
                    <div
                      className="w-3 bg-green-500 rounded-t"
                      style={{ height: `${alturaEntradas}%`, minHeight: '2px' }}
                      title={`Entradas: ${formatarMoeda(d.entradas)}`}
                    />
                    <div
                      className="w-3 bg-red-500 rounded-t"
                      style={{ height: `${alturaSaidas}%`, minHeight: '2px' }}
                      title={`Saídas: ${formatarMoeda(d.saidas)}`}
                    />
                    <div
                      className={`w-3 rounded-t ${d.lucro >= 0 ? 'bg-blue-500' : 'bg-orange-500'}`}
                      style={{ height: `${alturaLucro}%`, minHeight: '2px' }}
                      title={`Lucro: ${formatarMoeda(d.lucro)}`}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Rótulos dos meses */}
          <div className="flex justify-between gap-2 mt-2 pl-2">
            {serie.map((d) => (
              <div key={d.mes} className="flex-1 text-center">
                <p className="text-xs text-zinc-500 capitalize">{formatarMes(d.mes, localidade)}</p>
              </div>
            ))}
          </div>

          {/* Valores do mês mais recente */}
          <div className="mt-6 pt-4 border-t border-zinc-100">
            <p className="text-xs text-zinc-500 uppercase tracking-wide mb-3">
              Mês mais recente
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-zinc-500">Entradas</p>
                <p className="text-sm font-semibold text-green-600">
                  {formatarMoeda(serie[serie.length - 1].entradas)}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Saídas</p>
                <p className="text-sm font-semibold text-red-600">
                  {formatarMoeda(serie[serie.length - 1].saidas)}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Lucro</p>
                <p
                  className={`text-sm font-semibold ${
                    serie[serie.length - 1].lucro >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {formatarMoeda(serie[serie.length - 1].lucro)}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
