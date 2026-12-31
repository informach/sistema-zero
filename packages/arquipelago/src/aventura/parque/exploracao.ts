import { LAGUINHO } from '../aguas'
import { FIM_ESCADA } from '../escorregador'
import type { Brinquedo } from '../passeios'

export interface Embarque {
  id: Brinquedo
  acao: string
  indice?: number
  fracao?: number
}
export const cavalinhos = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3
  return { x: 76 + 4.4 * Math.sin(a), z: 17 + 4.4 * Math.cos(a), a }
})
export const cestos = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3
  return {
    x: 49 + 1.85 * Math.cos(a) + 3 * Math.sin(a),
    z: 23 + 3 * Math.cos(a) - 1.85 * Math.sin(a),
    a: a + 0.55,
  }
})
export const casco = { x: LAGUINHO.x, z: LAGUINHO.z + LAGUINHO.orbita, w: 3.22, d: 2.04 }

export function noParque(x: number, z: number) {
  return x >= 35 && x <= 110 && z >= -19 && z <= 58
}
// Só oferece o assento que pode ser alcançado daquele lado e andar.
// A área da seta continua sendo um atalho independente.
export function embarqueProximo(x: number, z: number, y: number): Embarque | undefined {
  if (!noParque(x, z)) return
  const h = y - LAGUINHO.piso
  if (
    Math.hypot(
      Math.max(0, Math.abs(x - casco.x) - casco.w / 2),
      Math.max(0, Math.abs(z - casco.z) - casco.d / 2),
    ) < 0.95 &&
    h < 1.15
  )
    return { id: 'barco', acao: 'Entrar no barco' }
  if (h < -0.12 || h > 5) return
  const perto = (cx: number, cz: number, r: number) => (x - cx) ** 2 + (z - cz) ** 2 < r * r
  if (h > 1.2 && h < 2.3 && perto(57, 6.42, 1.32)) return { id: 'roda', acao: 'Girar a roda' }
  if (h > 3.9 && Math.abs(x - 93) < 0.98 && z >= 20.65 && z < 24.3)
    return {
      id: 'toboga',
      acao: 'Escorregar',
      fracao: FIM_ESCADA + 0.16 * Math.min(1, Math.max(0, (z - 20.93) / 2.07)),
    }
  if (h < 0.5 && perto(93, 19.2, 1.25)) return { id: 'toboga', acao: 'Subir e escorregar' }
  if (h > 1 && h < 1.75 && perto(49, 41, 3.47)) return { id: 'pulo', acao: 'Pular' }
  if (h < 1.8 && perto(78, 37.3, 1.28)) return { id: 'balanco', acao: 'Balançar' }
  if (h > 0.46 && h < 2.5 && perto(76, 17, 6.22)) {
    const indice = cavalinhos.findIndex((c) => perto(c.x, c.z, 1.68))
    if (indice >= 0) return { id: 'carrossel', acao: 'Montar no cavalo', indice }
  }
  if (h > 0.32 && h < 1.8 && perto(49, 23, 5.4)) {
    const indice = cestos.findIndex((c) => perto(c.x, c.z, 1.64))
    if (indice >= 0) return { id: 'baloes', acao: 'Entrar no cesto', indice }
  }
  if (h > 0.6 && h < 1.95 && Math.abs(z - 56) < 1.18) {
    for (let indice = 0; indice < 3; indice++)
      if (Math.abs(x - 69 + indice * 3.22) < 1.25)
        return { id: 'trem', acao: 'Passear de trem', indice }
  }
  if (h > 1 && h < 2.1 && Math.abs(z - 4) < 1.14) {
    for (let indice = 0; indice < 2; indice++)
      if (Math.abs(x - 89 + indice * 3.22) < 1.25)
        return { id: 'montanha', acao: 'Começar a volta', indice }
  }
}
