import type { Ponto, Vetor3 } from './tipos'

const EPSILON = 1e-8

/** A mesa representa cada parte como um convexo anti-horário de área positiva. */
export function isValidPiecePolygon(points: readonly Ponto[]): boolean {
  if (new Set(points.map((point) => point.join(','))).size !== points.length) return false
  let twiceArea = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    if (!a || !b || Math.hypot(b[0] - a[0], b[1] - a[1]) <= EPSILON) return false
    twiceArea += a[0] * b[1] - b[0] * a[1]
    // Todo vértice fica no semiplano esquerdo de cada aresta. Também recusa estrelas.
    if (
      points.some((p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < -EPSILON)
    )
      return false
  }
  return twiceArea > EPSILON
}

/** Quatro vértices não coplanares são necessários para representar um sólido. */
export function isValidPieceSolid(vertices: readonly Vetor3[]): boolean {
  if (new Set(vertices.map((vertex) => vertex.join(','))).size !== vertices.length) return false
  const origin = vertices[0]
  if (!origin) return false
  const relative = vertices
    .slice(1)
    .map((v) => [v[0] - origin[0], v[1] - origin[1], v[2] - origin[2]] as const)
  for (let i = 0; i < relative.length; i++) {
    const a = relative[i]
    if (!a) continue
    for (let j = i + 1; j < relative.length; j++) {
      const b = relative[j]
      if (!b) continue
      const cross = [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ] as const
      if (
        relative.some(
          (c) => Math.abs(cross[0] * c[0] + cross[1] * c[1] + cross[2] * c[2]) > EPSILON,
        )
      )
        return true
    }
  }
  return false
}
