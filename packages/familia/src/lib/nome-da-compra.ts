/** Apenas para exibição. Mantém os nomes originais no pedido e nos termos. */
export function nomeDaCompra(name: string) {
  return name
    .replace(/^Assinatura familiar\s*[—–]\s*mensal$/i, 'Assinatura mensal da família')
    .replace(/^Assinatura familiar\s*[—–]\s*12 meses$/i, 'Assinatura da família por 12 meses')
    .replace(/\s*[—–]\s*/g, ' · ')
}
