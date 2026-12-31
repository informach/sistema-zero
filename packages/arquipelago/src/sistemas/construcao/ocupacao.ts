import { CATALOGO_DE_OBJETOS, type ObjetoDaCasa } from '@sistemazero/arquipelago-contracts'
import type { Celula } from './lote'
/** A área na grade com o giro (em quartos de volta): de lado, largura e fundo trocam. */
export function areaComGiro(id: ObjetoDaCasa, giro: number): { largura: number; fundo: number } {
  const { largura, fundo } = CATALOGO_DE_OBJETOS[id].molde.area
  return giro % 2 === 0 ? { largura, fundo } : { largura: fundo, fundo: largura }
}

/** As células que o objeto ocupa (a célula guardada é o canto de x e z menores). */
export function celulasDoObjeto(o: {
  id: ObjetoDaCasa
  x: number
  z: number
  giro: number
}): Celula[] {
  const { largura, fundo } = areaComGiro(o.id, o.giro)
  const celulas: Celula[] = []
  for (let dz = 0; dz < fundo; dz++)
    for (let dx = 0; dx < largura; dx++) celulas.push({ x: o.x + dx, z: o.z + dz })
  return celulas
}
