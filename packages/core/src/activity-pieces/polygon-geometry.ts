import { area } from './geometria'
import type { Ponto } from './tipos'

/** Interseção de dois convexos anti-horários, sem amostrar pixels da mesa. */
export function intersectPiecePolygons(subject: readonly Ponto[], clip: readonly Ponto[]): Ponto[] {
  let result = [...subject]
  for (let i = 0; i < clip.length && result.length; i++) {
    const a = clip[i]
    const b = clip[(i + 1) % clip.length]
    if (!a || !b) continue
    const signed = (p: Ponto) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    const input = result
    result = []
    let previous = input[input.length - 1]
    if (!previous) continue
    let previousSide = signed(previous)
    for (const current of input) {
      const currentSide = signed(current)
      if (currentSide >= 0 !== previousSide >= 0) {
        const fraction = previousSide / (previousSide - currentSide)
        result.push([
          previous[0] + (current[0] - previous[0]) * fraction,
          previous[1] + (current[1] - previous[1]) * fraction,
        ])
      }
      if (currentSide >= 0) result.push(current)
      previous = current
      previousSide = currentSide
    }
  }
  return result
}

export function piecePolygonIntersectionArea(a: readonly Ponto[], b: readonly Ponto[]): number {
  return area(intersectPiecePolygons(a, b))
}

/** As partes de uma peça/alvo são uma decomposição, não camadas sobrepostas. */
export function piecePolygonPartsAreDisjoint(parts: readonly (readonly Ponto[])[]): boolean {
  return parts.every((part, i) =>
    parts
      .slice(i + 1)
      .every(
        (other) =>
          piecePolygonIntersectionArea(part, other) <= Math.min(area(part), area(other)) * 1e-8,
      ),
  )
}

/** Folga do contato da mesa, limitada também pela área para não engolir figuras pequenas. */
export function piecePolygonTolerance(part: readonly Ponto[]): number {
  let perimeter = 0
  for (let i = 0; i < part.length; i++) {
    const a = part[i]
    const b = part[(i + 1) % part.length]
    if (a && b) perimeter += Math.hypot(b[0] - a[0], b[1] - a[1])
  }
  return Math.min(area(part) * 0.001, perimeter * 0.001)
}
