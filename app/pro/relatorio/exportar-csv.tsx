'use client'

import { Button } from '@/components/ui/button'
import { formatMoneyLocalidade, translateString, useLanguage, type Locale } from '@/lib/i18n'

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
  dados: any
  mes: string
  nomeNegocio?: string
}) {
  const { locale, localidade } = useLanguage()
  const tr = (s: string) => translateString(s, locale)
  const formatarMoeda = (valor: number, appLocale: Locale = locale) =>
    formatMoneyLocalidade(valor, localidade, appLocale)

  function exportar() {
    const linhas: string[] = []

    // Cabeçalho
    linhas.push(escaparCampo(tr('Relatório Daily Profit')))
    linhas.push(
      `${escaparCampo(tr('Negócio'))};${escaparCampo(nomeNegocio || tr('Meu Negócio'))}`
    )
    linhas.push(`${escaparCampo(tr('Período'))};${escaparCampo(translateString(mes, locale))}`)
    linhas.push(
      `${escaparCampo(tr('Emitido em'))};${escaparCampo(
        new Date().toLocaleString(localidade === 'EUA' ? 'en-US' : locale === 'en' ? 'en-US' : 'pt-BR', {
          timeZone: localidade === 'EUA' ? 'America/New_York' : 'America/Sao_Paulo',
        })
      )}`
    )
    linhas.push('')

    // Resumo
    linhas.push(tr('RESUMO'))
    linhas.push(`${tr('Indicador')};${tr('Valor')}`)
    linhas.push(`${tr('Lucro do negócio')};${escaparCampo(formatarMoeda(dados.negocio.lucro, locale))}`)
    linhas.push(`${tr('Pessoal líquido')};${escaparCampo(formatarMoeda(dados.pessoal.liquido, locale))}`)
    linhas.push(`${tr('Sobrou de verdade')};${escaparCampo(formatarMoeda(dados.sobrouDeVerdade, locale))}`)
    linhas.push('')

    // Movimentações do negócio
    linhas.push(tr('MOVIMENTAÇÕES DO NEGÓCIO'))
    linhas.push(`${tr('Indicador')};${tr('Valor')}`)
    linhas.push(`${tr('Entradas')};${escaparCampo(formatarMoeda(dados.negocio.entrou, locale))}`)
    linhas.push(`${tr('Saídas')};${escaparCampo(formatarMoeda(dados.negocio.saiu, locale))}`)
    linhas.push('')

    // Movimentações pessoais
    linhas.push(tr('MOVIMENTAÇÕES PESSOAIS'))
    linhas.push(`${tr('Indicador')};${tr('Valor')}`)
    linhas.push(`${tr('Entradas')};${escaparCampo(formatarMoeda(dados.pessoal.entrou, locale))}`)
    linhas.push(`${tr('Saídas')};${escaparCampo(formatarMoeda(dados.pessoal.saiu, locale))}`)
    linhas.push('')

    // Categorias — separadas por entrada e saída
    const todasCategorias = Object.entries(dados.porCategoria).map(
      ([nome, valores]: [string, any]) => ({
        nome: nome === 'Sem categoria' ? tr('Sem categoria') : nome,
        entrada: valores.entrada,
        saida: valores.saida,
        saldo: valores.entrada - valores.saida,
      })
    )

    const entradas = todasCategorias
      .filter((c) => c.entrada > 0)
      .sort((a, b) => b.entrada - a.entrada)

    const saidas = todasCategorias
      .filter((c) => c.saida > 0)
      .sort((a, b) => b.saida - a.saida)

    // Seção de entradas por categoria
    if (entradas.length > 0) {
      linhas.push(tr('ENTRADAS POR CATEGORIA'))
      linhas.push(`${tr('Categoria')};${tr('Valor')}`)
      entradas.forEach((c) => {
        linhas.push(
          [escaparCampo(c.nome), escaparCampo(formatarMoeda(c.entrada, locale))].join(';')
        )
      })
      linhas.push(
        `${tr('Total')};${escaparCampo(
          formatarMoeda(entradas.reduce((acc, c) => acc + c.entrada, 0), locale)
        )}`
      )
      linhas.push('')
    }

    // Seção de saídas por categoria
    if (saidas.length > 0) {
      linhas.push(tr('SAÍDAS POR CATEGORIA'))
      linhas.push(`${tr('Categoria')};${tr('Valor')}`)
      saidas.forEach((c) => {
        linhas.push(
          [escaparCampo(c.nome), escaparCampo(`-${formatarMoeda(c.saida, locale)}`)].join(';')
        )
      })
      linhas.push(
        `${tr('Total')};${escaparCampo(
          `-${formatarMoeda(saidas.reduce((acc, c) => acc + c.saida, 0), locale)}`
        )}`
      )
      linhas.push('')
    }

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
