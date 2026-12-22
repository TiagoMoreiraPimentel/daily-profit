'use client'

import { resolverFuso } from '@/lib/date'
import { Button } from '@/components/ui/button'
import { formatMoneyLocalidade, translateString, useLanguage, type Locale } from '@/lib/i18n'
import type { CategoriaResumo, RelatorioDados } from './tipos'

function escaparCampo(valor: string) {
  if (valor.includes(';') || valor.includes('\n') || valor.includes('"')) {
    return `"${valor.replace(/"/g, '""')}"`
  }
  return valor
}

export function ExportarCSV({
  dados,
  mes,
  nomeNegocio,
}: {
  dados: RelatorioDados
  mes: string
  nomeNegocio?: string
}) {
  const { locale, localidade, fuso } = useLanguage()
  const tr = (s: string) => translateString(s, locale)
  const formatarMoeda = (valor: number, appLocale: Locale = locale) =>
    formatMoneyLocalidade(valor, localidade, appLocale)

  function exportar() {
    const linhas: string[] = []

    // Cabeçalho
    linhas.push(escaparCampo(tr('Relatório Daily Profit')))
    linhas.push(`${escaparCampo(tr('Negócio'))};${escaparCampo(nomeNegocio || tr('Meu Negócio'))}`)
    linhas.push(`${escaparCampo(tr('Período'))};${escaparCampo(translateString(mes, locale))}`)
    linhas.push(
      `${escaparCampo(tr('Emitido em'))};${escaparCampo(
        new Date().toLocaleString(
          localidade === 'EUA' ? 'en-US' : locale === 'en' ? 'en-US' : 'pt-BR',
          { timeZone: resolverFuso(localidade, fuso) }
        )
      )}`
    )
    linhas.push('')

    // Resumo
    linhas.push(tr('RESUMO'))
    linhas.push(`${tr('Indicador')};${tr('Valor')}`)
    linhas.push(`${tr('Sobrou de verdade')};${escaparCampo(formatarMoeda(dados.sobrouDeVerdade))}`)
    linhas.push(`${tr('Lucro do negócio')};${escaparCampo(formatarMoeda(dados.negocio.resultado))}`)
    linhas.push(`${tr('Pessoal líquido')};${escaparCampo(formatarMoeda(dados.pessoal.resultado))}`)
    linhas.push(`${tr('Margem do negócio')};${escaparCampo(`${new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'pt-BR', { maximumFractionDigits: 1 }).format(dados.negocio.margem)}%`)}`)
    linhas.push(`${tr('Ticket médio (negócio)')};${escaparCampo(formatarMoeda(dados.negocio.ticketMedio))}`)
    linhas.push(`${tr('Ticket médio (pessoal)')};${escaparCampo(formatarMoeda(dados.pessoal.ticketMedio))}`)
    linhas.push('')

    // Movimentações do negócio
    linhas.push(tr('MOVIMENTAÇÕES DO NEGÓCIO'))
    linhas.push(`${tr('Indicador')};${tr('Valor')}`)
    linhas.push(`${tr('Entradas')};${escaparCampo(formatarMoeda(dados.negocio.entradas))}`)
    linhas.push(`${tr('Saídas')};${escaparCampo(formatarMoeda(dados.negocio.saidas))}`)
    linhas.push(`${tr('Transações')};${dados.negocio.transacoes}`)
    linhas.push('')

    // Movimentações pessoais
    linhas.push(tr('MOVIMENTAÇÕES PESSOAIS'))
    linhas.push(`${tr('Indicador')};${tr('Valor')}`)
    linhas.push(`${tr('Entradas')};${escaparCampo(formatarMoeda(dados.pessoal.entradas))}`)
    linhas.push(`${tr('Saídas')};${escaparCampo(formatarMoeda(dados.pessoal.saidas))}`)
    linhas.push(`${tr('Transações')};${dados.pessoal.transacoes}`)
    linhas.push('')

    function categorias(titulo: string, lista: CategoriaResumo[]) {
      const todas = lista.map((c) => ({
        nome: c.nome === 'Sem categoria' ? tr('Sem categoria') : c.nome,
        entrada: c.entrada,
        saida: c.saida,
      }))

      const entradas = todas.filter((c) => c.entrada > 0).sort((a, b) => b.entrada - a.entrada)
      const saidas = todas.filter((c) => c.saida > 0).sort((a, b) => b.saida - a.saida)

      if (entradas.length > 0) {
        linhas.push(`${tr('ENTRADAS POR CATEGORIA')} — ${titulo}`)
        linhas.push(`${tr('Categoria')};${tr('Valor')}`)
        entradas.forEach((c) => {
          linhas.push([escaparCampo(c.nome), escaparCampo(formatarMoeda(c.entrada))].join(';'))
        })
        linhas.push(
          `${tr('Total')};${escaparCampo(
            formatarMoeda(entradas.reduce((acc, c) => acc + c.entrada, 0))
          )}`
        )
        linhas.push('')
      }

      if (saidas.length > 0) {
        linhas.push(`${tr('SAÍDAS POR CATEGORIA')} — ${titulo}`)
        linhas.push(`${tr('Categoria')};${tr('Valor')}`)
        saidas.forEach((c) => {
          linhas.push(
            [escaparCampo(c.nome), escaparCampo(`-${formatarMoeda(c.saida)}`)].join(';')
          )
        })
        linhas.push(
          `${tr('Total')};${escaparCampo(
            `-${formatarMoeda(saidas.reduce((acc, c) => acc + c.saida, 0))}`
          )}`
        )
        linhas.push('')
      }
    }

    categorias(tr('Negócio'), dados.porCategoria.negocio)
    categorias(tr('Pessoal'), dados.porCategoria.pessoal)

    // Rodapé
    linhas.push(tr('Gerado por Daily Profit — dailyprofit.com.br'))

    // BOM UTF-8
    const BOM = String.fromCharCode(0xFEFF)
    const csv = BOM + linhas.join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `daily-profit-${mes.replace(/[^\w\d-]+/g, '-').replace(/-+/g, '-').toLowerCase()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={exportar}
      className="bg-white text-zinc-900 border-zinc-300 hover:bg-zinc-50"
    >
      📥 Exportar CSV
    </Button>
  )
}
