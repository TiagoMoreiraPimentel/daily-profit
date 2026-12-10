import type { Localidade } from './localidade'

/**
 * Detecta a localidade do visitante ANTES do cadastro.
 * Não usa dados do perfil (o usuário ainda não tem conta): apenas sinais
 * que o navegador/rede enviam no próprio request.
 *
 * Prioridade:
 * 1. Geografia do IP (header do Vercel/Cloudflare), quando disponível.
 * 2. Idioma pedido pelo navegador (Accept-Language).
 * 3. Inglês/EUA como padrão para visitantes de outros países.
 */
export function detectarLocalidade({
  pais,
  idiomaAceito,
}: {
  pais?: string | null
  idiomaAceito?: string | null
}): Localidade {
  const country = (pais ?? '').trim().toUpperCase()
  if (country === 'BR') return 'BR'
  if (country === 'US') return 'EUA'

  const idiomas = (idiomaAceito ?? '').toLowerCase()
  const primario = idiomas.split(',')[0]?.split(';')[0]?.trim() ?? ''
  if (primario.startsWith('pt')) return 'BR'
  if (primario.startsWith('en')) return 'EUA'
  if (/(^|,)\s*pt\b/.test(idiomas)) return 'BR'

  return 'EUA'
}

/** Idioma padrão da landing para a localidade detectada. */
export function localeDaLocalidade(localidade: Localidade): 'pt-BR' | 'en' {
  return localidade === 'EUA' ? 'en' : 'pt-BR'
}
