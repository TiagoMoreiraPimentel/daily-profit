'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DateField } from '@/components/date-field'
import { getHojeLocalidade } from '@/lib/date'
import { formatDateOnlyLocalidade, formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import { parseOfxAmountEUA } from '@/lib/ofx'

type Carteira = { id: string; nome: string }
type Transferencia = {
  id: string
  valor: number | string
  data: string
  descricao?: string | null
  carteira_origem_id: string
  carteira_destino_id: string
}

export function TransferenciaAcoes({
  carteiras,
  transferencias,
  rotulo,
  destinoInicial,
  valorInicial,
}: {
  carteiras: Carteira[]
  transferencias: Transferencia[]
  rotulo: string
  destinoInicial?: string | null
  valorInicial?: number
}) {
  const router = useRouter()
  const { locale, localidade, fuso } = useLanguage()
  const money = (v: number) => formatMoneyLocalidade(v, localidade, locale)

  const [aberto, setAberto] = useState(false)
  const [origem, setOrigem] = useState('')
  const [destino, setDestino] = useState('')
  const [valor, setValor] = useState('')
  const [data, setData] = useState(getHojeLocalidade(localidade, new Date(), fuso))
  const [descricao, setDescricao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  function abrir() {
    setOrigem('')
    setDestino(destinoInicial ?? '')
    setValor(
      valorInicial
        ? localidade === 'EUA'
          ? valorInicial.toFixed(2)
          : valorInicial.toFixed(2).replace('.', ',')
        : ''
    )
    setData(getHojeLocalidade(localidade, new Date(), fuso))
    setDescricao('')
    setErro(null)
    setAberto(true)
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    const numero =
      localidade === 'EUA'
        ? parseOfxAmountEUA(valor)
        : parseFloat(valor.replace(',', '.'))

    if (!origem || !destino) return setErro('Selecione a carteira de origem e a de destino.')
    if (origem === destino) return setErro('A origem e o destino devem ser diferentes.')
    if (numero === null || !Number.isFinite(numero) || numero <= 0) {
      return setErro('Informe um valor maior que zero.')
    }

    setSalvando(true)
    setErro(null)
    try {
      const res = await fetch('/api/transferencias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carteira_origem_id: origem,
          carteira_destino_id: destino,
          valor: numero,
          data,
          descricao,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErro(json.error || 'Erro ao salvar a transferência.')
        return
      }
      setAberto(false)
      router.refresh()
    } finally {
      setSalvando(false)
    }
  }

  async function remover(id: string) {
    if (!confirm('Excluir esta transferência?')) return
    await fetch(`/api/transferencias?id=${id}`, { method: 'DELETE' })
    router.refresh()
  }

  const nome = (id: string) => carteiras.find((c) => c.id === id)?.nome ?? '—'

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={abrir}>
        {rotulo}
      </Button>

      {aberto && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => !salvando && setAberto(false)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <h3 className="text-base font-semibold text-zinc-900">Transferir entre carteiras</h3>
              <button type="button" onClick={() => !salvando && setAberto(false)} className="text-zinc-400 hover:text-zinc-700 text-xl leading-none">×</button>
            </div>

            {erro && (
              <div className="mb-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">{erro}</div>
            )}

            <form onSubmit={salvar} className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="transfOrigem">De</Label>
                <select
                  id="transfOrigem"
                  value={origem}
                  onChange={(e) => setOrigem(e.target.value)}
                  disabled={salvando}
                  className="flex h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                >
                  <option value="">Selecione...</option>
                  {carteiras.map((c) => (
                    <option key={c.id} value={c.id} disabled={c.id === destino}>{c.nome}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="transfDestino">Para</Label>
                <select
                  id="transfDestino"
                  value={destino}
                  onChange={(e) => setDestino(e.target.value)}
                  disabled={salvando}
                  className="flex h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                >
                  <option value="">Selecione...</option>
                  {carteiras.map((c) => (
                    <option key={c.id} value={c.id} disabled={c.id === origem}>{c.nome}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="transfValor">Valor</Label>
                  <Input
                    id="transfValor"
                    inputMode="decimal"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    placeholder={localidade === 'EUA' ? '0.00' : '0,00'}
                    disabled={salvando}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="transfData">Data</Label>
                  <DateField id="transfData" value={data} onChange={setData} disabled={salvando} className="w-full" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="transfDescricao">Descrição (opcional)</Label>
                <Input
                  id="transfDescricao"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  disabled={salvando}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setAberto(false)} disabled={salvando}>
                  Cancelar
                </Button>
                <Button type="submit" variant="brand" disabled={salvando}>
                  {salvando ? 'Transferindo...' : 'Transferir'}
                </Button>
              </div>
            </form>

            {transferencias.length > 0 && (
              <div className="mt-5 border-t border-zinc-100 pt-3">
                <p className="text-xs font-medium text-zinc-700 mb-2">Últimas transferências</p>
                <ul className="space-y-1.5">
                  {transferencias.slice(0, 5).map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                      <span className="truncate">
                        {formatDateOnlyLocalidade(String(t.data).slice(0, 10), localidade)} · {nome(t.carteira_origem_id)} → {nome(t.carteira_destino_id)}
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        <b className="text-zinc-700">{money(Number(t.valor))}</b>
                        <button type="button" onClick={() => remover(t.id)} className="text-zinc-400 hover:text-red-600">×</button>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
