'use client'

import { Button } from '@/components/ui/button'
import { AssinarButton } from '@/app/dashboard/assinar-button'
import { formatMoneyLocalidade, useLanguage } from '@/lib/i18n'
import { PRECO_PRO_MENSAL } from '@/lib/precos'

const WHATSAPP_NUMERO = '5511992233306'

export function BannerLimite() {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 flex items-center justify-between flex-wrap gap-3">
      <div>
        <p className="text-sm font-medium text-amber-900">
          Período grátis ativo ou assinatura necessária
        </p>
        <p className="text-xs text-amber-700 mt-1">
          7 dias grátis com todas as funções; após, assinatura obrigatória.
        </p>
      </div>
      <AssinarButton />
    </div>
  )
}

export function ModalLimiteAtingido({ onFechar }: { onFechar: () => void }) {
  const { locale, localidade, t } = useLanguage()
  const preco = formatMoneyLocalidade(PRECO_PRO_MENSAL, localidade, locale)
  const periodo = locale === 'en' ? '/month' : '/mês'
  const mensagem = encodeURIComponent(
    `Olá! Quero assinar o plano Pro do Daily Profit (${preco}${periodo}, localidade ${localidade}). Pode me enviar o link de pagamento?`
  )
  const href = `https://wa.me/${WHATSAPP_NUMERO}?text=${mensagem}`

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-xl font-bold text-zinc-900 mb-2">
          Seu período grátis terminou
        </h2>
        <p className="text-sm text-zinc-600 mb-4">
          Todas as funcionalidades ficaram liberadas por 7 dias sem restrições. Para continuar, assine o plano Pro.
          Sem assinatura ativa, acesso fica desativado automaticamente.
        </p>

        <div className="bg-zinc-50 rounded-md p-3 mb-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide">{t('Plano Pro')}</p>
          <p className="text-lg font-bold text-zinc-900">{preco}{periodo}</p>
          <p className="text-xs text-zinc-500 mt-1">
            Pagamento e liberação pelo WhatsApp.
          </p>
          <ul className="text-xs text-zinc-600 mt-2 space-y-1">
            <li>✅ Lançamentos ilimitados</li>
            <li>✅ Importação OFX</li>
            <li>✅ Recorrências</li>
            <li>✅ Previsão + relatório + CSV</li>
          </ul>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onFechar}>
            Fechar
          </Button>
          <a href={href} target="_blank" rel="noopener noreferrer" className="flex-1">
            <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
              💬 Falar no WhatsApp
            </Button>
          </a>
        </div>
      </div>
    </div>
  )
}
