import { planosConvexos } from './geometria'
import type { Vetor3 } from './tipos'

type Plane = ReturnType<typeof planosConvexos>[number]
const dot = (a: Vetor3, b: Vetor3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sub = (a: Vetor3, b: Vetor3): Vetor3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Vetor3, b: Vetor3): Vetor3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

export type PieceConvexSolid = {
  vertices: readonly Vetor3[]
  planes: Plane[]
  edges: Vetor3[]
  volume: number
  tolerance: number
}

/** Ignora pontos interiores/colineares de uma face ao montar o seu contorno. */
function convexFace(vertices: readonly Vetor3[], normal: Vetor3): Vetor3[] {
  const u = cross(normal, Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])
  const v = cross(normal, u)
  const points = vertices
    .map((vertex) => ({ vertex, x: dot(vertex, u), y: dot(vertex, v) }))
    .sort((a, b) => a.x - b.x || a.y - b.y)
  type Point = (typeof points)[number]
  const turn = (a: Point, b: Point, c: Point) =>
    (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  const half = (input: typeof points) => {
    const hull: typeof points = []
    for (const point of input) {
      while (hull.length >= 2) {
        const a = hull[hull.length - 2]
        const b = hull[hull.length - 1]
        if (!a || !b || turn(a, b, point) > 1e-12) break
        hull.pop()
      }
      hull.push(point)
    }
    return hull.slice(0, -1)
  }
  return [...half(points), ...half([...points].reverse())].map((point) => point.vertex)
}

/** Faces e arestas do fecho convexo. Cada face entra uma única vez no volume. */
export function pieceConvexSolid(vertices: readonly Vetor3[]): PieceConvexSolid {
  const planes = planosConvexos(vertices)
  const center: Vetor3 = [0, 1, 2].map(
    (axis) => vertices.reduce((sum, vertex) => sum + (vertex[axis] ?? 0), 0) / vertices.length,
  ) as [number, number, number]
  const faces = planes.map((plane) =>
    convexFace(
      vertices.filter((vertex) => Math.abs(dot(plane.n, vertex) - plane.d) < 1e-8),
      plane.n,
    ),
  )
  let volume = 0
  const edges: Vetor3[] = []
  for (const [index, face] of faces.entries()) {
    const plane = planes[index]
    if (!plane || face.length < 3) continue
    const middle: Vetor3 = [0, 1, 2].map(
      (axis) => face.reduce((sum, vertex) => sum + (vertex[axis] ?? 0), 0) / face.length,
    ) as [number, number, number]
    for (let i = 0; i < face.length; i++) {
      const a = face[i]
      const b = face[(i + 1) % face.length]
      if (!a || !b) continue
      const edge = sub(b, a)
      if (Math.hypot(...edge) > 1e-9) edges.push(edge)
      volume += Math.abs(dot(sub(middle, center), cross(sub(a, center), sub(b, center)))) / 6
    }
  }
  const widths = [0, 1, 2].map((axis) => {
    const values = vertices.map((vertex) => vertex[axis] ?? 0)
    return Math.max(...values) - Math.min(...values)
  })
  return {
    vertices,
    planes,
    edges,
    volume,
    tolerance: Math.min(0.001, ...widths.map((v) => v * 1e-5)),
  }
}

/** Eixos das faces e produtos das arestas: SAT completo para convexos no espaço. */
export function pieceSolidsOverlap(a: PieceConvexSolid, b: PieceConvexSolid): boolean {
  const tolerance = Math.min(a.tolerance, b.tolerance)
  const separated = (axis: Vetor3) => {
    const length = Math.hypot(...axis)
    if (length < 1e-10) return false
    const project = (vertices: readonly Vetor3[]) => {
      const values = vertices.map((vertex) => dot(vertex, axis) / length)
      return [Math.min(...values), Math.max(...values)] as const
    }
    const av = project(a.vertices)
    const bv = project(b.vertices)
    return Math.min(av[1], bv[1]) - Math.max(av[0], bv[0]) <= tolerance
  }
  if (a.planes.some((plane) => separated(plane.n)) || b.planes.some((plane) => separated(plane.n)))
    return false
  for (const edgeA of a.edges)
    for (const edgeB of b.edges) if (separated(cross(edgeA, edgeB))) return false
  return true
}
