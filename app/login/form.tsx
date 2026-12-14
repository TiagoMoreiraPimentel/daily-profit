'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LOCALE_COOKIE, LOCALE_STORAGE_KEY } from '@/lib/i18n'
import { getLoginCopy } from '@/lib/auth-copy'
import type { Localidade } from '@/lib/localidade'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card'

export function LoginForm({
  localidade,
  emailConfirmado = false,
  linkExpirado = false,
}: {
  localidade: Localidade
  emailConfirmado?: boolean
  linkExpirado?: boolean
}) {
  const router = useRouter()
  const supabase = createClient()
  const c = getLoginCopy(localidade)

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErro(null)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    })

    if (error) {
      if (error.message.includes('Email not confirmed')) {
        setErro(c.erroNaoConfirmado)
      } else if (error.message.includes('Invalid login credentials')) {
        setErro(c.erroCredenciais)
      } else if (error.message.includes('Too many requests')) {
        setErro(c.erroMuitasTentativas)
      } else {
        setErro(c.erroGenerico(error.message))
      }
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/perfil', { credentials: 'same-origin' })
      if (res.ok) {
        const data = (await res.json()) as { localidade?: unknown; idioma?: unknown }
        const idiomaInicial =
          data.idioma === 'en' || data.idioma === 'pt-BR'
            ? data.idioma
            : data.localidade === 'EUA'
              ? 'en'
              : 'pt-BR'

        localStorage.setItem(LOCALE_STORAGE_KEY, idiomaInicial)
        document.cookie = `${LOCALE_COOKIE}=${idiomaInicial}; path=/; max-age=31536000; SameSite=Lax`
      }
    } catch {
      // O dashboard também sincroniza o idioma pelo perfil.
    }

    router.push('/dashboard')
    router.refresh()
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{c.title}</CardTitle>
        <CardDescription>{c.description}</CardDescription>
      </CardHeader>

      <form onSubmit={handleLogin}>
        <CardContent className="space-y-4">
          {emailConfirmado && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-3 rounded-lg">
              ✅ {c.emailConfirmado}
            </div>
          )}
          {linkExpirado && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-3 rounded-lg">
              {c.linkExpirado}
            </div>
          )}
          {erro && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg">
              ❌ {erro}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">{c.email}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={c.emailPlaceholder}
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
            {loading ? c.signingIn : c.signIn}
          </Button>

          <Link
            href="/esqueci-senha"
            className="text-sm text-zinc-500 hover:text-zinc-900 hover:underline"
          >
            {c.forgot}
          </Link>

          <p className="text-sm text-zinc-500 text-center">
            {c.noAccount}{' '}
            <Link href="/cadastro" className="text-emerald-600 font-medium hover:underline">
              {c.createAccount}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
