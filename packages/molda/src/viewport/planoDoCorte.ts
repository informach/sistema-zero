import { Plane, Vector3 } from 'three'
import type { Bounds } from '../model/transform'

/**
 * O Corte do Visionário (18/12/2026, "Corte aberto"): um plano por eixo que corta o modelo SÓ NA
 * TELA, para ver dentro. Nunca muda o documento, a foto nem o .glb.
 *
 * - `eixo`: o eixo do mundo que o plano atravessa. Na tela, Frente = `z` (a vista de frente olha
 *   de +z), Lado = `x` (de +x) e Cima = `y` (de +y).
 * - `t`: ONDE o plano passa, de 0 (o começo do modelo no eixo, o menor valor) a 1 (o fim, o maior);
 *   0,5 corta no meio. As medidas são as do modelo visível (sem guias), com 1 mm de folga em cada
 *   ponta: em 0 e em 1 o plano fica fora do modelo, sem raspar a face da ponta.
 * - `invertido`: qual lado fica. Sem inverter, fica o lado do começo (o menor valor) e sai o lado de
 *   quem olha pela vista reta do mesmo eixo; invertido, fica o lado do fim. O plano não sai do lugar.
 */
export type SceneSectionAxis = 'x' | 'y' | 'z'
export interface SceneSection {
  eixo: SceneSectionAxis
  /** 0 a 1; fora disso (ou não finito) vale a ponta mais perto (não finito = o meio). */
  t: number
  invertido: boolean
}

const EIXO = { x: 0, y: 1, z: 2 } as const
/** A folga das pontas, em blocos (1 mm com 1 m por bloco). */
export const CORTE_FOLGA = 1e-3

/**
 * O plano do corte no formato do Three: fica o que tem `normal · p + constant >= 0` (o que o
 * `clippingPlanes` desenha e o toque aceita). `null` sem medidas (nada a cortar).
 */
export function planoDoCorte(bounds: Bounds | null, corte: SceneSection): Plane | null {
  if (!bounds) return null
  const i = EIXO[corte.eixo]
  const t = Number.isFinite(corte.t) ? Math.min(1, Math.max(0, corte.t)) : 0.5
  const lo = bounds.min[i]! - CORTE_FOLGA
  const hi = bounds.max[i]! + CORTE_FOLGA
  const onde = lo + t * (hi - lo)
  const normal = new Vector3()
  normal.setComponent(i, corte.invertido ? 1 : -1)
  // Sem inverter: −p + onde ≥ 0, fica p ≤ onde. Invertido: p − onde ≥ 0, fica p ≥ onde.
  return new Plane(normal, corte.invertido ? -onde : onde)
}

/** O ponto fica (não foi cortado)? Sem plano, tudo fica. */
export function corteMantem(plano: Plane | null, ponto: Vector3): boolean {
  return !plano || plano.distanceToPoint(ponto) >= -1e-9
}

/** O toque ignora o que ficou do lado cortado: some da lista o acerto que caiu ali. */
export function semOLadoCortado<T extends { point: Vector3 }>(
  hits: readonly T[],
  plano: Plane | null,
): T[] {
  return plano ? hits.filter((hit) => corteMantem(plano, hit.point)) : [...hits]
}
