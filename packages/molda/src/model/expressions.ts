import {
  type CharacterFace,
  expressions,
  faceField,
  faceUrl,
  newFace,
} from '@sistemazero/core/character-face'
import { deflateSync, inflateSync } from 'fflate'
import type { Vec3 } from '../core/model'
import { base64ToBytes, bytesToBase64 } from '../core/skinCodec'
import type { SceneGeometry } from '../scene/document'
import { buildSceneGeometry, type SceneGeometryBuffers } from '../scene/geometry'
import { add, cross, dot, length, normalize, scale, sub } from './vec'

export interface FaceAttachment {
  shape: string
  surface: string
  triangle: number
  weights: Vec3
  topology?: string
  carinha: CharacterFace
}
export type SavedFace = FaceAttachment & { sheet: string }
export const faceSize = 160,
  sheetWidth = faceSize * expressions.length

const pixelLength = sheetWidth * faceSize * 4
export function encodeSheet(pixels: Uint8Array) {
  return bytesToBase64(deflateSync(pixels, { level: 3 }))
}
// A fixed bound also rejects sheets with more than five frames.
export function decodeSheet(sheet: string) {
  const bytes = sheet.length < 2 * pixelLength ? base64ToBytes(sheet) : null
  if (!bytes) throw Error('Folha de expressões inválida.')
  const pixels = inflateSync(bytes, { out: new Uint8Array(pixelLength + 1) })
  if (pixels.length !== pixelLength) throw Error('Tamanho da carinha inválido.')
  return pixels
}
function topologyOf(part: SceneGeometry, id: string) {
  return part.kind === 'mesh'
    ? JSON.stringify(part.faces[id]?.corners.map((c) => c.vertexId))
    : undefined
}

/** The triangle number is relative to the face. Reordering unrelated faces is safe. */
export function attach(
  part: SceneGeometry,
  built: SceneGeometryBuffers,
  index: number,
  weights: Vec3,
  carinha: CharacterFace = newFace(),
): FaceAttachment | null {
  const surface = built.faceIds[index]
  if (!surface) return null
  const triangle = built.faceIds.slice(0, index).filter((id) => id === surface).length
  const topology = topologyOf(part, surface)
  return {
    shape: part.kind,
    surface,
    triangle,
    weights,
    ...(topology ? { topology } : {}),
    carinha,
  }
}

export function readAttachment(raw: unknown): SavedFace {
  const r = raw as Partial<SavedFace> | null
  const { carinha } = faceField((r ?? {}) as Record<string, unknown>)
  const w = r?.weights

  if (
    !r ||
    !carinha ||
    typeof r.shape !== 'string' ||
    r.shape.length > 32 ||
    typeof r.surface !== 'string' ||
    !r.surface ||
    r.surface.length > 128 ||
    typeof r.triangle !== 'number' ||
    !Number.isInteger(r.triangle) ||
    r.triangle < 0 ||
    r.triangle > 100000 ||
    !Array.isArray(w) ||
    w.length !== 3 ||
    !w.every((n) => Number.isFinite(n) && n >= 0 && n <= 1) ||
    Math.abs(w[0] + w[1] + w[2] - 1) > 0.0001 ||
    typeof r.sheet !== 'string' ||
    (r.topology !== undefined && (typeof r.topology !== 'string' || r.topology.length > 65536))
  )
    throw new Error('Carinha inválida.')
  decodeSheet(r.sheet)
  return {
    shape: r.shape,
    surface: r.surface,
    triangle: r.triangle,
    weights: [...w],
    carinha,
    sheet: r.sheet,
    ...(r.topology ? { topology: r.topology } : {}),
  }
}

export async function bakeFace(anchor: FaceAttachment): Promise<SavedFace> {
  const canvas = document.createElement('canvas')
  canvas.width = sheetWidth
  canvas.height = faceSize
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Não consegui desenhar a carinha.')
  for (const [i, expression] of expressions.entries()) {
    const img = new Image()
    img.src = faceUrl(faceArt(anchor), expression, faceSize, faceSize)
    await img.decode()
    ctx.drawImage(img, faceSize * i, 0)
  }
  return {
    ...anchor,
    sheet: encodeSheet(new Uint8Array(ctx.getImageData(0, 0, sheetWidth, faceSize).data.buffer)),
  }
}

export function faceArt(attachment: FaceAttachment): CharacterFace {
  return { ...attachment.carinha, x: 0.5, y: 0.5, size: 0.96, angle: 0 }
}
export type FacePatch = {
  positions: number[]
  normals: number[]
  uvs: number[]
  fit: number
  samples: Array<{ first: number; weights: Vec3 }>
}
type Corner = { weights: Vec3; point: Vec3; uv: [number, number] }

/** Clip the decal to its square as well as the visible side of the surface. */
function clip(polygon: Corner[], axis: 0 | 1, edge: 0 | 1) {
  const out: Corner[] = []
  let prev = polygon.at(-1)
  if (!prev) return out
  for (const next of polygon) {
    const a = prev.uv[axis] - edge,
      b = next.uv[axis] - edge
    if (a * b < 0) {
      const t = a / (a - b)
      out.push({
        weights: add(prev.weights, scale(sub(next.weights, prev.weights), t)),
        point: add(prev.point, scale(sub(next.point, prev.point), t)),
        uv: [
          prev.uv[0] + t * (next.uv[0] - prev.uv[0]),
          prev.uv[1] + t * (next.uv[1] - prev.uv[1]),
        ],
      })
    }
    if (edge ? b <= 0 : b >= 0) out.push(next)
    prev = next
  }
  return out
}
function xyz(data: Float32Array, i: number): Vec3 {
  return [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0]
}

/** Local geometry before pivot and rotation, shared by preview, thumbnail and GLB. */
export function facePatch(
  part: SceneGeometry,
  anchor: FaceAttachment | undefined,
  g = buildSceneGeometry(part),
): FacePatch | null {
  if (!anchor || part.kind !== anchor.shape) return null

  const faces: number[] = []
  for (let i = 0; i < g.faceIds.length; i++) if (g.faceIds[i] === anchor.surface) faces.push(i)
  const t = faces[anchor.triangle]
  if (t === undefined || anchor.topology !== topologyOf(part, anchor.surface)) return null
  const verts = (i: number) =>
    [xyz(g.positions, i * 9), xyz(g.positions, i * 9 + 3), xyz(g.positions, i * 9 + 6)] as const
  const [a, b, c] = verts(t)
  const [wa, wb, wc] = anchor.weights
  const center = add(scale(a, wa), add(scale(b, wb), scale(c, wc)))

  let normal = xyz(g.normals, t * 9)
  const curved = anchor.surface === 'around' || anchor.surface === 'side'
  if (curved && (part.kind === 'sphere' || part.kind === 'cylinder')) {
    const extent = sub(part.to, part.from)
    const [x, y, z] = sub(center, scale(add(part.from, part.to), 0.5))
    normal = normalize([
      x / extent[0] ** 2,
      anchor.surface === 'side' ? 0 : y / extent[1] ** 2,
      z / extent[2] ** 2,
    ])
  }
  if (length(normal) < 0.9) return null
  const right = normalize(
    cross(Math.abs(normal[1]) > 0.98 ? [0, 0, normal[1] > 0 ? -1 : 1] : [0, 1, 0], normal),
  )
  const down = cross(right, normal)
  const angle = (anchor.carinha.angle * Math.PI) / 180
  const u = add(scale(right, Math.cos(angle)), scale(down, Math.sin(angle)))
  const v = cross(u, normal)
  const project = (point: Vec3, axis: Vec3) => dot(sub(point, center), axis)
  const points = faces.flatMap((i) => [...verts(i)])
  const range = (axis: Vec3) => {
    const values = points.map((p) => project(p, axis))
    return [
      values.reduce((a, b) => Math.min(a, b), Infinity),
      values.reduce((a, b) => Math.max(a, b), -Infinity),
    ] as const
  }
  const [x0, x1] = range(right),
    [y0, y1] = range(down)
  const span = Math.min(x1 - x0, y1 - y0)
  if (!(span > 0)) return null
  const size = span * anchor.carinha.size
  const fit = curved
    ? 0.67
    : Math.max(
        0.08,
        Math.min(
          1,
          (1.9 * Math.min(-x0, x1, -y0, y1)) /
            span /
            (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle))),
        ),
      )
  const patch: FacePatch = { positions: [], normals: [], uvs: [], samples: [], fit }
  const lift = Math.min(0.005, span * 0.0015)
  for (const i of faces) {
    const n = xyz(g.normals, i * 9)
    if (dot(n, normal) < 0.16) continue
    let poly: Corner[] = verts(i).map((point, index) => ({
      weights: [+(index === 0), +(index === 1), +(index === 2)],
      point,
      uv: [0.5 + project(point, u) / size, 0.5 + project(point, v) / size],
    }))
    for (const axis of [0, 1] as const)
      for (const edge of [0, 1] as const) poly = clip(poly, axis, edge)
    for (let j = 2; j < poly.length; j++)
      for (const vertex of [poly[0], poly[j - 1], poly[j]]) {
        if (!vertex) continue
        patch.positions.push(...add(vertex.point, scale(normal, lift)))
        patch.normals.push(...n)
        patch.samples.push({ first: i * 3, weights: vertex.weights })
        patch.uvs.push(...vertex.uv)
      }
  }
  return patch.positions.length ? patch : null
}

/** Interpolate influences onto the new corners created by the decal clip. */
export function faceSkin(patch: FacePatch, joints: ArrayLike<number>, weights: ArrayLike<number>) {
  const indices = new Uint16Array(patch.samples.length * 4),
    values = new Float32Array(indices.length)
  for (const [i, sample] of patch.samples.entries()) {
    const influences = new Map<number, number>()
    for (let j = 0; j < 12; j++) {
      const k = sample.first * 4 + j
      const w = weights[k]! * sample.weights[Math.floor(j / 4)]!
      if (w > 0) influences.set(joints[k]!, (influences.get(joints[k]!) ?? 0) + w)
    }
    const ordered = Array.from(influences)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
    const sum = ordered.reduce((n, entry) => n + entry[1], 0)
    for (const [slot, [joint, weight]] of ordered.entries()) {
      indices[i * 4 + slot] = joint
      values[i * 4 + slot] = weight / sum
    }
  }
  return { indices, weights: values }
}
