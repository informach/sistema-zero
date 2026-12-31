import type { Lote } from './casa'
import type { Casa } from './catalogo'
export function casaInicial(baseLot: Lote, i: number): Casa {
  const obra = structuredClone(baseLot.obraInicial)
  if (i) obra.paredes = structuredClone([...baseLot.paredesTravadas])
  return {
    obra,
    roof: i ? 1 : 0,
    decor: [
      ['bed', -4, -6, 0],
      ['desk', -0.5, -6.8, 0],
      ['sofa', -3.6, -2, 1],
      ['bear', -1, -1.5, 0],
      ['floorlamp', -5.44, -3.53, 0],
    ],
  }
}
