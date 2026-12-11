/**
 * O pedido de ajuda do Inventor em três partes (proposta visual de 11/12/2026, prancha P15): o
 * guia pede que a criança diga o que queria, o que acontece e o que já tentou. As três viram o
 * texto de sempre do pedido de ajuda (o servidor não muda); a parte vazia não entra.
 */
export interface AjudaEmTresPartes {
  queria: string
  acontece: string
  tentei: string
}

export const AJUDA_VAZIA: AjudaEmTresPartes = { queria: '', acontece: '', tentei: '' }

export const PARTES_DA_AJUDA = [
  { campo: 'queria', rotulo: 'O que você queria fazer?', prefixo: 'Eu queria' },
  { campo: 'acontece', rotulo: 'O que acontece?', prefixo: 'O que acontece' },
  { campo: 'tentei', rotulo: 'O que você já tentou?', prefixo: 'Já tentei' },
] as const

export function textoDaAjuda(partes: AjudaEmTresPartes): string {
  return PARTES_DA_AJUDA.flatMap(({ campo, prefixo }) => {
    const valor = partes[campo].trim()
    return valor ? [`${prefixo}: ${valor}`] : []
  }).join('\n')
}
