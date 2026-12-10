'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LOCALE_COOKIE, LOCALE_STORAGE_KEY } from '@/lib/i18n'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card'

export function CadastroForm() {
  const router = useRouter()
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nomeNegocio, setNomeNegocio] = useState('')
  const [tipo, setTipo] = useState('autonomo')
  const [localidade, setLocalidade] = useState('BR')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)

  async function handleCadastro(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErro(null)
    setSucesso(null)

    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      setLoading(false)
      return
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        data: {
          nome_negocio: nomeNegocio,
          tipo: tipo,
          localidade: localidade,
          idioma: localidade === 'EUA' ? 'en' : 'pt-BR',
        },
      },
    })

    if (error) {
      if (error.message.includes('already registered')) {
        setErro('This email is already registered. Try signing in.')
      } else if (error.message.includes('invalid email')) {
        setErro('Invalid email. Please check and try again.')
      } else {
        setErro(`Error creating account: ${error.message}`)
      }
      setLoading(false)
      return
    }

    if (data.user && !data.session) {
      setSucesso(
        'Account created! Check your email to confirm your signup before signing in.'
      )
      setEmail('')
      setSenha('')
      setNomeNegocio('')
      setTipo('autonomo')
      setLocalidade('BR')
      setLoading(false)
      return
    }

    if (data.session) {
      const idiomaInicial = localidade === 'EUA' ? 'en' : 'pt-BR'
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, idiomaInicial)
      } catch {
        // noop
      }
      document.cookie = `${LOCALE_COOKIE}=${idiomaInicial}; path=/; max-age=31536000; SameSite=Lax`

      setEmail('')
      setSenha('')
      setNomeNegocio('')
      setTipo('autonomo')
      setLocalidade('BR')
      router.push('/dashboard')
      router.refresh()
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Create your Daily Profit account</CardTitle>
        <CardDescription>
          Start understanding how much you really earn per day
        </CardDescription>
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
            <Label htmlFor="nomeNegocio">Your business name</Label>
            <Input
              id="nomeNegocio"
              value={nomeNegocio}
              onChange={(e) => setNomeNegocio(e.target.value)}
              placeholder="e.g. John's Barbershop"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tipo">Type</Label>
            <select
              id="tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              disabled={loading}
              className="flex h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-50"
            >
              <option value="autonomo">Freelancer</option>
              <option value="mei">Small business (MEI)</option>
              <option value="informal">Informal</option>
              <option value="outro">Other</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="localidade">Region</Label>
            <select
              id="localidade"
              value={localidade}
              onChange={(e) => setLocalidade(e.target.value)}
              disabled={loading}
              className="flex h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-50"
            >
              <option value="BR">Brazil (BR)</option>
              <option value="EUA">United States (USA)</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="senha">Password</Label>
            <Input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="At least 6 characters"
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
            {loading ? 'Creating account...' : 'Create account'}
          </Button>
          <p className="text-sm text-zinc-500 text-center">
            Already have an account?{' '}
            <Link href="/login" className="text-emerald-600 font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}