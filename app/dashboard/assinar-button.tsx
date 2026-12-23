'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import { PRECO_PRO_MENSAL } from '@/lib/precos'

const WHATSAPP_NUMERO = '5511992233306'

export function AssinarButton() {
  const { locale, localidade, t } = useLanguage()
  const preco = formatMoneyLocalidade(PRECO_PRO_MENSAL, localidade, locale)
  const periodo = locale === 'en' ? '/month' : '/mês'
  const [abrindo, setAbrindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const mensagem = encodeURIComponent(
    `Olá! Quero assinar o plano Pro do Daily Profit (${preco}${periodo}, localidade ${localidade}). Pode me enviar o link de pagamento?`
  )
  const whatsappHref = `https://wa.me/${WHATSAPP_NUMERO}?text=${mensagem}`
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
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="block">
          <Button size="sm" className="w-full bg-amber-500 hover:bg-amber-600 text-white">
            ⭐ {rotulo}
          </Button>
        </a>
      )}

      {erro && (
        <p className="text-[11px] text-red-600">
          {erro}{' '}
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="underline">
            {t('Falar no WhatsApp')}
          </a>
        </p>
      )}
    </div>
  )
}
