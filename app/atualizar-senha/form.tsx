'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getAtualizarSenhaCopy } from '@/lib/auth-copy'
import type { Localidade } from '@/lib/localidade'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'

export function AtualizarSenhaForm({ localidade }: { localidade: Localidade }) {
  const router = useRouter()
  const supabase = createClient()
  const c = getAtualizarSenhaCopy(localidade)
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState(false)

  useEffect(() => {
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        // OK, usuário está no fluxo de recuperação
      }
    })
  }, [supabase])

  async function handleAtualizar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)

    if (senha.length < 6) {
      setErro(c.erroSenhaCurta)
      return
    }

    if (senha !== confirmar) {
      setErro(c.erroNaoCoincide)
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.updateUser({ password: senha })

    if (error) {
      setErro(c.erroLinkInvalido)
      setLoading(false)
      return
    }

    setSucesso(true)
    setLoading(false)

    setTimeout(() => {
      router.push('/login')
    }, 2000)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{c.title}</CardTitle>
          <CardDescription>{c.description}</CardDescription>
        </CardHeader>

        <form onSubmit={handleAtualizar}>
          <CardContent className="space-y-4">
            {erro && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded">
                ❌ {erro}
              </div>
            )}

            {sucesso && (
              <div className="bg-green-50 border border-green-200 text-green-700 text-sm p-3 rounded">
                ✅ {c.success}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="senha">{c.newPassword}</Label>
              <Input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder={c.passwordPlaceholder}
                required
                disabled={loading || sucesso}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmar">{c.confirmPassword}</Label>
              <Input
                id="confirmar"
                type="password"
                value={confirmar}
                onChange={(e) => setConfirmar(e.target.value)}
                required
                disabled={loading || sucesso}
              />
            </div>
          </CardContent>

          <CardFooter>
            <Button type="submit" className="w-full" disabled={loading || sucesso}>
              {loading ? c.updating : c.updatePassword}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
