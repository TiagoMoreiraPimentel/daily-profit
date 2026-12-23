'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { readOfxFile, parseOfx, type OfxTransacao } from '@/lib/ofx'
import {
  adivinharMapeamento,
  csvParaTransacoes,
  lerArquivoTexto,
  lerCsv,
  type CsvMapeamento,
  type CsvTabela,
} from '@/lib/csv-extrato'
import { formatDateOnlyLocalidade, formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import {
  JANELA_DIAS,
  conciliar,
  type TransacaoConciliacao,
} from '@/lib/conciliacao'

function addDiasISO(dateISO: string, dias: number): string {
  const d = new Date(`${dateISO}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

function periodoDe(lista: Array<{ data: string }>): { inicio: string; fim: string } | null {
  if (lista.length === 0) return null
  const datas = lista.map((i) => i.data).sort()
  return { inicio: datas[0], fim: datas[datas.length - 1] }
}

type Carteira = { id: string; nome: string }
type Categoria = { id: string; nome: string; natureza?: string | null }
type Natureza = 'negocio' | 'pessoal'
/** Linha da prévia. `natureza` só existe quando o usuário trocou aquela linha. */
type Item = OfxTransacao & { natureza?: Natureza }

function AvisoConciliacao({
  existente,
  forcado,
  onAlternar,
  formatarData,
  formatarMoeda,
}: {
  existente: TransacaoConciliacao
  forcado: boolean
  onAlternar: () => void
  formatarData: (iso: string) => string
  formatarMoeda: (v: number) => string
}) {
  return (
    <div className="mt-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-1.5">
      <p className="text-[11px] text-amber-800">
        Já existe: {formatarData(String(existente.data).slice(0, 10))} ·{' '}
        {existente.descricao || 'Sem descrição'} · {formatarMoeda(Number(existente.valor))}
      </p>
      <label className="flex items-center gap-1.5 mt-1 text-[11px] text-amber-900">
        <input type="checkbox" checked={forcado} onChange={onAlternar} />
        Importar mesmo assim
      </label>
    </div>
  )
}

export function ImportarOfx({ carteiras, categorias }: { carteiras: Carteira[]; categorias: Categoria[] }) {
  const router = useRouter()
  const { locale, localidade } = useLanguage()
  const formatarMoeda = (v: number) => formatMoneyLocalidade(v, localidade, locale)
  const formatarDataLocalidade = (iso: string) => formatDateOnlyLocalidade(iso, localidade)
  const [aberto, setAberto] = useState(false)
  const [arquivoNome, setArquivoNome] = useState('')
  const [itens, setItens] = useState<Item[]>([])
  const [csv, setCsv] = useState<CsvTabela | null>(null)
  const [mapa, setMapa] = useState<CsvMapeamento | null>(null)
  const [ignoradasCsv, setIgnoradasCsv] = useState(0)
  const [erro, setErro] = useState<string | null>(null)
  const [carteiraId, setCarteiraId] = useState('')
  const [natureza, setNatureza] = useState<'negocio' | 'pessoal'>('negocio')
  const [listaCategorias, setListaCategorias] = useState<Categoria[]>(categorias)
  const [categoriaPadrao, setCategoriaPadrao] = useState('')
  const [criandoCategoria, setCriandoCategoria] = useState(false)
  const [novaCategoriaNome, setNovaCategoriaNome] = useState('')
  const [novaCategoriaTipo, setNovaCategoriaTipo] = useState<'entrada' | 'saida'>('saida')
  const [erroCategoria, setErroCategoria] = useState<string | null>(null)
  const [salvandoCategoria, setSalvandoCategoria] = useState(false)
  const [loading, setLoading] = useState(false)
  const [existentes, setExistentes] = useState<TransacaoConciliacao[]>([])
  const [periodoArquivo, setPeriodoArquivo] = useState<{ inicio: string; fim: string } | null>(null)
  const [forcarImportacao, setForcarImportacao] = useState<Set<number>>(new Set())
  const [resultado, setResultado] = useState<{ inseridas: number; duplicadas: number; vinculadas: number; ignoradas: number; periodo_importado?: { inicio: string; fim: string } | null } | null>(null)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !loading) setAberto(false)
    }
    if (aberto) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [aberto, loading])

  const resumo = useMemo(() => {
    const entradas = itens.filter((i) => i.tipo === 'entrada').reduce((a, b) => a + b.valor, 0)
    const saidas = itens.filter((i) => i.tipo === 'saida').reduce((a, b) => a + b.valor, 0)
    return { entradas, saidas }
  }, [itens])

  const categoriasFiltradas = useMemo(
    () => listaCategorias.filter((c) => (c.natureza ?? 'negocio') === natureza),
    [listaCategorias, natureza]
  )
  const categoriasDe = (n: Natureza) => listaCategorias.filter((c) => (c.natureza ?? 'negocio') === n)

  // CSV: refaz a prévia sempre que o mapeamento das colunas muda.
  useEffect(() => {
    if (!csv || !mapa) return
    const { itens: novos, ignoradas } = csvParaTransacoes(csv, mapa)
    const id = window.setTimeout(() => {
      setItens(novos)
      setIgnoradasCsv(ignoradas)
      setPeriodoArquivo(periodoDe(novos))
      setForcarImportacao(new Set())
    }, 0)
    return () => window.clearTimeout(id)
  }, [csv, mapa])

  // Busca os lançamentos do período para conciliar (evitar duplicar o que já existe).
  useEffect(() => {
    if (!carteiraId || !periodoArquivo) return
    const inicio = addDiasISO(periodoArquivo.inicio, -JANELA_DIAS)
    const fim = addDiasISO(periodoArquivo.fim, JANELA_DIAS)
    let cancelado = false

    fetch(`/api/transactions/conciliar?carteira_id=${carteiraId}&inicio=${inicio}&fim=${fim}`)
      .then((r) => (r.ok ? r.json() : { transacoes: [] }))
      .then((d) => {
        if (!cancelado) setExistentes(d.transacoes ?? [])
      })
      .catch(() => {})

    return () => {
      cancelado = true
    }
  }, [carteiraId, periodoArquivo])

  const correspondencias = useMemo(
    () =>
      itens.map((item) =>
        conciliar(
          { data: item.data, tipo: item.tipo, valor: item.valor, descricao: item.descricao },
          existentes
        )
      ),
    [itens, existentes]
  )

  const ehIgnorado = (i: number) => !!correspondencias[i] && !forcarImportacao.has(i)
  const totalIgnorado = itens.reduce((acc, _item, i) => acc + (ehIgnorado(i) ? 1 : 0), 0)
  const totalImportar = itens.length - totalIgnorado
  const vinculosPendentes = itens.reduce((acc, item, i) => {
    const c = correspondencias[i]
    return acc + (c && ehIgnorado(i) && item.external_id ? 1 : 0)
  }, 0)

  function alternarForcar(i: number) {
    setForcarImportacao((prev) => {
      const s = new Set(prev)
      if (s.has(i)) s.delete(i)
      else s.add(i)
      return s
    })
  }

  function trocarNaturezaLinha(idx: number) {
    setItens((prev) =>
      prev.map((p, i) => {
        if (i !== idx) return p
        const nova: Natureza = (p.natureza ?? natureza) === 'negocio' ? 'pessoal' : 'negocio'
        const validos = new Set(categoriasDe(nova).map((c) => c.nome))
        return { ...p, natureza: nova, categoria: p.categoria && validos.has(p.categoria) ? p.categoria : null }
      })
    )
  }

  function mudarNatureza(nova: 'negocio' | 'pessoal') {
    setNatureza(nova)
    const validos = new Set(
      listaCategorias
        .filter((c) => (c.natureza ?? 'negocio') === nova)
        .map((c) => c.nome)
    )
    setCategoriaPadrao((atual) => (validos.has(atual) ? atual : ''))
    // Linhas trocadas à mão mantêm a natureza e a categoria delas.
    setItens((prev) =>
      prev.map((i) =>
        i.natureza
          ? i
          : { ...i, categoria: i.categoria && validos.has(i.categoria) ? i.categoria : null }
      )
    )
    setCriandoCategoria(false)
    setErroCategoria(null)
  }

  async function criarCategoria() {
    const nome = novaCategoriaNome.trim()
    if (!nome) {
      setErroCategoria('Digite o nome da categoria.')
      return
    }
    setSalvandoCategoria(true)
    setErroCategoria(null)
    try {
      const res = await fetch('/api/categorias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, tipo: novaCategoriaTipo, natureza }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErroCategoria(data.error || 'Erro ao criar a categoria.')
        return
      }
      const criada: Categoria = data.categoria ?? { id: nome, nome, natureza }
      setListaCategorias((prev) => [...prev, criada])
      setCategoriaPadrao(criada.nome)
      setCriandoCategoria(false)
      setNovaCategoriaNome('')
    } finally {
      setSalvandoCategoria(false)
    }
  }

  async function onFile(file: File | null) {
    setErro(null)
    setResultado(null)
    setItens([])
    setArquivoNome(file?.name ?? '')
    setCsv(null)
    setMapa(null)
    setIgnoradasCsv(0)
    setExistentes([])
    setPeriodoArquivo(null)
    setForcarImportacao(new Set())
    if (!file) return
    try {
      const text = await lerArquivoTexto(file)
      const ehOfx = /OFXHEADER|<OFX>/i.test(text.slice(0, 2000))
      if (!ehOfx) {
        const tab = lerCsv(text)
        if (tab.linhas.length === 0 || tab.cabecalho.length < 2) {
          setErro('Não consegui ler esse arquivo. Envie o extrato em OFX ou CSV.')
          return
        }
        setCsv(tab)
        setMapa(adivinharMapeamento(tab, localidade))
        return
      }
      // OFX segue com a leitura original (trata a codificação declarada no cabeçalho).
      const parsed = parseOfx(await readOfxFile(file), localidade)
      if (parsed.length === 0) {
        setErro('Não encontrei transações nesse OFX. Verifique se o arquivo é um extrato OFX válido (não OFC/CSV/PDF).')
        return
      }
      setItens(parsed)
      setPeriodoArquivo(periodoDe(parsed))
    } catch (e) {
      console.error(e)
      setErro('Erro ao ler o arquivo.')
    }
  }

  async function importar() {
    if (!carteiraId) { setErro('Selecione uma carteira.'); return }
    if (itens.length === 0) { setErro('Nenhuma transação para importar.'); return }
    if (totalImportar === 0 && vinculosPendentes === 0) {
      setErro('Todas as linhas já estão registradas. Marque “Importar mesmo assim” em alguma delas para importar de novo.')
      return
    }
    setLoading(true)
    setErro(null)
    setResultado(null)
    try {
      const payload = itens
        .map((item, idx) => ({ item, idx }))
        .filter(({ idx }) => !ehIgnorado(idx))
        .map(({ item: i }) => ({
          ...i,
          natureza: i.natureza ?? natureza,
          categoria: i.categoria ?? (i.natureza && i.natureza !== natureza ? null : categoriaPadrao || null),
        }))

      // Grava o external_id do banco no lançamento existente (próxima importação dedupe sozinha).
      const vinculos = itens.flatMap((item, idx) => {
        const c = correspondencias[idx]
        if (!c || !ehIgnorado(idx) || !item.external_id) return []
        return [{ id: c.existente.id, external_id: item.external_id }]
      })

      const res = await fetch('/api/transactions/importar-ofx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ carteira_id: carteiraId, natureza, categoria_padrao: categoriaPadrao || null, origem: csv ? 'csv' : 'ofx', transacoes: payload, vinculos }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErro(data.error || 'Erro ao importar.')
        return
      }
      setResultado({
        inseridas: data.inseridas ?? 0,
        duplicadas: data.duplicadas ?? 0,
        vinculadas: data.vinculadas ?? 0,
        ignoradas: data.ignoradas ?? 0,
        periodo_importado: data.periodo_importado ?? null,
      })
      router.refresh()
    } catch (e) {
      console.error(e)
      setErro('Erro de conexão ao importar.')
    } finally {
      setLoading(false)
    }
  }

  function fechar() {
    if (loading) return
    setAberto(false)
    setErro(null)
    setResultado(null)
    setItens([])
    setArquivoNome('')
    setCsv(null)
    setMapa(null)
  }

  function irParaData(data: string) {
    setAberto(false)
    router.push(`/dashboard?data=${data}`)
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setAberto(true)}>
        Importar extrato
      </Button>

      {aberto && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={fechar}>
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-bold text-zinc-900 tracking-tight">Importar extrato</h2>
                <p className="text-xs text-zinc-500 mt-1">Envie o arquivo OFX ou CSV do banco, confira a prévia, marque o que é negócio ou pessoal e importe para uma carteira.</p>
              </div>
              <button type="button" onClick={fechar} disabled={loading} className="text-zinc-400 hover:text-zinc-900 text-2xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-zinc-100 transition">×</button>
            </div>

            {erro && <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-4">{erro}</div>}
            {resultado && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-3 rounded-lg mb-4">
                <p>
                  Importação concluída: <strong>{resultado.inseridas}</strong> inserida(s), <strong>{resultado.duplicadas}</strong> duplicada(s) ignorada(s){resultado.vinculadas ? <>, <strong>{resultado.vinculadas}</strong> conciliada(s)</> : null}{resultado.ignoradas ? <>, <strong>{resultado.ignoradas}</strong> inválida(s)</> : null}.
                </p>
                {resultado.periodo_importado && (
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <p className="text-xs text-emerald-700">
                      Período: {formatarDataLocalidade(resultado.periodo_importado.inicio)} até {formatarDataLocalidade(resultado.periodo_importado.fim)}.
                    </p>
                    {resultado.inseridas > 0 && (
                      <>
                        <Button type="button" size="sm" variant="outline" onClick={() => irParaData(resultado.periodo_importado!.inicio)}>Ir para início</Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => irParaData(resultado.periodo_importado!.fim)}>Ir para fim</Button>
                      </>
                    )}
                  </div>
                )}
                {resultado.inseridas === 0 && resultado.duplicadas > 0 && (
                  <p className="mt-1 text-xs text-emerald-700">
                    Nenhum lançamento novo foi inserido porque esses itens já existem nesta conta (mesmo external_id).
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="space-y-2">
                <Label htmlFor="arquivo-ofx">Arquivo OFX ou CSV</Label>
                <input
                  id="arquivo-ofx"
                  type="file"
                  accept=".ofx,.OFX,.qfx,.QFX,.csv,.CSV,application/x-ofx,application/ofx,text/csv,text/plain"
                  onChange={(e) => onFile(e.target.files?.[0] ?? null)}
                  disabled={loading}
                  className="block w-full text-sm text-zinc-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-zinc-100 file:text-zinc-700 hover:file:bg-zinc-200"
                />
                {arquivoNome && <p className="text-xs text-zinc-500 truncate">{arquivoNome}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="carteira-ofx">Carteira destino</Label>
                <select
                  id="carteira-ofx"
                  value={carteiraId}
                  onChange={(e) => {
                    setCarteiraId(e.target.value)
                    setExistentes([])
                    setForcarImportacao(new Set())
                  }}
                  disabled={loading}
                  className="flex h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                >
                  <option value="">Selecione...</option>
                  {carteiras.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
                {carteiras.length === 0 && <p className="text-xs text-amber-700">Crie uma carteira em Configurações antes de importar.</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="space-y-2">
                <Label>Natureza dos lançamentos</Label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl max-w-xs">
                  <button type="button" onClick={() => mudarNatureza('negocio')} className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${natureza === 'negocio' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'}`}>💼 Negócio</button>
                  <button type="button" onClick={() => mudarNatureza('pessoal')} className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${natureza === 'pessoal' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'}`}>🏠 Pessoal</button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="categoria-padrao-ofx">Categoria padrão (opcional)</Label>
                <select
                  id="categoria-padrao-ofx"
                  value={categoriaPadrao}
                  onChange={(e) => setCategoriaPadrao(e.target.value)}
                  disabled={loading}
                  className="flex h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                >
                  <option value="">Sem categoria</option>
                  {categoriasFiltradas.map((c) => <option key={c.id} value={c.nome}>{c.nome}</option>)}
                </select>
                {categoriasFiltradas.length === 0 && (
                  <p className="text-xs text-zinc-500">Nenhuma categoria desta natureza ainda.</p>
                )}

                {!criandoCategoria ? (
                  <button
                    type="button"
                    onClick={() => { setCriandoCategoria(true); setErroCategoria(null) }}
                    className="text-xs font-medium text-emerald-600 hover:underline"
                  >
                    + Nova categoria
                  </button>
                ) : (
                  <div className="mt-1 rounded-lg border border-zinc-200 p-3 space-y-2">
                    <Input
                      value={novaCategoriaNome}
                      onChange={(e) => setNovaCategoriaNome(e.target.value)}
                      placeholder="Nome da categoria"
                      disabled={salvandoCategoria}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => setNovaCategoriaTipo('entrada')} className={`h-9 rounded-lg text-sm font-medium border ${novaCategoriaTipo === 'entrada' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-zinc-700 border-zinc-200'}`}>Entrada</button>
                      <button type="button" onClick={() => setNovaCategoriaTipo('saida')} className={`h-9 rounded-lg text-sm font-medium border ${novaCategoriaTipo === 'saida' ? 'bg-red-600 text-white border-red-600' : 'bg-white text-zinc-700 border-zinc-200'}`}>Saída</button>
                    </div>
                    {erroCategoria && <p className="text-xs text-red-600">{erroCategoria}</p>}
                    <div className="flex justify-end gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => setCriandoCategoria(false)} disabled={salvandoCategoria}>Cancelar</Button>
                      <Button type="button" size="sm" variant="brand" onClick={criarCategoria} disabled={salvandoCategoria}>
                        {salvandoCategoria ? 'Criando...' : 'Criar'}
                      </Button>
                    </div>
                  </div>
                )}

                <p className="text-xs text-zinc-500">Você pode ajustar categoria por lançamento na prévia.</p>
              </div>
            </div>

            {csv && mapa && (
              <div className="mb-4 rounded-xl border border-zinc-200 p-4">
                <p className="text-sm font-medium text-zinc-900 mb-1">Colunas do arquivo</p>
                <p className="text-xs text-zinc-500 mb-3">Já deixamos um palpite. Confira se a prévia abaixo bate com o extrato.</p>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    ['data', 'Data'],
                    ['descricao', 'Descrição'],
                    ['valor', 'Valor'],
                  ] as const).map(([campo, rotulo]) => (
                    <label key={campo} className="text-xs text-zinc-600 space-y-1">
                      <span>{rotulo}</span>
                      <select
                        value={campo === 'valor' && mapa.valor < 0 ? 'separado' : String(mapa[campo])}
                        onChange={(e) => {
                          const v = e.target.value
                          if (campo === 'valor' && v === 'separado') {
                            setMapa({ ...mapa, valor: -1, debito: Math.max(0, mapa.debito), credito: Math.max(0, mapa.credito) })
                          } else setMapa({ ...mapa, [campo]: Number(v) })
                        }}
                        className="w-full h-9 rounded-lg border border-zinc-300 bg-white px-2 text-sm text-zinc-900"
                      >
                        {csv.cabecalho.map((c, i) => <option key={i} value={i} data-no-translate="">{c}</option>)}
                        {campo === 'valor' && <option value="separado">Débito e crédito separados</option>}
                      </select>
                    </label>
                  ))}
                  {mapa.valor < 0 && ([
                    ['debito', 'Débito (saídas)'],
                    ['credito', 'Crédito (entradas)'],
                  ] as const).map(([campo, rotulo]) => (
                    <label key={campo} className="text-xs text-zinc-600 space-y-1">
                      <span>{rotulo}</span>
                      <select
                        value={String(mapa[campo])}
                        onChange={(e) => setMapa({ ...mapa, [campo]: Number(e.target.value) })}
                        className="w-full h-9 rounded-lg border border-zinc-300 bg-white px-2 text-sm text-zinc-900"
                      >
                        {csv.cabecalho.map((c, i) => <option key={i} value={i} data-no-translate="">{c}</option>)}
                      </select>
                    </label>
                  ))}
                  <label className="text-xs text-zinc-600 space-y-1">
                    <span>Formato da data</span>
                    <select
                      value={mapa.formatoData}
                      onChange={(e) => setMapa({ ...mapa, formatoData: e.target.value as CsvMapeamento['formatoData'] })}
                      className="w-full h-9 rounded-lg border border-zinc-300 bg-white px-2 text-sm text-zinc-900"
                    >
                      <option value="dmy">Dia/mês/ano</option>
                      <option value="mdy">Mês/dia/ano</option>
                      <option value="iso">Ano-mês-dia</option>
                    </select>
                  </label>
                </div>
                {mapa.valor >= 0 && (
                  <label className="flex items-center gap-2 text-xs text-zinc-600 mt-3">
                    <input type="checkbox" checked={mapa.inverterSinal} onChange={(e) => setMapa({ ...mapa, inverterSinal: e.target.checked })} />
                    <span>Gastos aparecem como valor positivo no arquivo</span>
                  </label>
                )}
                {ignoradasCsv > 0 && (
                  <p className="text-xs text-amber-700 mt-2"><span>{ignoradasCsv}</span> <span>linha(s) sem data ou valor serão ignoradas.</span></p>
                )}
              </div>
            )}

            {itens.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
                  <p className="text-sm font-medium text-zinc-900">{`Prévia (${itens.length})`}</p>
                  <p className="text-xs text-zinc-500 flex items-center gap-2 flex-wrap">
                    <span className="text-emerald-600 font-medium">+{formatarMoeda(resumo.entradas)}</span>
                    <span>·</span>
                    <span className="text-red-600 font-medium">-{formatarMoeda(resumo.saidas)}</span>
                    {totalIgnorado > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-amber-700 font-medium">
                          Já registradas: {totalIgnorado}
                        </span>
                      </>
                    )}
                  </p>
                </div>
                {/* Celular: um cartão por lançamento (a tabela cortava categoria e valor em 390px). */}
                <ul className="md:hidden space-y-2 max-h-96 overflow-y-auto">
                  {itens.slice(0, 200).map((t, i) => (
                    <li key={`m-${t.external_id ?? 'semid'}-${i}`} className="border border-zinc-200 rounded-lg p-3">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs text-zinc-500">{formatarDataLocalidade(t.data)}</span>
                        <span className={`text-sm font-semibold whitespace-nowrap ${t.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}`}>
                          {t.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(t.valor)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <button
                          type="button"
                          onClick={() => trocarNaturezaLinha(i)}
                          aria-label={(t.natureza ?? natureza) === 'negocio' ? 'Negócio (toque para trocar)' : 'Pessoal (toque para trocar)'}
                          className={`h-9 shrink-0 px-2 rounded-lg border text-sm ${t.natureza ? 'border-emerald-400 bg-emerald-50' : 'border-zinc-200 bg-white'}`}
                        >
                          {(t.natureza ?? natureza) === 'negocio' ? '💼 Negócio' : '🏠 Pessoal'}
                        </button>
                        <input
                          value={t.descricao}
                          aria-label="Descrição"
                          onChange={(e) => {
                            const v = e.target.value
                            setItens((prev) => prev.map((p, idx) => idx === i ? { ...p, descricao: v } : p))
                          }}
                          className="min-w-0 flex-1 h-9 rounded-lg border border-zinc-200 px-2 text-sm"
                        />
                      </div>
                      <select
                        value={t.categoria ?? categoriaPadrao ?? ''}
                        aria-label="Categoria"
                        onChange={(e) => {
                          const v = e.target.value
                          setItens((prev) => prev.map((p, idx) => idx === i ? { ...p, categoria: v || null } : p))
                        }}
                        className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2 text-sm"
                      >
                        <option value="">Sem categoria</option>
                        {categoriasDe(t.natureza ?? natureza).map((c) => <option key={c.id} value={c.nome}>{c.nome}</option>)}
                      </select>
                      {correspondencias[i] && (
                        <AvisoConciliacao
                          existente={correspondencias[i]!.existente}
                          forcado={forcarImportacao.has(i)}
                          onAlternar={() => alternarForcar(i)}
                          formatarData={formatarDataLocalidade}
                          formatarMoeda={formatarMoeda}
                        />
                      )}
                    </li>
                  ))}
                </ul>
                <div className="hidden md:block border border-zinc-200 rounded-lg overflow-hidden max-h-72 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-zinc-50 sticky top-0">
                      <tr className="text-left text-xs text-zinc-500">
                        <th className="px-3 py-2">Data</th>
                        <th className="px-3 py-2" title="Negócio ou pessoal">Tipo</th>
                        <th className="px-3 py-2">Descrição</th>
                        <th className="px-3 py-2">Categoria</th>
                        <th className="px-3 py-2 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {itens.slice(0, 200).map((t, i) => (
                        <tr key={`${t.external_id ?? 'semid'}-${i}`}>
                          <td className="px-3 py-2 whitespace-nowrap text-zinc-600">{formatarDataLocalidade(t.data)}</td>
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => trocarNaturezaLinha(i)}
                              title={(t.natureza ?? natureza) === 'negocio' ? 'Negócio (toque para trocar)' : 'Pessoal (toque para trocar)'}
                              aria-label={(t.natureza ?? natureza) === 'negocio' ? 'Negócio (toque para trocar)' : 'Pessoal (toque para trocar)'}
                              className={`h-8 w-8 rounded-lg border text-base ${t.natureza ? 'border-emerald-400 bg-emerald-50' : 'border-zinc-200 bg-white'}`}
                            >
                              {(t.natureza ?? natureza) === 'negocio' ? '💼' : '🏠'}
                            </button>
                          </td>
                          <td className="px-3 py-2 text-zinc-800 min-w-[180px]">
                            <input
                              value={t.descricao}
                              onChange={(e) => {
                                const v = e.target.value
                                setItens((prev) => prev.map((p, idx) => idx === i ? { ...p, descricao: v } : p))
                              }}
                              className="w-full bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-emerald-500 focus:outline-none text-sm py-0.5"
                            />
                            {correspondencias[i] && (
                              <AvisoConciliacao
                                existente={correspondencias[i]!.existente}
                                forcado={forcarImportacao.has(i)}
                                onAlternar={() => alternarForcar(i)}
                                formatarData={formatarDataLocalidade}
                                formatarMoeda={formatarMoeda}
                              />
                            )}
                          </td>
                          <td className="px-3 py-2 min-w-[150px]">
                            <select
                              value={t.categoria ?? categoriaPadrao ?? ''}
                              onChange={(e) => {
                                const v = e.target.value
                                setItens((prev) => prev.map((p, idx) => idx === i ? { ...p, categoria: v || null } : p))
                              }}
                              className="w-full h-8 rounded border border-zinc-200 bg-white px-2 text-xs"
                            >
                              <option value="">Sem categoria</option>
                              {categoriasDe(t.natureza ?? natureza).map((c) => <option key={c.id} value={c.nome}>{c.nome}</option>)}
                            </select>
                          </td>
                          <td className={`px-3 py-2 text-right whitespace-nowrap font-medium ${t.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-600'}`}>
                            {t.tipo === 'entrada' ? '+' : '-'} {formatarMoeda(t.valor)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {itens.length > 200 && <p className="text-xs text-zinc-500 mt-2">Mostrando 200 de {itens.length} na prévia (edição/categoria nesta lista). Todas serão importadas.</p>}
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={fechar} disabled={loading}>Fechar</Button>
              <Button type="button" variant="brand" onClick={importar} disabled={loading || itens.length === 0 || !carteiraId || (totalImportar === 0 && vinculosPendentes === 0)}>
                {loading
                  ? 'Importando...'
                  : totalImportar > 0
                    ? `Importar (${totalImportar})`
                    : 'Conciliar sem importar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}