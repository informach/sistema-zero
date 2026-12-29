/** Private frame-owner adoption. No learner object, room ticket or network access lives here. */

import { TURTLE_GRAPHICS_LIMITS } from './graphicsProtocol'
import type { Sprite } from './hostPresentation'
import type { TurtleBitmapLease } from './imageOwnership'
import {
  prepareTurtleNativeGlyph,
  TURTLE_NATIVE_MODEL_LIMITS,
  type TurtleNativeAppearance,
  TurtleNativeAppearanceError,
  type TurtleNativeGlyph,
} from './nativeAppearance'

export interface TurtleNativeSourceItem {
  readonly kind: 'polygon' | 'line' | 'image' | 'text'
}
export interface TurtleNativeAdoptionSource {
  /** A new child screen cannot reuse an old screen's local IDs. */
  epoch(): number
  /** Adoption requires the last complete child frame, never half a tracer(0) update. */
  settled(): boolean
  actorItems(actorId: number): readonly number[] | undefined
  item(itemId: number): TurtleNativeSourceItem | undefined
  retainImage(imageId: number): TurtleBitmapLease
  hasSprite(layer: number, spriteId: number): boolean
  changed(): void
}
export interface TurtleNativeBinding {
  replace(raw: string): void
  release(): void
  /** Execution ended: retain the confirmed glyph, never its mutable source ownership. */
  preserve(): void
  /** Authority/actor generation ended: do not return this actor to local painting. */
  retire(): void
}
interface Entry {
  readonly actorId: number
  readonly epoch: number
  readonly layer: number
  readonly spriteId: number
  sources: readonly TurtleNativeSourceItem[]
  glyph: TurtleNativeGlyph
  points: number
  released: boolean
  preserved: boolean
}
function fail(): never {
  throw new TurtleNativeAppearanceError()
}
function pointCount(model: TurtleNativeAppearance) {
  return model.parts.reduce(
    (total, part) => total + (part.kind === 'polygon' ? part.points.length : 0),
    0,
  )
}
/**
 * The caller must first verify the real SDK entity/generation and execution identity.
 * This owner additionally verifies source actor/items and the current presentation layer.
 * The returned receipt is local only; it is not permission to admit a player or publish a game.
 */
export function createTurtleNativeAdoption(source: TurtleNativeAdoptionSource) {
  const actors = new Map<number, Entry>()
  const sprites = new Map<number, Entry>()
  const hidden = new Set<TurtleNativeSourceItem>()
  const retiredActors = new Set<number>()
  let retiredSources = new WeakSet<TurtleNativeSourceItem>()
  let points = 0
  let disposed = false

  function current(entry: Entry) {
    if (
      disposed ||
      entry.released ||
      entry.preserved ||
      source.epoch() !== entry.epoch ||
      !source.hasSprite(entry.layer, entry.spriteId)
    )
      fail()
  }
  function readSources(model: TurtleNativeAppearance) {
    const actual = source.actorItems(model.actorId)
    if (
      !actual ||
      actual.length !== model.items.length ||
      actual.some((id, index) => id !== model.items[index])
    )
      fail()
    return model.parts.map((part) => {
      const item = source.item(part.itemId)
      if (!item || item.kind !== part.kind) fail()
      return item
    })
  }
  function suppress(entry: Entry, items: readonly TurtleNativeSourceItem[]) {
    for (const item of entry.sources) hidden.delete(item)
    entry.sources = items
    for (const item of items) hidden.add(item)
  }
  function retire(entry: Entry, notify = true, terminal = false) {
    if (entry.released) return
    entry.released = true
    actors.delete(entry.actorId)
    sprites.delete(entry.spriteId)
    points -= entry.points
    if (terminal) {
      retiredActors.add(entry.actorId)
      for (const item of entry.sources) retiredSources.add(item)
    }
    suppress(entry, [])
    try {
      entry.glyph.release()
    } finally {
      if (notify && !disposed) source.changed()
    }
  }
  function releaseAll(notify: boolean) {
    const changed = actors.size > 0 || retiredActors.size > 0
    const errors: unknown[] = []
    for (const entry of [...actors.values()]) {
      try {
        retire(entry, false)
      } catch (error) {
        errors.push(error)
      }
    }
    hidden.clear()
    retiredActors.clear()
    retiredSources = new WeakSet()
    if (notify && changed && !disposed) source.changed()
    if (errors.length)
      throw new AggregateError(errors, 'Não foi possível liberar todas as formas da partida.')
  }
  function prepare(raw: string, previous?: Entry) {
    if (disposed || !source.settled()) fail()
    const glyph = prepareTurtleNativeGlyph(raw, source.retainImage)
    try {
      if (previous && glyph.appearance.actorId !== previous.actorId) fail()
      const items = readSources(glyph.appearance)
      const count = pointCount(glyph.appearance)
      if (points - (previous?.points ?? 0) + count > TURTLE_GRAPHICS_LIMITS.points) fail()
      // One real canvas item cannot simultaneously belong to two native players.
      for (const item of items) if (hidden.has(item) && !previous?.sources.includes(item)) fail()
      return { glyph, items, count }
    } catch (error) {
      try {
        glyph.release()
      } catch (releaseError) {
        throw new AggregateError(
          [error, releaseError],
          'Não foi possível preparar a forma da partida.',
        )
      }
      throw error
    }
  }
  return Object.freeze({
    adopt(epoch: number, layer: number, spriteId: number, raw: string): TurtleNativeBinding {
      if (
        disposed ||
        epoch !== source.epoch() ||
        !source.hasSprite(layer, spriteId) ||
        sprites.has(spriteId) ||
        actors.size >= TURTLE_NATIVE_MODEL_LIMITS.models
      )
        fail()
      const candidate = prepare(raw)
      if (actors.has(candidate.glyph.appearance.actorId)) {
        candidate.glyph.release()
        fail()
      }
      const entry: Entry = {
        actorId: candidate.glyph.appearance.actorId,
        epoch,
        layer,
        spriteId,
        sources: [],
        glyph: candidate.glyph,
        points: candidate.count,
        released: false,
        preserved: false,
      }
      actors.set(entry.actorId, entry)
      sprites.set(spriteId, entry)
      points += entry.points
      const wasRetired = retiredActors.delete(entry.actorId)
      const retiredItems = candidate.items.filter((item) => retiredSources.has(item))
      for (const item of candidate.items) retiredSources.delete(item)
      suppress(entry, candidate.items)
      try {
        source.changed()
      } catch (error) {
        try {
          retire(entry, false)
        } finally {
          if (wasRetired) retiredActors.add(entry.actorId)
          for (const item of retiredItems) retiredSources.add(item)
          source.changed()
        }
        throw error
      }
      return Object.freeze({
        replace(next: string) {
          current(entry)
          const candidate = prepare(next, entry)
          const old = entry.glyph
          const oldPoints = entry.points
          const oldSources = entry.sources
          points += candidate.count - oldPoints
          entry.points = candidate.count
          entry.glyph = candidate.glyph
          suppress(entry, candidate.items)
          try {
            source.changed()
          } catch (error) {
            points += oldPoints - entry.points
            entry.points = oldPoints
            entry.glyph = old
            suppress(entry, oldSources)
            try {
              candidate.glyph.release()
            } finally {
              source.changed()
            }
            throw error
          }
          old.release()
        },
        release() {
          retire(entry)
        },
        preserve() {
          if (disposed || entry.released || entry.preserved) return
          entry.preserved = true
          // Keep the bounded glyph lease; no mutable child item belongs to the finished run.
          for (const item of entry.sources) retiredSources.add(item)
          retiredActors.add(entry.actorId)
          suppress(entry, [])
        },
        retire() {
          retire(entry, true, true)
        },
      })
    },
    suppressed(item: TurtleNativeSourceItem) {
      return hidden.has(item) || retiredSources.has(item)
    },
    /** Suppress newly allocated costume items before the child's first paint of that costume. */
    refreshActor(actorId: number) {
      const entry = actors.get(actorId)
      if (!disposed && !entry && retiredActors.has(actorId)) {
        const ids = source.actorItems(actorId)
        if (!ids || ids.length > TURTLE_NATIVE_MODEL_LIMITS.parts) fail()
        let changed = false
        for (const id of ids) {
          const item = source.item(id) ?? fail()
          if (!retiredSources.has(item)) {
            retiredSources.add(item)
            changed = true
          }
        }
        return changed
      }
      if (!entry || disposed || entry.epoch !== source.epoch() || entry.preserved) return false
      const ids = source.actorItems(actorId)
      if (!ids || ids.length > TURTLE_NATIVE_MODEL_LIMITS.parts) fail()
      const items = ids.map((id) => source.item(id) ?? fail())
      for (const item of items) if (hidden.has(item) && !entry.sources.includes(item)) fail()
      if (
        items.length === entry.sources.length &&
        items.every((item, index) => item === entry.sources[index])
      )
        return false
      suppress(entry, items)
      return true
    },
    /** Image resources may survive child bye(), but no old canvas reference may be reused. */
    detachSources() {
      for (const entry of actors.values()) suppress(entry, [])
    },
    presentationChanged(removed: ReadonlySet<number>) {
      for (const entry of [...actors.values()])
        if (removed.has(entry.spriteId) || !source.hasSprite(entry.layer, entry.spriteId))
          retire(entry, true, true)
    },
    draw(ctx: CanvasRenderingContext2D, layer: number, sprite: Sprite) {
      const entry = sprites.get(sprite.id)
      if (!entry || entry.released || entry.layer !== layer) return false
      entry.glyph.draw(ctx, sprite.heading)
      return true
    },
    reset() {
      // A protected owner can retain an ended execution's confirmed glyph. A new source
      // never acquires that receipt. An empty solo reset has no presentation work.
      const changed = actors.size > 0 || retiredActors.size > 0
      const errors: unknown[] = []
      for (const entry of [...actors.values()]) {
        if (entry.preserved) continue
        try {
          retire(entry, false)
        } catch (error) {
          errors.push(error)
        }
      }
      hidden.clear()
      retiredActors.clear()
      retiredSources = new WeakSet()
      try {
        if (changed) source.changed()
      } catch (error) {
        errors.push(error)
      }
      if (errors.length)
        throw new AggregateError(errors, 'Não foi possível liberar as formas da tela anterior.')
    },
    dispose() {
      if (disposed) return
      disposed = true
      releaseAll(false)
    },
  })
}
