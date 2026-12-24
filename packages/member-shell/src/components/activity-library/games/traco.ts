import {
  FAISCA_DRAW_POINTS_MAX,
  type FaiscaPoint,
  faiscaNearestItem,
} from '@sistemazero/core/activity-games'

/** O traço da folha de desenho, em unidades da folha (1000 × 600). */
export type Traco = readonly FaiscaPoint[]

/** Até aqui a ponta da linha pega o bichinho: ele inteiro e um bom espaço em volta. */
export const ALCANCE_DO_DEDO = 110
/** Menos que isto é um toque, mesmo com o dedo tremendo. */
export const TREMOR_DO_TOQUE = 30
const PASSO = 10

/** O bichinho que uma ponta da linha pega, ou `null` longe de todos. */
export function bichinhoPerto<T extends Readonly<{ x: number; y: number }>>(
  ponto: FaiscaPoint,
  itens: readonly T[],
): T | null {
  return itens[faiscaNearestItem(ponto, itens, ALCANCE_DO_DEDO)] ?? null
}

/**
 * O traço com mais um ponto. Pontos colados não entram, e o traço comprido perde um ponto sim, outro
 * não: a linha segue o dedo até o fim e continua cabendo no que o servidor guarda.
 */
export function crescerTraco(traco: Traco, ponto: FaiscaPoint): Traco {
  const ultimo = traco[traco.length - 1]
  if (ultimo && Math.hypot(ponto[0] - ultimo[0], ponto[1] - ultimo[1]) < PASSO) return traco
  const folgado =
    traco.length < FAISCA_DRAW_POINTS_MAX - 2 ? traco : traco.filter((_, i) => i % 2 === 0)
  return [...folgado, ponto]
}

/** O dedo não saiu do lugar: é toque, não linha. */
export function foiSoUmToque(traco: Traco): boolean {
  const [inicio] = traco
  return (
    !inicio || traco.every(([x, y]) => Math.hypot(x - inicio[0], y - inicio[1]) <= TREMOR_DO_TOQUE)
  )
}
