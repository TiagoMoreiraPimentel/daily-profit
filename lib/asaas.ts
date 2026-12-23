import { getHojeBR } from './date'

/**
 * Cliente mínimo da API do Asaas (Checkout + assinaturas).
 * Chave em ASAAS_API_KEY (nunca no código). Sandbox por padrão.
 * Acesso dinâmico ao env: o Next inlina `process.env.X` estático no bundle e
 * poderia ficar com o valor antigo depois de trocar o .env.
 */
const env = (nome: string): string | undefined => process.env[nome]?.trim()

const BASE = env('ASAAS_BASE_URL') || 'https://api-sandbox.asaas.com/v3'
// O `.env` do Next expande `$`, então guardamos a chave sem o `$` inicial e
// repomos aqui. Na Vercel a chave completa funciona direto.
const KEY_BRUTA = env('ASAAS_API_KEY')
const KEY = KEY_BRUTA
  ? KEY_BRUTA.startsWith('$')
    ? KEY_BRUTA
    : `$${KEY_BRUTA}`
  : undefined

export function asaasConfigurado(): boolean {
  return !!KEY
}

type ErroAsaas = { errors?: Array<{ description?: string }> }

async function asaasFetch<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  if (!KEY) throw new Error('ASAAS_API_KEY não configurada')

  const res = await fetch(`${BASE}${caminho}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      access_token: KEY,
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  })

  const texto = await res.text()
  const dados = texto ? JSON.parse(texto) : {}

  if (!res.ok) {
    const descricao = (dados as ErroAsaas)?.errors?.[0]?.description
    throw new Error(descricao ?? `Asaas respondeu ${res.status}`)
  }

  return dados as T
}

export function linkCheckout(id: string): string {
  return `https://asaas.com/checkoutSession/show?id=${id}`
}

export async function criarCheckoutAssinatura({
  valor,
  urlBase,
  referencia,
}: {
  valor: number
  urlBase: string
  referencia: string
}): Promise<{ id: string; url: string }> {
  const hoje = getHojeBR()

  const checkout = await asaasFetch<{ id: string; link?: string }>('/checkouts', {
    method: 'POST',
    body: JSON.stringify({
      billingTypes: ['CREDIT_CARD'],
      chargeTypes: ['RECURRENT'],
      minutesToExpire: 60,
      externalReference: referencia,
      callback: {
        successUrl: `${urlBase}/assinatura/sucesso`,
        cancelUrl: `${urlBase}/assinatura/cancelado`,
        expiredUrl: `${urlBase}/assinatura/expirado`,
      },
      items: [
        {
          name: 'Daily Profit Pro',
          description: 'Assinatura mensal do Daily Profit',
          quantity: 1,
          value: valor,
        },
      ],
      subscription: {
        cycle: 'MONTHLY',
        nextDueDate: `${hoje} 12:00:00`,
      },
    }),
  })

  return { id: checkout.id, url: checkout.link ?? linkCheckout(checkout.id) }
}

export async function cancelarAssinaturaAsaas(id: string): Promise<void> {
  await asaasFetch(`/subscriptions/${id}`, { method: 'DELETE' })
}
