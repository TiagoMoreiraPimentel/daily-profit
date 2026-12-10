import { headers } from 'next/headers'
import { detectarLocalidade } from './deteccao-localidade'
import type { Localidade } from './localidade'

/**
 * Localidade do visitante para páginas públicas (landing e auth),
 * antes de existir perfil. Lê a geografia do IP (quando a hospedagem
 * fornece) e, como fallback, o idioma pedido pelo navegador.
 */
export async function getLocalidadeDoRequest(): Promise<Localidade> {
  const h = await headers()
  return detectarLocalidade({
    pais: h.get('x-vercel-ip-country') ?? h.get('cf-ipcountry'),
    idiomaAceito: h.get('accept-language'),
  })
}
