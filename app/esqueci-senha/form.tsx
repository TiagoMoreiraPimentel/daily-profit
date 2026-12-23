'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase-browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getEsqueciSenhaCopy } from '@/lib/auth-copy'
import type { Localidade } from '@/lib/localidade'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'

export function EsqueciSenhaForm({ localidade }: { localidade: Localidade }) {
  const supabase = createClient()
  const c = getEsqueciSenhaCopy(localidade)
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [mensagem, setMensagem] = useState<{ texto: string; ok: boolean } | null>(null)

  async function handleEnviar(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMensagem(null)

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/atualizar-senha`,
    })

    if (error) {
      const muitasTentativas = error.status === 429 || /rate limit/i.test(error.message)
      setMensagem({
        texto: muitasTentativas ? c.erroMuitasTentativas : c.erroEnvio,
        ok: false,
      })
    } else {
      setMensagem({ texto: c.sent, ok: true })
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{c.title}</CardTitle>
          <CardDescription>{c.description}</CardDescription>
        </CardHeader>

        <form onSubmit={handleEnviar}>
          <CardContent className="space-y-4">
            {mensagem && (
              <div
                className={`text-sm p-3 rounded border ${
                  mensagem.ok
                    ? 'bg-green-50 border-green-200 text-green-700'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {mensagem.texto}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">{c.email}</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </CardContent>

          <CardFooter className="flex-col gap-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? c.sending : c.sendLink}
            </Button>
            <p className="text-sm text-zinc-500 text-center">
              {c.remembered}{' '}
              <Link href="/login" className="text-zinc-900 font-medium hover:underline">
                {c.signIn}
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
