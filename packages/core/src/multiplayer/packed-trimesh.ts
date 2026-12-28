/**
 * A malha de triângulos EMPACOTADA (MP-36 e MP-38, 28/12/2026): o chão e as paredes PARADOS de um
 * cenário do Molda e o tabuleiro da ponte do Mundo 3D. Os vértices vão em milímetros inteiros num
 * texto (`"x,y,z,x,y,z,…"`, a régua do heightfield empacotado) e os triângulos em índices inteiros
 * noutro texto (`"0,1,2,2,1,3,…"`). Como números, uma malha não caberia nos 256 KiB das regras (o
 * contrato reserva 24 bytes por número, `rule-wire.ts`).
 *
 * O kernel lê os mesmos textos (`collision_assets.rs`) com a mesma régua: só a forma canônica de
 * cada inteiro, a contagem exata, cada índice menor que o número de vértices, nenhum triângulo com
 * dois índices iguais ou de área zero, e todo vértice usado por algum triângulo.
 */
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import { PACKED_HEIGHTFIELD_MAX_MILLIMETRES } from './packed-heightfield'

/** O maior texto dos vértices: três coordenadas de até 11 caracteres e as vírgulas. */
export const PACKED_TRIMESH_MAX_MILLIMETRE_CHARS = limits.maxTrimeshVertices * 3 * 12
/** O maior texto dos índices: três índices de até 4 caracteres e as vírgulas. */
export const PACKED_TRIMESH_MAX_INDEX_CHARS = limits.maxTrimeshTriangles * 3 * 5

const SIGNED = /^(?:0|-?[1-9][0-9]*)$/
const UNSIGNED = /^(?:0|[1-9][0-9]*)$/

export interface PackedTrimesh {
  readonly vertexCount: number
  readonly triangleCount: number
  readonly millimetres: string
  readonly indices: string
}

/** Os vértices (em metros) e os triângulos decodificados. */
export interface DecodedTrimesh {
  readonly vertices: readonly (readonly [number, number, number])[]
  readonly triangles: readonly (readonly [number, number, number])[]
}

const millimetre = (value: number) => {
  const rounded = Math.round(value * 1000)
  return rounded === 0 ? 0 : rounded
}

/**
 * A área de um triângulo é zero? A mesma conta do kernel, na mesma ordem, sobre as coordenadas já
 * decodificadas (milímetros / 1000): só um produto vetorial exatamente nulo conta.
 */
export function packedTriangleIsFlat(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
): boolean {
  const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!]
  const w = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!]
  return (
    u[1]! * w[2]! - u[2]! * w[1]! === 0 &&
    u[2]! * w[0]! - u[0]! * w[2]! === 0 &&
    u[0]! * w[1]! - u[1]! * w[0]! === 0
  )
}

/**
 * Triângulos soltos (nove números por triângulo, em metros) → a malha empacotada: arredonda cada
 * vértice ao milímetro, junta os vértices iguais e tira os triângulos que ficaram sem área. Devolve
 * `null` quando nada sobra. Quem chama confere os tetos (`maxTrimeshVertices`,
 * `maxTrimeshTriangles`) e reparte a malha antes, se precisar.
 */
export function encodePackedTrimesh(triangles: ArrayLike<number>): PackedTrimesh | null {
  if (triangles.length % 9 !== 0) throw new Error('A malha precisa de nove números por triângulo.')
  const index = new Map<string, number>()
  const coordinates: number[] = []
  const decoded: (readonly [number, number, number])[] = []
  const indices: number[] = []
  const vertex = (offset: number) => {
    const point = [
      millimetre(triangles[offset]!),
      millimetre(triangles[offset + 1]!),
      millimetre(triangles[offset + 2]!),
    ] as const
    if (
      !point.every(
        (v) => Number.isSafeInteger(v) && Math.abs(v) <= PACKED_HEIGHTFIELD_MAX_MILLIMETRES,
      )
    )
      throw new Error('Um vértice da malha está longe demais da origem.')
    const key = point.join(',')
    let found = index.get(key)
    if (found === undefined) {
      found = decoded.length
      index.set(key, found)
      coordinates.push(...point)
      decoded.push([point[0] / 1000, point[1] / 1000, point[2] / 1000])
    }
    return found
  }
  const pending: [number, number, number][] = []
  for (let i = 0; i < triangles.length; i += 9)
    pending.push([vertex(i), vertex(i + 3), vertex(i + 6)])
  // Só os vértices de triângulos que ficam: a régua do kernel exige que todo vértice seja usado.
  const kept = pending.filter(
    ([a, b, c]) =>
      a !== b && b !== c && a !== c && !packedTriangleIsFlat(decoded[a]!, decoded[b]!, decoded[c]!),
  )
  if (!kept.length) return null
  const renumber = new Map<number, number>()
  const used: number[] = []
  for (const triangle of kept)
    for (const old of triangle) {
      let next = renumber.get(old)
      if (next === undefined) {
        next = used.length
        renumber.set(old, next)
        used.push(old)
      }
      indices.push(next)
    }
  return {
    vertexCount: used.length,
    triangleCount: kept.length,
    millimetres: used
      .map(
        (old) => `${coordinates[old * 3]},${coordinates[old * 3 + 1]},${coordinates[old * 3 + 2]}`,
      )
      .join(','),
    indices: indices.join(','),
  }
}

/** Os textos → a malha, ou `null` fora da régua do kernel. */
export function decodePackedTrimesh(asset: PackedTrimesh): DecodedTrimesh | null {
  const { vertexCount, triangleCount, millimetres, indices } = asset
  if (
    !Number.isSafeInteger(vertexCount) ||
    !Number.isSafeInteger(triangleCount) ||
    vertexCount < 3 ||
    vertexCount > limits.maxTrimeshVertices ||
    triangleCount < 1 ||
    triangleCount > limits.maxTrimeshTriangles ||
    typeof millimetres !== 'string' ||
    typeof indices !== 'string' ||
    millimetres.length > PACKED_TRIMESH_MAX_MILLIMETRE_CHARS ||
    indices.length > PACKED_TRIMESH_MAX_INDEX_CHARS
  )
    return null
  const coordinateTokens = millimetres.split(',')
  const indexTokens = indices.split(',')
  if (coordinateTokens.length !== vertexCount * 3 || indexTokens.length !== triangleCount * 3)
    return null
  const coordinates: number[] = []
  for (const token of coordinateTokens) {
    if (!SIGNED.test(token)) return null
    const value = Number(token)
    if (!Number.isSafeInteger(value) || Math.abs(value) > PACKED_HEIGHTFIELD_MAX_MILLIMETRES)
      return null
    coordinates.push(value / 1000)
  }
  const vertices: [number, number, number][] = []
  for (let i = 0; i < coordinates.length; i += 3)
    vertices.push([coordinates[i]!, coordinates[i + 1]!, coordinates[i + 2]!])
  const used = new Uint8Array(vertexCount)
  const triangles: [number, number, number][] = []
  for (let i = 0; i < indexTokens.length; i += 3) {
    const triangle: number[] = []
    for (const token of indexTokens.slice(i, i + 3)) {
      if (!UNSIGNED.test(token)) return null
      const value = Number(token)
      if (!Number.isSafeInteger(value) || value >= vertexCount) return null
      triangle.push(value)
    }
    const [a, b, c] = triangle as [number, number, number]
    if (a === b || b === c || a === c) return null
    if (packedTriangleIsFlat(vertices[a]!, vertices[b]!, vertices[c]!)) return null
    used[a] = used[b] = used[c] = 1
    triangles.push([a, b, c])
  }
  if (!used.every((v) => v === 1)) return null
  return { vertices, triangles }
}
