'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import { PRECO_PRO_MENSAL } from '@/lib/precos'

export function AssinarButton() {
  const { locale, localidade, t } = useLanguage()
  const preco = formatMoneyLocalidade(PRECO_PRO_MENSAL, localidade, locale)
  const periodo = locale === 'en' ? '/month' : '/mês'
  const [abrindo, setAbrindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const rotulo = `${t('Assinar Pro')} · ${preco}${periodo}`

  async function abrirCheckout() {
    setAbrindo(true)
    setErro(null)
    try {
      const res = await fetch('/api/assinatura/checkout', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) {
        setErro(data.error || 'Não foi possível abrir o pagamento.')
        return
      }
      window.location.href = data.url as string
    } catch {
      setErro('Não foi possível abrir o pagamento.')
    } finally {
      setAbrindo(false)
    }
  }

  return (
    <div className="space-y-1.5">
      {localidade === 'BR' ? (
        <Button
          size="sm"
          className="w-full bg-amber-500 hover:bg-amber-600 text-white"
          onClick={abrirCheckout}
          disabled={abrindo}
        >
          ⭐ {abrindo ? t('Abrindo pagamento...') : rotulo}
        </Button>
      ) : (
        <Link href="/suporte" className="block">
          <Button size="sm" className="w-full bg-amber-500 hover:bg-amber-600 text-white">
            ⭐ {rotulo}
          </Button>
        </Link>
      )}

      {erro && (
        <p className="text-[11px] text-red-600">
          {erro}{' '}
          <Link href="/suporte" className="underline">
            {t('Falar com o suporte')}
          </Link>
        </p>
      )}
    </div>
  )
}
