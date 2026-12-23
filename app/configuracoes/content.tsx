'use client'

import { InstalarApp } from '@/components/instalar-app'
import { ContaDados } from '@/components/conta-dados'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LanguageToggle } from '@/components/language-toggle'
import { formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import { parseOfxAmountEUA } from '@/lib/ofx'
import { EmptyState } from '@/components/empty-state'

type Categoria = {
  id: string
  nome: string
  tipo: 'entrada' | 'saida'
  natureza: 'negocio' | 'pessoal'
}

type Carteira = {
  id: string
  nome: string
  tipo: 'banco' | 'digital' | 'dinheiro' | 'outro'
  saldo_inicial: number
  cor: string | null
}

const TIPOS_CARTEIRA = [
  { value: 'banco', label: '🏦 Banco' },
  { value: 'digital', label: '📱 Conta digital' },
  { value: 'dinheiro', label: '💵 Dinheiro' },
  { value: 'cartao', label: '💳 Cartão' },
  { value: 'outro', label: '📦 Outro' },
]

const TIPOS_NEGOCIO = [
  { value: 'autonomo', label: 'Autônomo' },
  { value: 'mei', label: 'MEI' },
  { value: 'informal', label: 'Informal' },
  { value: 'outro', label: 'Outro' },
]

const ABAS = ['perfil', 'categorias', 'carteiras', 'cartoes', 'aparencia'] as const
type Aba = (typeof ABAS)[number]

export function ConfiguracoesContent({ abaInicial }: { abaInicial?: string }) {
  const [aba, setAba] = useState<Aba>(
    ABAS.includes(abaInicial as Aba) ? (abaInicial as Aba) : 'perfil'
  )

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
      <h1 className="text-2xl font-bold text-zinc-900 mb-2 tracking-tight">
        ⚙️ Configurações
      </h1>
      <p className="text-zinc-500 text-sm mb-6">
        Personalize seu perfil, categorias e carteiras.
      </p>

      {/* Abas. SOX 22/12: no celular viram uma grade de 3 colunas (antes rolavam para o lado e
          "Cartões" e "Aparência" ficavam escondidas). No computador seguem como abas sublinhadas. */}
      <div
        data-tour="configuracoes-abas"
        className="grid grid-cols-3 gap-2 mb-6 md:flex md:gap-1 md:border-b md:border-zinc-200"
      >
        {(
          [
            ['perfil', '👤 Perfil'],
            ['categorias', '📋 Categorias'],
            ['carteiras', '🏦 Carteiras'],
            ['cartoes', '💳 Cartões'],
            ['aparencia', '🎨 Aparência'],
          ] as [Aba, string][]
        ).map(([id, rotulo]) => (
          <button
            key={id}
            type="button"
            onClick={() => setAba(id)}
            data-tour={id === 'carteiras' ? 'aba-carteiras' : id === 'cartoes' ? 'aba-cartoes' : undefined}
            aria-current={aba === id ? 'page' : undefined}
            className={`rounded-xl border px-2 py-2.5 text-xs font-medium transition-colors whitespace-nowrap md:rounded-none md:border-0 md:border-b-2 md:px-4 md:py-2 md:text-sm ${
              aba === id
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 md:bg-transparent md:border-emerald-600'
                : 'border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900 md:bg-transparent md:border-transparent md:text-zinc-500'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {aba === 'perfil' && (
        <>
          <div className="max-w-2xl"><InstalarApp /></div>
          <PerfilPanel />
          <ContaDados />
        </>
      )}
      {aba === 'categorias' && <CategoriasPanel />}
      {aba === 'carteiras' && <CarteirasPanel />}
      {aba === 'cartoes' && <CartoesPanel />}
      {aba === 'aparencia' && <AparenciaPanel />}
    </div>
  )
}

// =====================================================
// APARÊNCIA
// =====================================================
function AparenciaPanel() {
  return (
    <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 max-w-2xl">
      <h2 className="text-lg font-semibold text-zinc-900 mb-1">
        Aparência
      </h2>
      <p className="text-sm text-zinc-500 mb-6">
        Escolha o idioma. O tema claro/escuro fica no menu lateral (ou no painel “Mais” no celular).
      </p>
      <div className="max-w-sm">
        <LanguageToggle />
      </div>
    </div>
  )
}

// =====================================================
// PERFIL
// =====================================================
function PerfilPanel() {
  const router = useRouter()
  const [nomeNegocio, setNomeNegocio] = useState('')
  const [tipo, setTipo] = useState('autonomo')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)
  const [confirmacaoReset, setConfirmacaoReset] = useState('')
  const [resetando, setResetando] = useState(false)
  const [erroReset, setErroReset] = useState<string | null>(null)
  // SOX 22/12: conta em inglês confirma digitando RESET (antes precisava digitar a palavra em português)
  const { locale: localeReset } = useLanguage()
  const palavraReset = localeReset === 'en' ? 'RESET' : 'RESETAR'
  const resetConfirmado = confirmacaoReset.trim().toUpperCase() === palavraReset

  const carregar = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/perfil')
      const data = await res.json()
      if (res.ok) {
        setNomeNegocio(data.nome_negocio ?? '')
        setTipo(data.tipo ?? 'autonomo')
        setEmail(data.email ?? '')
        setTelefone(data.telefone ?? '')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setSucesso(null)

    if (!nomeNegocio.trim()) {
      setErro('Digite o nome do negócio.')
      return
    }

    setSalvando(true)
    try {
      const res = await fetch('/api/perfil', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome_negocio: nomeNegocio.trim(), tipo, telefone }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErro(data.error || 'Erro ao salvar')
        return
      }
      setSucesso('Perfil atualizado!')
      setTimeout(() => setSucesso(null), 2000)
    } finally {
      setSalvando(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <p className="text-sm text-zinc-500 text-center py-4">Carregando...</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6 max-w-2xl">
      <h2 className="text-lg font-semibold text-zinc-900 mb-1">
        Perfil do negócio
      </h2>
      <p className="text-sm text-zinc-500 mb-6">
        Essas informações aparecem no seu dashboard.
      </p>

      {erro && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-4">
          ❌ {erro}
        </div>
      )}
      {sucesso && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3 rounded-lg mb-4">
          ✅ {sucesso}
        </div>
      )}

      <form onSubmit={salvar} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="nomeNegocio">Nome do negócio</Label>
          <Input
            id="nomeNegocio"
            value={nomeNegocio}
            onChange={(e) => setNomeNegocio(e.target.value)}
            placeholder="Ex: Barbearia do João"
            required
            disabled={salvando}
          />
          <p className="text-xs text-zinc-500">
            Esse é o nome que aparece no topo do dashboard.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tipo">Tipo de negócio</Label>
          <select
            id="tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            disabled={salvando}
            className="flex h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-50"
          >
            {TIPOS_NEGOCIO.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            disabled
            className="bg-zinc-50 text-zinc-500 cursor-not-allowed"
          />
          <p className="text-xs text-zinc-500">
            Para alterar o email, entre em contato com o suporte.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="telefonePerfil">Celular</Label>
          <Input
            id="telefonePerfil"
            type="tel"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="(11) 99999-9999"
            disabled={salvando}
          />
          <p className="text-xs text-zinc-500">
            Usamos para retorno do suporte, se precisar.
          </p>
        </div>

        <Button
          type="submit"
          variant="brand"
          className="w-full"
          disabled={salvando}
        >
          {salvando ? 'Salvando...' : 'Salvar alterações'}
        </Button>
      </form>

      <div className="mt-8 border-t border-red-200 pt-6">
        <h3 className="text-base font-semibold text-red-700">Zona de perigo</h3>
        <p className="text-sm text-zinc-600 mt-1">
          Redefinir o aplicativo apaga os dados deste usuário (transações, contas recorrentes, metas, carteiras e categorias)
          para você começar do zero. Sua conta, login e plano serão mantidos.
        </p>

        {erroReset && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mt-4">
            {erroReset}
          </div>
        )}

        <div className="mt-4 space-y-2">
          <Label htmlFor="confirmacaoReset">
            Digite <span data-no-translate className="font-semibold text-red-700">{palavraReset}</span> para confirmar
          </Label>
          <Input
            id="confirmacaoReset"
            value={confirmacaoReset}
            onChange={(e) => setConfirmacaoReset(e.target.value)}
            placeholder={palavraReset}
            data-no-translate
            disabled={resetando}
          />
        </div>

        <Button
          type="button"
          variant="danger"
          className="w-full mt-4"
          disabled={resetando || !resetConfirmado}
          onClick={async () => {
            const ok = confirm(
              'Tem certeza? Isso vai apagar transações, carteiras, categorias, metas e contas recorrentes deste usuário. Essa ação não pode ser desfeita.'
            )
            if (!ok) return

            setErroReset(null)
            setResetando(true)
            try {
              const res = await fetch('/api/conta/resetar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirmacao: confirmacaoReset.trim().toUpperCase() }),
              })
              const data = await res.json().catch(() => ({}))
              if (!res.ok) {
                setErroReset(data.error || 'Erro ao redefinir dados')
                return
              }

              setConfirmacaoReset('')
              setSucesso('Aplicativo redefinido com sucesso. Categorias padrão foram recriadas.')
              setTimeout(() => {
                window.location.href = '/configuracoes'
              }, 800)
            } catch {
              setErroReset('Erro de conexão. Tente novamente.')
            } finally {
              setResetando(false)
            }
          }}
        >
          {resetando ? 'Redefinindo...' : 'Redefinir aplicativo (apagar meus dados)'}
        </Button>
      </div>
    </div>
  )
}

// =====================================================
// CATEGORIAS
// =====================================================
function CategoriasPanel() {
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)

  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<'entrada' | 'saida'>('saida')
  const [natureza, setNatureza] = useState<'negocio' | 'pessoal'>('negocio')

  const carregar = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/categorias')
      const data = await res.json()
      if (res.ok) setCategorias(data.categorias ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setSucesso(null)

    if (!nome.trim()) {
      setErro('Digite um nome.')
      return
    }

    setSalvando(true)
    try {
      const res = await fetch('/api/categorias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: nome.trim(), tipo, natureza }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErro(data.error || 'Erro ao criar categoria')
        return
      }
      setNome('')
      setSucesso('Categoria criada!')
      setTimeout(() => setSucesso(null), 2000)
      await carregar()
    } finally {
      setSalvando(false)
    }
  }

  async function renomear(id: string, nomeAtual: string) {
    const novoNome = prompt('Novo nome da categoria:', nomeAtual)
    if (!novoNome || novoNome.trim() === nomeAtual) return

    const res = await fetch(`/api/categorias/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: novoNome.trim() }),
    })

    if (!res.ok) {
      const data = await res.json()
      setErro(data.error || 'Erro ao renomear')
      return
    }
    setSucesso('Categoria renomeada!')
    setTimeout(() => setSucesso(null), 2000)
    await carregar()
  }

  async function excluir(id: string, nomeCat: string) {
    if (!confirm(`Excluir a categoria "${nomeCat}"?`)) return
    const res = await fetch(`/api/categorias/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      const data = await res.json()
      setErro(data.error || 'Erro ao excluir')
      return
    }
    setSucesso('Categoria excluída!')
    setTimeout(() => setSucesso(null), 2000)
    await carregar()
  }

  const entradas = categorias.filter((c) => c.tipo === 'entrada' && c.natureza === 'negocio')
  const saidasNegocio = categorias.filter((c) => c.tipo === 'saida' && c.natureza === 'negocio')
  const entradasPessoal = categorias.filter((c) => c.tipo === 'entrada' && c.natureza === 'pessoal')
  const saidasPessoal = categorias.filter((c) => c.tipo === 'saida' && c.natureza === 'pessoal')

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">Nova categoria</h2>

        {erro && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-4">
            ❌ {erro}
          </div>
        )}
        {sucesso && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3 rounded-lg mb-4">
            ✅ {sucesso}
          </div>
        )}

        <form onSubmit={criar} className="space-y-4">
          <div className="space-y-2">
            <Label>Tipo</Label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
              <button
                type="button"
                onClick={() => setTipo('entrada')}
                className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                  tipo === 'entrada'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                ↑ Entrada
              </button>
              <button
                type="button"
                onClick={() => setTipo('saida')}
                className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                  tipo === 'saida'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                ↓ Saída
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Natureza</Label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
              <button
                type="button"
                onClick={() => setNatureza('negocio')}
                className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                  natureza === 'negocio'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                💼 Negócio
              </button>
              <button
                type="button"
                onClick={() => setNatureza('pessoal')}
                className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                  natureza === 'pessoal'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                🏠 Pessoal
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="nome">Nome da categoria</Label>
            <Input
              id="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Corte masculino"
              required
              disabled={salvando}
            />
          </div>

          <Button type="submit" variant="brand" className="w-full" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Criar categoria'}
          </Button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">
          Suas categorias ({categorias.length})
        </h2>

        {loading ? (
          <p className="text-sm text-zinc-500 text-center py-4">Carregando...</p>
        ) : categorias.length === 0 ? (
          <EmptyState
            icone="🏷️"
            titulo="Nenhuma categoria cadastrada ainda."
            descricao="Crie categorias para classificar suas entradas e saídas."
            ajudaHref="/ajuda#configuracoes"
          />
        ) : (
          <div className="space-y-4 max-h-96 overflow-y-auto">
            <SecaoCategorias titulo="💼 Entradas de negócio" categorias={entradas} onRenomear={renomear} onExcluir={excluir} />
            <SecaoCategorias titulo="💼 Saídas de negócio" categorias={saidasNegocio} onRenomear={renomear} onExcluir={excluir} />
            <SecaoCategorias titulo="🏠 Entradas pessoais" categorias={entradasPessoal} onRenomear={renomear} onExcluir={excluir} />
            <SecaoCategorias titulo="🏠 Saídas pessoais" categorias={saidasPessoal} onRenomear={renomear} onExcluir={excluir} />
          </div>
        )}
      </div>
    </div>
  )
}

// =====================================================
// CARTEIRAS
// =====================================================
function CarteirasPanel() {
  const { locale, localidade } = useLanguage()
  const formatarMoeda = (valor: number) => formatMoneyLocalidade(valor, localidade, locale)
  const currencySymbol = localidade === 'EUA' ? '$' : 'R$'

  const [carteiras, setCarteiras] = useState<Carteira[]>([])
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)

  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<'banco' | 'digital' | 'dinheiro' | 'outro'>('banco')
  const [saldoInicial, setSaldoInicial] = useState('')
  const [cor, setCor] = useState('#10b981')
  const [naturezaSaldoInicial, setNaturezaSaldoInicial] = useState<'negocio' | 'pessoal'>('negocio')

  const carregar = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/carteiras')
      const data = await res.json()
      if (res.ok) setCarteiras(data.carteiras ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setSucesso(null)

    if (!nome.trim()) {
      setErro('Digite um nome.')
      return
    }

    const saldoNum =
      localidade === 'EUA'
        ? (parseOfxAmountEUA(saldoInicial) ?? 0)
        : parseFloat(saldoInicial.replace(',', '.')) || 0
    if (saldoNum < 0) {
      setErro('Saldo inicial inválido.')
      return
    }

    setSalvando(true)
    try {
      const res = await fetch('/api/carteiras', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: nome.trim(),
          tipo,
          saldo_inicial: saldoNum,
          cor,
          // A tela já tinha a escolha, mas ela não era enviada: o saldo inicial entrava sempre como negócio.
          natureza_saldo_inicial: naturezaSaldoInicial,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErro(data.error || 'Erro ao criar carteira')
        return
      }
      setNome('')
      setSaldoInicial('')
      setSucesso('Carteira criada!')
      setTimeout(() => setSucesso(null), 2000)
      await carregar()
    } finally {
      setSalvando(false)
    }
  }

  async function excluir(id: string, nomeCart: string) {
    if (!confirm(`Excluir a carteira "${nomeCart}"? Se ela for de um cartão, o cartão também será excluído.`)) return
    const res = await fetch(`/api/carteiras/${id}`, { method: 'DELETE' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setErro(data.error || 'Erro ao excluir')
      return
    }
    setSucesso(data.aviso || 'Carteira excluída!')
    setTimeout(() => setSucesso(null), 2500)
    await carregar()
  }

  function iconeTipo(t: string) {
    if (t === 'banco') return '🏦'
    if (t === 'digital') return '📱'
    if (t === 'dinheiro') return '💵'
    return '📦'
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">Nova carteira</h2>

        {erro && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-4">
            ❌ {erro}
          </div>
        )}
        {sucesso && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3 rounded-lg mb-4">
            ✅ {sucesso}
          </div>
        )}

        <form onSubmit={criar} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nomeCarteira">Nome</Label>
            <Input
              id="nomeCarteira"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Itaú, Nubank, Dinheiro"
              required
              disabled={salvando}
            />
          </div>

          <div className="space-y-2">
            <Label>Tipo</Label>
            <div className="grid grid-cols-2 gap-2">
              {TIPOS_CARTEIRA.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTipo(t.value as any)}
                  className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                    tipo === t.value
                      ? 'bg-zinc-900 text-white shadow-sm'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="saldoInicial">Saldo inicial ({currencySymbol})</Label>
            <Input
              id="saldoInicial"
              inputMode="decimal"
              value={saldoInicial}
              onChange={(e) => setSaldoInicial(e.target.value)}
              placeholder={localidade === 'EUA' ? '0.00' : '0,00'}
              disabled={salvando}
            />
            <p className="text-xs text-zinc-500">
              Quanto tem na conta agora (não é obrigatório — pode ser 0)
            </p>
          </div>

          {(parseFloat(saldoInicial.replace(',', '.')) || 0) > 0 && (
            <div className="space-y-2">
              <Label>Natureza do saldo inicial</Label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setNaturezaSaldoInicial('negocio')}
                  className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                    naturezaSaldoInicial === 'negocio'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  💼 Negócio
                </button>
                <button
                  type="button"
                  onClick={() => setNaturezaSaldoInicial('pessoal')}
                  className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                    naturezaSaldoInicial === 'pessoal'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  🏠 Pessoal
                </button>
              </div>
              <p className="text-xs text-zinc-500">
                O saldo inicial será lançado como transação no histórico de hoje.
                Para entrar na previsão/relatório do negócio, use "Negócio".
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="cor">Cor (opcional)</Label>
            <input
              id="cor"
              type="color"
              value={cor}
              onChange={(e) => setCor(e.target.value)}
              className="h-10 w-full rounded-lg border border-zinc-300 cursor-pointer"
            />
          </div>

          <Button type="submit" variant="brand" className="w-full" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Criar carteira'}
          </Button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">
          Suas carteiras ({carteiras.length})
        </h2>

        {loading ? (
          <p className="text-sm text-zinc-500 text-center py-4">Carregando...</p>
        ) : carteiras.length === 0 ? (
          <EmptyState
            icone="💳"
            titulo="Nenhuma carteira cadastrada ainda."
            descricao="Cadastre bancos, contas digitais ou dinheiro em espécie para acompanhar saldos."
            ajudaHref="/ajuda#configuracoes"
          />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {carteiras.map((c) => (
              <li key={c.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0"
                    style={{ backgroundColor: c.cor || '#e4e4e7' }}
                  >
                    {iconeTipo(c.tipo)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {c.nome}
                    </p>
                    <p className="text-xs text-zinc-500">
                      Saldo inicial: {formatarMoeda(Number(c.saldo_inicial))}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => excluir(c.id, c.nome)}
                  className="text-zinc-300 hover:text-red-600 transition-colors p-1 shrink-0"
                  title="Excluir carteira"
                >
                  🗑️
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function SecaoCategorias({
  titulo,
  categorias,
  onRenomear,
  onExcluir,
}: {
  titulo: string
  categorias: Categoria[]
  onRenomear: (id: string, nome: string) => void
  onExcluir: (id: string, nome: string) => void
}) {
  if (categorias.length === 0) return null

  return (
    <div>
      <p className="text-xs text-zinc-500 uppercase tracking-wide mb-2">{titulo}</p>
      <ul className="divide-y divide-zinc-100">
        {categorias.map((cat) => (
          <li key={cat.id} className="py-2 flex items-center justify-between gap-2">
            <span className="text-sm text-zinc-900 truncate">{cat.nome}</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onRenomear(cat.id, cat.nome)}
                className="text-zinc-300 hover:text-blue-600 transition-colors p-1"
                title="Renomear"
              >
                ✏️
              </button>
              <button
                type="button"
                onClick={() => onExcluir(cat.id, cat.nome)}
                className="text-zinc-300 hover:text-red-600 transition-colors p-1"
                title="Excluir"
              >
                🗑️
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

// =====================================================
// CARTÕES DE CRÉDITO
// =====================================================
type CartaoConfig = {
  id: string
  nome: string
  limite: number
  dia_fechamento: number
  dia_vencimento: number
  carteira_id: string | null
  carteiras?: { nome?: string } | null
}

function CartoesPanel() {
  const { locale, localidade } = useLanguage()
  const formatarMoeda = (valor: number) => formatMoneyLocalidade(valor, localidade, locale)
  const [cartoes, setCartoes] = useState<CartaoConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [editando, setEditando] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [limite, setLimite] = useState('')
  const [fechamento, setFechamento] = useState('1')
  const [vencimento, setVencimento] = useState('10')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/cartoes')
      const data = await res.json().catch(() => ({}))
      if (res.ok) setCartoes(data.cartoes ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => { void carregar() }, 0)
    return () => window.clearTimeout(id)
  }, [carregar])

  function limpar() {
    setEditando(null)
    setNome('')
    setLimite('')
    setFechamento('1')
    setVencimento('10')
    setErro(null)
  }

  function editar(c: CartaoConfig) {
    setEditando(c.id)
    setNome(c.nome)
    setLimite(String(c.limite).replace('.', localidade === 'EUA' ? '.' : ','))
    setFechamento(String(c.dia_fechamento))
    setVencimento(String(c.dia_vencimento))
    setErro(null)
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    const valor =
      localidade === 'EUA' ? parseOfxAmountEUA(limite) : parseFloat(limite.replace(',', '.'))

    if (!nome.trim()) { setErro('Informe o nome do cartão.'); return }
    if (valor === null || !Number.isFinite(valor) || valor < 0) { setErro('Informe um limite válido.'); return }

    const diaF = Number(fechamento)
    const diaV = Number(vencimento)
    if (!Number.isInteger(diaF) || diaF < 1 || diaF > 31 || !Number.isInteger(diaV) || diaV < 1 || diaV > 31) {
      setErro('Dias de fechamento e vencimento devem ser entre 1 e 31.')
      return
    }

    setSalvando(true)
    setErro(null)
    try {
      const res = await fetch('/api/cartoes', {
        method: editando ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editando ?? undefined,
          nome: nome.trim(),
          limite: valor,
          dia_fechamento: diaF,
          dia_vencimento: diaV,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setErro(data.error || 'Erro ao salvar o cartão.'); return }
      limpar()
      await carregar()
    } finally {
      setSalvando(false)
    }
  }

  async function excluir(id: string) {
    if (
      !confirm(
        'Excluir este cartão e a carteira vinculada? Só é possível se não houver lançamentos ou transferências.'
      )
    )
      return
    const res = await fetch(`/api/cartoes?id=${id}`, { method: 'DELETE' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setErro(data.error || 'Erro ao excluir o cartão.')
      return
    }
    if (data.aviso) setErro(data.aviso)
    if (editando === id) limpar()
    await carregar()
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-1">Cartões de crédito</h2>
        <p className="text-sm text-zinc-500 mb-4">
          Cada cartão cria uma carteira própria para acompanhar a fatura, o limite e o vencimento.
        </p>

        {erro && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-4">{erro}</div>
        )}

        <form onSubmit={salvar} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="cartaoNome">Nome do cartão</Label>
            <Input id="cartaoNome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Nubank" disabled={salvando} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cartaoLimite">Limite</Label>
            <Input id="cartaoLimite" inputMode="decimal" value={limite} onChange={(e) => setLimite(e.target.value)} placeholder={localidade === 'EUA' ? '0.00' : '0,00'} disabled={salvando} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="cartaoFechamento">Fechamento</Label>
              <Input id="cartaoFechamento" type="number" min={1} max={31} value={fechamento} onChange={(e) => setFechamento(e.target.value)} disabled={salvando} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cartaoVencimento">Vencimento</Label>
              <Input id="cartaoVencimento" type="number" min={1} max={31} value={vencimento} onChange={(e) => setVencimento(e.target.value)} disabled={salvando} />
            </div>
          </div>
          <div className="md:col-span-2 flex justify-end gap-2">
            {editando && (
              <Button type="button" variant="outline" onClick={limpar} disabled={salvando}>
                Cancelar edição
              </Button>
            )}
            <Button type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : editando ? 'Salvar cartão' : 'Adicionar cartão'}
            </Button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200/80 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">
          Seus cartões ({cartoes.length})
        </h2>

        {loading ? (
          <p className="text-sm text-zinc-500 text-center py-4">Carregando...</p>
        ) : cartoes.length === 0 ? (
          <EmptyState
            icone="💳"
            titulo="Nenhum cartão cadastrado ainda."
            descricao="Cadastre um cartão para acompanhar fatura, limite e vencimento."
            ajudaHref="/ajuda#cartoes"
          />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {cartoes.map((c) => (
              <li key={c.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 truncate">💳 {c.nome}</p>
                  <p className="text-xs text-zinc-500 truncate">
                    {c.carteiras?.nome ?? 'Sem carteira vinculada'} · limite {formatarMoeda(Number(c.limite))} · fecha dia {c.dia_fechamento} · vence dia {c.dia_vencimento}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => editar(c)}>Editar</Button>
                  <Button variant="ghost" size="sm" onClick={() => excluir(c.id)}>Excluir</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}