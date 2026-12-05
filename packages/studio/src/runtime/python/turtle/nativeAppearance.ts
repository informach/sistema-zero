/** Actor-local source geometry, not room authority or a renderer adoption receipt. */
import { TURTLE_GRAPHICS_LIMITS } from './graphicsProtocol'
import type { TurtleBitmapLease } from './imageOwnership'
import { drawTurtlePolygon } from './polygon'
import { TURTLE_PRESENTATION_LIMITS } from './presentationProtocol'

export const TURTLE_NATIVE_MODEL_LIMITS = Object.freeze({
  models: TURTLE_PRESENTATION_LIMITS.sprites,
  // Actor annotations already permit at most 128 source items per real Turtle.
  parts: TURTLE_GRAPHICS_LIMITS.turtles,
  points: TURTLE_PRESENTATION_LIMITS.strokePoints,
  chars: TURTLE_PRESENTATION_LIMITS.batchChars,
  coordinate: TURTLE_PRESENTATION_LIMITS.coordinate,
})
export type TurtleNativePart =
  | {
      readonly kind: 'polygon'
      readonly itemId: number
      readonly points: readonly (readonly [number, number])[]
      readonly fill: string
      readonly outline: string
      readonly width: number
    }
  | { readonly kind: 'image'; readonly itemId: number; readonly imageId: number }
export interface TurtleNativeAppearance {
  readonly actorId: number
  readonly items: readonly number[]
  readonly visible: boolean
  readonly parts: readonly TurtleNativePart[]
}
export class TurtleNativeAppearanceError extends Error {
  constructor() {
    super('A forma desta tartaruga não está disponível para a partida.')
    this.name = 'TurtleNativeAppearanceError'
  }
}
function fail(): never {
  throw new TurtleNativeAppearanceError()
}
function record(value: unknown, fields: readonly string[]): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) fail()
  const keys = Object.keys(value)
  if (keys.length !== fields.length || keys.some((key) => !fields.includes(key))) fail()
  return value as Record<string, unknown>
}
function id(value: unknown, zero = false): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < (zero ? 0 : 1)) fail()
  return value
}
function coordinate(value: unknown, bound: number = TURTLE_NATIVE_MODEL_LIMITS.coordinate): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > bound) fail()
  return value
}
function color(value: unknown): string {
  if (typeof value !== 'string' || (value !== '' && !/^#[a-f\d]{6}$/i.test(value))) fail()
  return value
}
/** Read JSON only: author getters, serializers, prototypes and objects never cross this boundary. */
export function readTurtleNativeAppearance(raw: unknown): TurtleNativeAppearance {
  if (typeof raw !== 'string' || raw.length > TURTLE_NATIVE_MODEL_LIMITS.chars) fail()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    fail()
  }
  const model = record(parsed, ['actorId', 'items', 'visible', 'parts'])
  const actorId = id(model.actorId)
  if (
    !Array.isArray(model.items) ||
    !model.items.length ||
    model.items.length > TURTLE_NATIVE_MODEL_LIMITS.parts ||
    !Array.isArray(model.parts) ||
    model.parts.length !== model.items.length ||
    typeof model.visible !== 'boolean'
  )
    fail()
  const items: number[] = []
  const parts: TurtleNativePart[] = []
  let points = 0
  for (let index = 0; index < model.items.length; index++) {
    const itemId = id(model.items[index])
    if (items.includes(itemId)) fail()
    items.push(itemId)
    const candidate = model.parts[index]
    const kind = record(
      candidate,
      candidate?.kind === 'image'
        ? ['kind', 'itemId', 'imageId']
        : ['kind', 'itemId', 'points', 'fill', 'outline', 'width'],
    )
    if (id(kind.itemId) !== itemId) fail()
    if (kind.kind === 'image') {
      if (model.parts.length !== 1) fail()
      parts.push(Object.freeze({ kind: 'image', itemId, imageId: id(kind.imageId, true) }))
    } else if (kind.kind === 'polygon') {
      if (!Array.isArray(kind.points)) fail()
      points += kind.points.length
      if (points > TURTLE_NATIVE_MODEL_LIMITS.points) fail()
      const geometry: (readonly [number, number])[] = []
      for (const point of kind.points) {
        if (!Array.isArray(point) || point.length !== 2) fail()
        geometry.push(Object.freeze([coordinate(point[0]), coordinate(point[1])] as const))
      }
      const width = coordinate(kind.width, 4096)
      if (width < 0) fail()
      parts.push(
        Object.freeze({
          kind: 'polygon',
          itemId,
          points: Object.freeze(geometry),
          fill: color(kind.fill),
          outline: color(kind.outline),
          width,
        }),
      )
    } else fail()
  }
  return Object.freeze({
    actorId,
    items: Object.freeze(items),
    visible: model.visible,
    parts: Object.freeze(parts),
  })
}

/** A pinned real image/model candidate. Admission and suppression belong to the frame owner. */
export interface TurtleNativeGlyph {
  readonly appearance: TurtleNativeAppearance
  /** Scene-local origin/east model. Turtle bitmap costumes stay upright, as in the real engine. */
  draw(ctx: CanvasRenderingContext2D, heading: number): void
  release(): void
}
export function prepareTurtleNativeGlyph(
  raw: unknown,
  retainImage: (id: number) => TurtleBitmapLease,
): TurtleNativeGlyph {
  const appearance = readTurtleNativeAppearance(raw)
  // The source shape has either polygon components or exactly one image component.
  const imagePart = appearance.parts[0]?.kind === 'image' ? appearance.parts[0] : null
  const lease = imagePart?.imageId ? retainImage(imagePart.imageId) : null
  let released = false
  if (lease && !lease.read()) {
    lease.release()
    fail()
  }
  return Object.freeze({
    appearance,
    draw(ctx: CanvasRenderingContext2D, heading: number) {
      if (released || !appearance.visible) return
      coordinate(heading, 10_000_000)
      ctx.save()
      try {
        if (imagePart) {
          const bitmap = lease?.read()
          if (bitmap) ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2)
          return
        }
        ctx.rotate((-heading * Math.PI) / 180)
        for (const part of appearance.parts) {
          if (part.kind !== 'polygon' || !part.points.length) continue
          drawTurtlePolygon(ctx, part.points, part.fill, part.outline, part.width)
        }
      } finally {
        ctx.restore()
      }
    },
    release() {
      if (released) return
      released = true
      lease?.release()
    },
  })
}
