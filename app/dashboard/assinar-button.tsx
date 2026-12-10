'use client'

import { Button } from '@/components/ui/button'
import { formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import { PRECO_PRO_MENSAL } from '@/lib/precos'

const WHATSAPP_NUMERO = '5511992233306'

export function AssinarButton() {
  const { locale, localidade, t } = useLanguage()
  const preco = formatMoneyLocalidade(PRECO_PRO_MENSAL, localidade, locale)
  const periodo = locale === 'en' ? '/month' : '/mês'

  const mensagem = encodeURIComponent(
    `Olá! Quero assinar o plano Pro do Daily Profit (${preco}${periodo}, localidade ${localidade}). Pode me enviar o link de pagamento?`
  )
  const href = `https://wa.me/${WHATSAPP_NUMERO}?text=${mensagem}`

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="block">
      <Button
        size="sm"
        className="w-full bg-amber-500 hover:bg-amber-600 text-white"
      >
        ⭐ {t('Assinar Pro')} · {preco}{periodo}
      </Button>
    </a>
  )
}
