'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { readOfxFile, parseOfx, type OfxTransacao } from '@/lib/ofx'
import { formatDateOnlyLocalidade, formatMoneyLocalidade, useLanguage } from '@/lib/i18n'

type Carteira = { id: string; nome: string }
type Categoria = { id: string; nome: string; natureza?: string | null }

export function ImportarOfx({ carteiras, categorias }: { carteiras: Carteira[]; categorias: Categoria[] }) {
  const router = useRouter()
  const { locale, localidade } = useLanguage()
  const formatarMoeda = (v: number) => formatMoneyLocalidade(v, localidade, locale)
  const formatarDataLocalidade = (iso: string) => formatDateOnlyLocalidade(iso, localidade)
  const [aberto, setAberto] = useState(false)
  const [arquivoNome, setArquivoNome] = useState('')
  const [itens, setItens] = useState<OfxTransacao[]>([])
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
  const [resultado, setResultado] = useState<{ inseridas: number; duplicadas: number; ignoradas: number; periodo_importado?: { inicio: string; fim: string } | null } | null>(null)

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

  function mudarNatureza(nova: 'negocio' | 'pessoal') {
    setNatureza(nova)
    const validos = new Set(
      listaCategorias
        .filter((c) => (c.natureza ?? 'negocio') === nova)
        .map((c) => c.nome)
    )
    setCategoriaPadrao((atual) => (validos.has(atual) ? atual : ''))
    setItens((prev) =>
      prev.map((i) => ({
        ...i,
        categoria: i.categoria && validos.has(i.categoria) ? i.categoria : null,
      }))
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
    if (!file) return
    try {
      const text = await readOfxFile(file)
      const parsed = parseOfx(text, localidade)
      if (parsed.length === 0) {
        setErro('Não encontrei transações nesse OFX. Verifique se o arquivo é um extrato OFX válido (não OFC/CSV/PDF).')
        return
      }
      setItens(parsed)
    } catch (e) {
      console.error(e)
      setErro('Erro ao ler o arquivo OFX.')
    }
  }

  async function importar() {
    if (!carteiraId) { setErro('Selecione uma carteira.'); return }
    if (itens.length === 0) { setErro('Nenhuma transação para importar.'); return }
    setLoading(true)
    setErro(null)
    setResultado(null)
    try {
      const payload = itens.map((i) => ({ ...i, categoria: i.categoria ?? (categoriaPadrao || null) }))
      const res = await fetch('/api/transactions/importar-ofx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ carteira_id: carteiraId, natureza, categoria_padrao: categoriaPadrao || null, transacoes: payload }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErro(data.error || 'Erro ao importar.')
        return
      }
      setResultado({
        inseridas: data.inseridas ?? 0,
        duplicadas: data.duplicadas ?? 0,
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
  }

  function irParaData(data: string) {
    setAberto(false)
    router.push(`/dashboard?data=${data}`)
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setAberto(true)}>
        Importar OFX
      </Button>

      {aberto && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={fechar}>
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-bold text-zinc-900 tracking-tight">Importar extrato OFX</h2>
                <p className="text-xs text-zinc-500 mt-1">Selecione o arquivo do banco, confira a prévia, ajuste categoria e importe para uma carteira.</p>
              </div>
              <button type="button" onClick={fechar} disabled={loading} className="text-zinc-400 hover:text-zinc-900 text-2xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-zinc-100 transition">×</button>
            </div>

            {erro && <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-4">{erro}</div>}
            {resultado && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-3 rounded-lg mb-4">
                <p>
                  Importação concluída: <strong>{resultado.inseridas}</strong> inserida(s), <strong>{resultado.duplicadas}</strong> duplicada(s) ignorada(s){resultado.ignoradas ? <>, <strong>{resultado.ignoradas}</strong> inválida(s)</> : null}.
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
                <Label htmlFor="arquivo-ofx">Arquivo OFX</Label>
                <input
                  id="arquivo-ofx"
                  type="file"
                  accept=".ofx,.OFX,.qfx,.QFX,application/x-ofx,application/ofx,text/plain"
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
                  onChange={(e) => setCarteiraId(e.target.value)}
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

            {itens.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
                  <p className="text-sm font-medium text-zinc-900">Prévia ({itens.length} transações)</p>
                  <p className="text-xs text-zinc-500">
                    <span className="text-emerald-600 font-medium">+{formatarMoeda(resumo.entradas)}</span>
                    {' · '}
                    <span className="text-red-600 font-medium">-{formatarMoeda(resumo.saidas)}</span>
                  </p>
                </div>
                <div className="border border-zinc-200 rounded-lg overflow-hidden max-h-72 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-zinc-50 sticky top-0">
                      <tr className="text-left text-xs text-zinc-500">
                        <th className="px-3 py-2">Data</th>
                        <th className="px-3 py-2">Descrição</th>
                        <th className="px-3 py-2">Categoria</th>
                        <th className="px-3 py-2 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {itens.slice(0, 200).map((t, i) => (
                        <tr key={`${t.external_id ?? 'semid'}-${i}`}>
                          <td className="px-3 py-2 whitespace-nowrap text-zinc-600">{formatarDataLocalidade(t.data)}</td>
                          <td className="px-3 py-2 text-zinc-800 min-w-[180px]">
                            <input
                              value={t.descricao}
                              onChange={(e) => {
                                const v = e.target.value
                                setItens((prev) => prev.map((p, idx) => idx === i ? { ...p, descricao: v } : p))
                              }}
                              className="w-full bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-emerald-500 focus:outline-none text-sm py-0.5"
                            />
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
                              {categoriasFiltradas.map((c) => <option key={c.id} value={c.nome}>{c.nome}</option>)}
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
              <Button type="button" variant="brand" onClick={importar} disabled={loading || itens.length === 0 || !carteiraId}>
                {loading ? 'Importando...' : `Importar ${itens.length > 0 ? `(${itens.length})` : ''}`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}