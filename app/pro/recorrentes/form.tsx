'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DateField } from '@/components/date-field'
import { getHojeLocalidade } from '@/lib/date'
import { useLanguage } from '@/lib/i18n'
import { parseOfxAmountEUA } from '@/lib/ofx'

type Frequencia = 'mensal' | 'parcelado' | 'unico'

export function RecorrentesForm({
  tenantId,
  onSucesso,
}: {
  tenantId: string
  onSucesso?: () => void
}) {
  const router = useRouter()
  const { localidade, fuso } = useLanguage()
  const currencySymbol = localidade === 'EUA' ? '$' : 'R$'

  const [tipo, setTipo] = useState<'entrada' | 'saida'>('saida')
  const [natureza, setNatureza] = useState<'negocio' | 'pessoal'>('negocio')
  const [frequencia, setFrequencia] = useState<Frequencia>('mensal')
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [diaDoMes, setDiaDoMes] = useState('5')
  const [dataInicio, setDataInicio] = useState(getHojeLocalidade(localidade, new Date(), fuso))
  const [totalParcelas, setTotalParcelas] = useState('2')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErro(null)
    setSucesso(false)

    const valorNumerico =
      localidade === 'EUA'
        ? (parseOfxAmountEUA(valor) ?? Number.NaN)
        : parseFloat(valor.replace(',', '.'))
    if (isNaN(valorNumerico) || valorNumerico <= 0) {
      setErro('Digite um valor válido maior que zero.')
      setLoading(false)
      return
    }

    if (!descricao.trim()) {
      setErro('Digite uma descrição.')
      setLoading(false)
      return
    }

    const payload: Record<string, any> = {
      tipo,
      natureza,
      descricao: descricao.trim(),
      valor: valorNumerico,
      ativo: true,
      frequencia,
    }

    if (frequencia === 'mensal') {
      const dia = parseInt(diaDoMes)
      if (isNaN(dia) || dia < 1 || dia > 31) {
        setErro('O dia do mês deve ser entre 1 e 31.')
        setLoading(false)
        return
      }
      payload.dia_do_mes = dia
      payload.data_inicio = null
      payload.total_parcelas = null
      payload.parcelas_pagas = 0
    }

    if (frequencia === 'parcelado') {
      const dia = parseInt(diaDoMes)
      const parcelas = parseInt(totalParcelas)
      if (isNaN(dia) || dia < 1 || dia > 31) {
        setErro('O dia do mês deve ser entre 1 e 31.')
        setLoading(false)
        return
      }
      if (isNaN(parcelas) || parcelas < 2 || parcelas > 360) {
        setErro('Informe a quantidade de parcelas (mínimo 2).')
        setLoading(false)
        return
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dataInicio)) {
        setErro('Informe a data da primeira parcela.')
        setLoading(false)
        return
      }
      payload.dia_do_mes = dia
      payload.data_inicio = dataInicio
      payload.total_parcelas = parcelas
      payload.parcelas_pagas = 0
    }

    if (frequencia === 'unico') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dataInicio)) {
        setErro('Informe a data prevista.')
        setLoading(false)
        return
      }
      const dia = Number(dataInicio.split('-')[2])
      payload.dia_do_mes = Number.isFinite(dia) ? dia : 1
      payload.data_inicio = dataInicio
      payload.total_parcelas = 1
      payload.parcelas_pagas = 0
    }

    const res = await fetch('/api/pro/recorrentes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok) {
      console.error('Erro ao cadastrar recorrente:', data)
      setErro(data.error || 'Erro ao salvar. Tente novamente. (Se o banco ainda não foi atualizado, rode o SQL de migração.)')
      setLoading(false)
      return
    }

    setDescricao('')
    setValor('')
    setDiaDoMes('5')
    setDataInicio(getHojeLocalidade(localidade, new Date(), fuso))
    setTotalParcelas('2')
    setFrequencia('mensal')
    setSucesso(true)
    setLoading(false)

    onSucesso?.()
    router.refresh()
    setTimeout(() => setSucesso(false), 2500)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTipo('entrada')}
          className={`py-3 px-4 rounded-md font-medium transition-colors ${
            tipo === 'entrada'
              ? 'bg-green-600 text-white'
              : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
          }`}
        >
          ↑ Entrada
        </button>
        <button
          type="button"
          onClick={() => setTipo('saida')}
          className={`py-3 px-4 rounded-md font-medium transition-colors ${
            tipo === 'saida'
              ? 'bg-red-600 text-white'
              : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
          }`}
        >
          ↓ Saída
        </button>
      </div>

      <div className="space-y-2">
        <Label>Natureza</Label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setNatureza('negocio')}
            className={`py-2 px-3 rounded-md text-sm font-medium border transition-colors ${
              natureza === 'negocio'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
            }`}
          >
            💼 Negócio
          </button>
          <button
            type="button"
            onClick={() => setNatureza('pessoal')}
            className={`py-2 px-3 rounded-md text-sm font-medium border transition-colors ${
              natureza === 'pessoal'
                ? 'bg-violet-600 text-white border-violet-600'
                : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
            }`}
          >
            🏠 Pessoal
          </button>
        </div>
        <p className="text-xs text-zinc-500">
          Define em qual previsão o lançamento entra (negócio ou pessoal).
        </p>
      </div>

      <div className="space-y-2">
        <Label>Tipo de lançamento</Label>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setFrequencia('mensal')}
            className={`py-2 px-2 rounded-md text-sm font-medium border transition-colors ${
              frequencia === 'mensal'
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
            }`}
          >
            Recorrente
          </button>
          <button
            type="button"
            onClick={() => setFrequencia('parcelado')}
            className={`py-2 px-2 rounded-md text-sm font-medium border transition-colors ${
              frequencia === 'parcelado'
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
            }`}
          >
            Parcelado
          </button>
          <button
            type="button"
            onClick={() => setFrequencia('unico')}
            className={`py-2 px-2 rounded-md text-sm font-medium border transition-colors ${
              frequencia === 'unico'
                ? 'bg-zinc-900 text-white border-zinc-900'
                : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
            }`}
          >
            Uma vez
          </button>
        </div>
        <p className="text-xs text-zinc-500">
          {frequencia === 'mensal' && 'Repete todo mês no mesmo dia.'}
          {frequencia === 'parcelado' && 'Repete por um número de parcelas (ex.: 130 em 7x).'}
          {frequencia === 'unico' && 'Acontece só uma vez, em qualquer data.'}
        </p>
      </div>

      {erro && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded">
          {erro}
        </div>
      )}

      {sucesso && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm p-3 rounded">
          Lançamento futuro cadastrado!
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="descricao">Descrição</Label>
        <Input
          id="descricao"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder={frequencia === 'parcelado' ? 'Ex: Cartão de crédito' : 'Ex: Aluguel / Recebimento'}
          required
          disabled={loading}
        />
      </div>

      <div className={`grid gap-3 ${frequencia === 'parcelado' ? 'grid-cols-2' : 'grid-cols-2'}`}>
        <div className="space-y-2">
          <Label htmlFor="valor">
            {frequencia === 'parcelado' ? 'Valor da parcela' : 'Valor'} ({currencySymbol})
          </Label>
          <Input
            id="valor"
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder={localidade === 'EUA' ? '0.00' : '0,00'}
            required
            disabled={loading}
          />
        </div>

        {frequencia !== 'unico' ? (
          <div className="space-y-2">
            <Label htmlFor="dia">Dia do mês</Label>
            <Input
              id="dia"
              type="number"
              min={1}
              max={31}
              value={diaDoMes}
              onChange={(e) => setDiaDoMes(e.target.value)}
              required
              disabled={loading}
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="dataInicio">Data prevista</Label>
            <DateField
              id="dataInicio"
              value={dataInicio}
              onChange={setDataInicio}
              disabled={loading}
            />
          </div>
        )}
      </div>

      {frequencia === 'parcelado' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="totalParcelas">Qtd. de parcelas</Label>
            <Input
              id="totalParcelas"
              type="number"
              min={2}
              max={360}
              value={totalParcelas}
              onChange={(e) => setTotalParcelas(e.target.value)}
              required
              disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dataInicioParcelado">Primeira parcela</Label>
            <DateField
              id="dataInicioParcelado"
              value={dataInicio}
              onChange={setDataInicio}
              disabled={loading}
            />
          </div>
        </div>
      )}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? 'Salvando...' : 'Cadastrar lançamento'}
      </Button>
    </form>
  )
}
