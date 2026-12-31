import { aguaCobertaEm, dentroDaAgua, discoTocaAgua } from '../agua'
import { CORPO } from '../corpo'
/** O avatar nada quando a cintura (esta altura acima dos pés, o quadril) passa da linha da água. */
export const CINTURA = CORPO.cintura
/**
 * A superfície da água sobre (x, z): o mar ou o lago mais alto em volta (os lagos das ilhas
 * completas têm fundo na colisão, então a mesma regra vale nos dois).
 */
export function superficieDaAgua(
  aguas: readonly (Parameters<typeof dentroDaAgua>[0] & {
    y: number
    cobre?: (x: number, z: number) => boolean
  })[],
  nivelDoMar: number,
  x: number,
  z: number,
  raio = 0,
): number {
  let superficie = nivelDoMar
  for (const a of aguas)
    if (aguaCobertaEm(aguas, a, x, z)) continue
    else if (a.consultaNivel) {
      const nivel = a.consultaNivel(x, z, raio)
      if (nivel !== null) superficie = Math.max(superficie, nivel)
    } else if (raio > 0 ? discoTocaAgua(a, x, z, raio) : dentroDaAgua(a, x, z))
      superficie = Math.max(superficie, a.y)
  return superficie
}
