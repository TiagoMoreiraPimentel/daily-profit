export type TransferenciaSaldo = {
  carteira_origem_id: string
  carteira_destino_id: string
  valor: number | string
}

/**
 * Ajusta o saldo de cada carteira com as transferências.
 * O total geral não muda (sai de uma, entra na outra).
 */
export function aplicarTransferencias(
  saldos: Record<string, number>,
  transferencias: TransferenciaSaldo[]
): Record<string, number> {
  const resultado = { ...saldos }

  for (const t of transferencias) {
    const valor = Number(t.valor) || 0
    if (t.carteira_origem_id in resultado) resultado[t.carteira_origem_id] -= valor
    if (t.carteira_destino_id in resultado) resultado[t.carteira_destino_id] += valor
  }

  return resultado
}
