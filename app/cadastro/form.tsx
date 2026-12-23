'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LOCALE_COOKIE, LOCALE_STORAGE_KEY } from '@/lib/i18n'
import { getCadastroCopy } from '@/lib/auth-copy'
import type { Localidade } from '@/lib/localidade'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card'

export function CadastroForm({ localidadeDetectada }: { localidadeDetectada: Localidade }) {
  const router = useRouter()
  const supabase = createClient()
  const c = getCadastroCopy(localidadeDetectada)
  // SOX 19/12: cadastro só com e-mail e senha. Nome e tipo do negócio ficam para o Perfil, dentro do app.
  const en = localidadeDetectada === 'EUA'
  const extra = en
    ? { emailPlaceholder: 'you@email.com', trial: '7-day free trial. No credit card.', nomePadrao: 'My business' }
    : { emailPlaceholder: 'voce@email.com', trial: '7 dias grátis. Sem cartão.', nomePadrao: 'Meu negócio' }

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [telefone, setTelefone] = useState('')
  const [nomeNegocio, setNomeNegocio] = useState('')
  const [tipo, setTipo] = useState('autonomo')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)

  async function handleCadastro(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErro(null)
    setSucesso(null)

    if (senha.length < 6) {
      setErro(c.erroSenhaCurta)
      setLoading(false)
      return
    }

    const telefoneDigitos = telefone.replace(/\D/g, '')
    if (telefoneDigitos.length < 10) {
      setErro(c.erroTelefone)
      setLoading(false)
      return
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        // O link de confirmação volta para o login: o e-mail já foi confirmado.
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          nome_negocio: nomeNegocio.trim() || extra.nomePadrao,
          tipo: tipo,
          localidade: localidadeDetectada,
          // Fuso do aparelho: o "hoje" do app passa a seguir o relógio da pessoa (ver lib/date.ts)
          fuso: Intl.DateTimeFormat().resolvedOptions().timeZone,
          telefone: telefoneDigitos,
          idioma: localidadeDetectada === 'EUA' ? 'en' : 'pt-BR',
        },
      },
    })

    if (error) {
      if (error.message.includes('already registered')) {
        setErro(c.erroEmailRegistrado)
      } else if (error.message.includes('invalid email')) {
        setErro(c.erroEmailInvalido)
      } else {
        setErro(c.erroGenerico(error.message))
      }
      setLoading(false)
      return
    }

    if (data.user && !data.session) {
      setSucesso(c.sucessoConfirmeEmail)
      setEmail('')
      setSenha('')
      setTelefone('')
      setNomeNegocio('')
      setTipo('autonomo')
      setLoading(false)
      return
    }

    if (data.session) {
      const idiomaInicial = localidadeDetectada === 'EUA' ? 'en' : 'pt-BR'
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, idiomaInicial)
      } catch {
        // noop
      }
      document.cookie = `${LOCALE_COOKIE}=${idiomaInicial}; path=/; max-age=31536000; SameSite=Lax`

      setEmail('')
      setSenha('')
      setTelefone('')
      setNomeNegocio('')
      setTipo('autonomo')
      router.push('/dashboard')
      router.refresh()
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{c.title}</CardTitle>
        <CardDescription>{c.description}</CardDescription>
        <p className="mt-2 inline-flex w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          {extra.trial}
        </p>
      </CardHeader>

      <form onSubmit={handleCadastro}>
        <CardContent className="space-y-4">
          {erro && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg">
              ❌ {erro}
            </div>
          )}

          {sucesso && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3 rounded-lg">
              ✅ {sucesso}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">{c.email}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={extra.emailPlaceholder}
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone">{c.telefone}</Label>
            <Input
              id="telefone"
              type="tel"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              placeholder={localidadeDetectada === 'EUA' ? '(555) 123-4567' : '(11) 99999-9999'}
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="senha">{c.password}</Label>
            <Input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder={c.passwordPlaceholder}
              minLength={6}
              required
              disabled={loading}
            />
          </div>
        </CardContent>

        <CardFooter className="flex-col gap-4">
          <Button
            type="submit"
            variant="brand"
            className="w-full"
            disabled={loading}
          >
            {loading ? c.creatingAccount : c.createAccount}
          </Button>
          <p className="text-sm text-zinc-500 text-center">
            {c.haveAccount}{' '}
            <Link href="/login" className="text-emerald-600 font-medium hover:underline">
              {c.signIn}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
