import {
  celulasNaPose,
  type Desafio,
  type Montagem,
  partesNaPose,
  planosConvexos,
  type Vetor3,
  verticesNaPose,
} from '@sistemazero/core/activity-pieces'

export type PieceView = 'top' | 'isometric' | 'front' | 'side'
export type ScenePoint = readonly [number, number]
export type PieceSceneShape = Readonly<{
  id: string
  name: string
  color: string
  faces: readonly (readonly Vetor3[])[]
}>

export function pieceFaceKey(face: readonly Vetor3[]): string {
  return face
    .map((vertex) => vertex.join(','))
    .sort()
    .join(';')
}

/** As faces em contato entre cubinhos ficam no interior da mesma peça. */
function surfaceFaces(faces: readonly Vetor3[][]): Vetor3[][] {
  const unique = new Map<string, Vetor3[] | null>()
  for (const face of faces) {
    const key = pieceFaceKey(face)
    unique.set(key, unique.has(key) ? null : face)
  }
  return [...unique.values()].filter((face): face is Vetor3[] => face !== null)
}

const cubeFaces = ([x, y, z]: Vetor3): Vetor3[][] => [
  [
    [x, y, z],
    [x + 1, y, z],
    [x + 1, y + 1, z],
    [x, y + 1, z],
  ],
  [
    [x, y, z + 1],
    [x + 1, y, z + 1],
    [x + 1, y + 1, z + 1],
    [x, y + 1, z + 1],
  ],
  [
    [x, y, z],
    [x + 1, y, z],
    [x + 1, y, z + 1],
    [x, y, z + 1],
  ],
  [
    [x, y + 1, z],
    [x + 1, y + 1, z],
    [x + 1, y + 1, z + 1],
    [x, y + 1, z + 1],
  ],
  [
    [x, y, z],
    [x, y + 1, z],
    [x, y + 1, z + 1],
    [x, y, z + 1],
  ],
  [
    [x + 1, y, z],
    [x + 1, y + 1, z],
    [x + 1, y + 1, z + 1],
    [x + 1, y, z + 1],
  ],
]

function solidFaces(vertices: readonly Vetor3[]): Vetor3[][] {
  return planosConvexos(vertices)
    .map(({ n, d }) => {
      const face = vertices.filter(
        (v) => Math.abs(n[0] * v[0] + n[1] * v[1] + n[2] * v[2] - d) < 1e-7,
      )
      const center: Vetor3 = [0, 1, 2].map(
        (axis) => face.reduce((total, v) => total + (v[axis] ?? 0), 0) / face.length,
      ) as [number, number, number]
      const first = face[0]
      if (!first) return []
      const u: Vetor3 = [first[0] - center[0], first[1] - center[1], first[2] - center[2]]
      const v: Vetor3 = [
        n[1] * u[2] - n[2] * u[1],
        n[2] * u[0] - n[0] * u[2],
        n[0] * u[1] - n[1] * u[0],
      ]
      const angle = (point: Vetor3) => {
        const offset = point.map((value, index) => value - (center[index] ?? 0))
        return Math.atan2(
          offset.reduce((total, value, index) => total + value * (v[index] ?? 0), 0),
          offset.reduce((total, value, index) => total + value * (u[index] ?? 0), 0),
        )
      }
      return [...face].sort((a, b) => angle(a) - angle(b))
    })
    .filter((face) => face.length >= 3)
}

export function projectPiecePoint([x, y, z]: Vetor3, view: PieceView): ScenePoint {
  if (view === 'isometric') return [((x - y) * Math.sqrt(3)) / 2, -(x + y) / 2 - z]
  if (view === 'front') return [x, -z]
  if (view === 'side') return [y, -z]
  return [x, -y]
}

/** Inversa do desenho na altura da peça selecionada, para o arrasto opcional. */
export function piecePointOnTable(
  [x, y]: ScenePoint,
  view: PieceView,
  z: number,
): ScenePoint | null {
  if (view === 'top') return [x, -y]
  if (view === 'isometric') return [-y - z + x / Math.sqrt(3), -y - z - x / Math.sqrt(3)]
  return null
}

export function pieceDepth([x, y, z]: Vetor3, view: PieceView): number {
  if (view === 'isometric') return -x - y + z
  if (view === 'front') return -y
  if (view === 'side') return x
  return z
}

export function piecesSceneGeometry(
  challenge: Desafio,
  arrangement: Montagem,
): {
  target: readonly (readonly Vetor3[])[]
  pieces: PieceSceneShape[]
} {
  if (
    (challenge.tipo === 'malha-plano' || challenge.tipo === 'malha-espaco') &&
    arrangement.tipo === 'malha'
  ) {
    const flat = challenge.tipo === 'malha-plano'
    const faces = (cell: Vetor3) => (flat ? [cubeFaces(cell)[0] ?? []] : cubeFaces(cell))
    return {
      target: surfaceFaces(challenge.alvo.flatMap(faces)),
      pieces: challenge.pecas.map((piece) => ({
        id: piece.id,
        name: piece.nome,
        color: piece.cor,
        faces: arrangement.poses[piece.id]
          ? surfaceFaces(celulasNaPose(piece, arrangement.poses[piece.id]!, flat).flatMap(faces))
          : [],
      })),
    }
  }
  if (challenge.tipo === 'livre-plano' && arrangement.tipo === 'livre-plano') {
    const lift = (point: readonly [number, number]): Vetor3 => [point[0], point[1], 0]
    return {
      target: challenge.alvo.map((part) => part.map(lift)),
      pieces: challenge.pecas.map((piece) => ({
        id: piece.id,
        name: piece.nome,
        color: piece.cor,
        faces: arrangement.poses[piece.id]
          ? partesNaPose(piece, arrangement.poses[piece.id]!).map((part) => part.map(lift))
          : [],
      })),
    }
  }
  if (challenge.tipo === 'livre-espaco' && arrangement.tipo === 'livre-espaco') {
    return {
      target: solidFaces(challenge.alvo),
      pieces: challenge.pecas.map((piece) => ({
        id: piece.id,
        name: piece.nome,
        color: piece.cor,
        faces: arrangement.poses[piece.id]
          ? solidFaces(verticesNaPose(piece, arrangement.poses[piece.id]!))
          : [],
      })),
    }
  }
  return { target: [], pieces: [] }
}
