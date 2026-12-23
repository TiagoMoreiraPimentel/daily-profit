import { AssinaturaRetorno } from '../retorno'

export default function AssinaturaSucesso() {
  return (
    <AssinaturaRetorno
      emoji="✅"
      titulo="Pagamento concluído!"
      texto="Estamos confirmando com o Asaas. Seu acesso é liberado em instantes; se ainda não aparecer, atualize o dashboard em alguns segundos."
    />
  )
}
