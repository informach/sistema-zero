import type { Obra, QuartoDoJogo } from '@sistemazero/arquipelago-contracts'
import { alturaDaIlha, CENTRO_DA_CASA, PORTA, QUARTO } from '../mundo/medidas'
import { entradaDaObra, frenteDaEntrada } from '../sistemas/construcao/entrada'
import { LOTE_DA_CASA_GRANDE } from '../sistemas/construcao/lote'
import { CORPO } from '../sistemas/corpo'
import { lugarLivreNoQuarto } from '../sistemas/ponto-de-partida'
/**
 * Para onde ir quando o ponto pedido, dentro de casa, cai em cima de um móvel: o lugar livre mais
 * perto dele (ou a frente da porta, com o quarto todo tomado: na casa construída, a da porta de
 * entrada, que pode ter mudado de lugar). `null` quando o ponto já está livre.
 */
export function lugarSeguro(
  quarto: QuartoDoJogo,
  pedido: { x: number; z: number },
  obra: Obra | null,
): { x: number; y: number; z: number } | null {
  const noQuarto = { x: pedido.x - CENTRO_DA_CASA.x, z: pedido.z - CENTRO_DA_CASA.z }
  const livre = lugarLivreNoQuarto(quarto, noQuarto, QUARTO)
  if (livre === noQuarto) return null
  const entrada = obra && !livre ? entradaDaObra(obra, LOTE_DA_CASA_GRANDE) : null
  const fora = entrada
    ? frenteDaEntrada(entrada, 1.2)
    : { x: CENTRO_DA_CASA.x + PORTA.x, z: CENTRO_DA_CASA.z + QUARTO.fundo / 2 + 1.2 }
  const x = livre ? CENTRO_DA_CASA.x + livre.x : fora.x
  const z = livre ? CENTRO_DA_CASA.z + livre.z : fora.z
  return { x, y: alturaDaIlha(x, z) + CORPO.doCentroAoPe + 0.2, z }
}
