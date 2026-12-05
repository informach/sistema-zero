import { expect, test } from 'bun:test'
import { TURTLE_GRAPHICS_LIMITS } from './graphicsProtocol'
import { createTurtleBitmapOwnership } from './imageOwnership'
import { createTurtleNativeAdoption, type TurtleNativeSourceItem } from './nativeAdoption'
import { TURTLE_NATIVE_MODEL_LIMITS } from './nativeAppearance'

function source(images = false) {
  const items = new Map<number, TurtleNativeSourceItem>()
  const actors = new Map<number, number[]>()
  const sprites = new Set<number>()
  const bitmaps = createTurtleBitmapOwnership({
    images: 1,
    imagePixels: 16,
    totalImagePixels: 16,
    leases: TURTLE_NATIVE_MODEL_LIMITS.models + 1,
  })
  if (images) bitmaps.adopt(1, { width: 1, height: 1, close() {} })
  let failPaint = false
  let paints = 0
  const owner = createTurtleNativeAdoption({
    epoch: () => 1,
    settled: () => true,
    actorItems: (id) => actors.get(id),
    item: (id) => items.get(id),
    retainImage: (id) => bitmaps.lease(id),
    hasSprite: (layer, id) => layer === 1 && sprites.has(id),
    changed() {
      paints++
      if (failPaint) {
        failPaint = false
        throw new Error('native paint failed')
      }
    },
  })
  const model = (id: number, points = 3) => {
    items.set(id, { kind: images ? 'image' : 'polygon' })
    actors.set(id, [id])
    sprites.add(id)
    return JSON.stringify({
      actorId: id,
      items: [id],
      visible: true,
      parts: [
        images
          ? { kind: 'image', itemId: id, imageId: 1 }
          : {
              kind: 'polygon',
              itemId: id,
              fill: '#ff0000',
              outline: '',
              width: 1,
              points: Array.from({ length: points }, () => [0, 0]),
            },
      ],
    })
  }
  return {
    owner,
    items,
    bitmaps,
    model,
    paints: () => paints,
    failNextPaint() {
      failPaint = true
    },
  }
}

test('a renderer failure rolls back adoption and replacement without losing the last working source', () => {
  const fixture = source()
  try {
    const raw = fixture.model(1)
    fixture.failNextPaint()
    expect(() => fixture.owner.adopt(1, 1, 1, raw)).toThrow('native paint failed')
    expect(fixture.owner.suppressed(fixture.items.get(1)!)).toBe(false)
    const binding = fixture.owner.adopt(1, 1, 1, raw)
    fixture.failNextPaint()
    expect(() => binding.replace(raw)).toThrow('native paint failed')
    expect(fixture.owner.suppressed(fixture.items.get(1)!)).toBe(true)
    binding.replace(raw)
    binding.release()
    expect(fixture.owner.suppressed(fixture.items.get(1)!)).toBe(false)
  } finally {
    fixture.owner.dispose()
    fixture.bitmaps.dispose()
  }
})

test('128 live image models leave one bounded replacement lease and a 129th model is refused', () => {
  const fixture = source(true)
  try {
    const bindings = []
    for (let id = 1; id <= TURTLE_NATIVE_MODEL_LIMITS.models; id++)
      bindings.push(fixture.owner.adopt(1, 1, id, fixture.model(id)))
    expect(fixture.bitmaps.inspect().leases).toBe(128)
    bindings[0]!.replace(fixture.model(1))
    expect(fixture.bitmaps.inspect().leases).toBe(128)
    const extra = fixture.model(129)
    expect(() => fixture.owner.adopt(1, 1, 129, extra)).toThrow()
    expect(fixture.bitmaps.inspect().leases).toBe(128)
    fixture.owner.dispose()
    expect(fixture.bitmaps.inspect().leases).toBe(0)
  } finally {
    fixture.owner.dispose()
    fixture.bitmaps.dispose()
  }
})

test('private geometry has the same global point budget, including across different actors', () => {
  const fixture = source()
  try {
    const count = Math.floor(TURTLE_GRAPHICS_LIMITS.points / TURTLE_NATIVE_MODEL_LIMITS.points)
    const bindings = []
    for (let id = 1; id <= count; id++)
      bindings.push(
        fixture.owner.adopt(1, 1, id, fixture.model(id, TURTLE_NATIVE_MODEL_LIMITS.points)),
      )
    const extra = fixture.model(count + 1, TURTLE_NATIVE_MODEL_LIMITS.points)
    expect(() => fixture.owner.adopt(1, 1, count + 1, extra)).toThrow()
    expect(fixture.owner.suppressed(fixture.items.get(count + 1)!)).toBe(false)
    bindings[0]!.release()
    const accepted = fixture.owner.adopt(1, 1, count + 1, extra)
    expect(fixture.owner.suppressed(fixture.items.get(count + 1)!)).toBe(true)
    accepted.release()
  } finally {
    fixture.owner.dispose()
    fixture.bitmaps.dispose()
  }
})

test('a failed new adoption cannot resurrect a source retired by the previous entity', () => {
  const fixture = source()
  try {
    const raw = fixture.model(1)
    fixture.owner.adopt(1, 1, 1, raw)
    fixture.owner.presentationChanged(new Set([1]))
    expect(fixture.owner.suppressed(fixture.items.get(1)!)).toBe(true)
    fixture.failNextPaint()
    expect(() => fixture.owner.adopt(1, 1, 1, raw)).toThrow('native paint failed')
    expect(fixture.owner.suppressed(fixture.items.get(1)!)).toBe(true)
    const fresh = fixture.owner.adopt(1, 1, 1, raw)
    fresh.release()
    expect(fixture.owner.suppressed(fixture.items.get(1)!)).toBe(false)
  } finally {
    fixture.owner.dispose()
    fixture.bitmaps.dispose()
  }
})

test('preserving an ended source keeps only its bounded glyph until the confirmed replica retires', () => {
  const f = source(true)
  try {
    const raw = f.model(1),
      binding = f.owner.adopt(1, 1, 1, raw)
    binding.preserve()
    expect(() => binding.replace(raw)).toThrow()
    expect(f.owner.suppressed(f.items.get(1)!)).toBe(true)
    f.owner.reset()
    expect(f.bitmaps.inspect().leases).toBe(1)
    expect(() => f.owner.adopt(1, 1, 1, raw)).toThrow()
    f.owner.presentationChanged(new Set([1]))
    expect(f.bitmaps.inspect().leases).toBe(0)
    binding.retire()
    expect(f.bitmaps.inspect().leases).toBe(0)
  } finally {
    f.owner.dispose()
    f.bitmaps.dispose()
  }
})

test('an empty source reset schedules no host repaint in an individual Turtle game', () => {
  const f = source()
  try {
    f.owner.reset()
    expect(f.paints()).toBe(0)
  } finally {
    f.owner.dispose()
    f.bitmaps.dispose()
  }
})
