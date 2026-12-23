import { AssinaturaRetorno } from '../retorno'

export default function AssinaturaExpirada() {
  return (
    <AssinaturaRetorno
      emoji="⌛"
      titulo="Pagamento expirado"
      texto="O link expirou. Gere um novo pagamento pelo app."
    />
  )
}
