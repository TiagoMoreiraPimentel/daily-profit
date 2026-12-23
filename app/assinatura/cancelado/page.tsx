import { AssinaturaRetorno } from '../retorno'

export default function AssinaturaCancelada() {
  return (
    <AssinaturaRetorno
      emoji="↩️"
      titulo="Pagamento cancelado"
      texto="Nada foi cobrado. Você pode tentar de novo quando quiser."
    />
  )
}
