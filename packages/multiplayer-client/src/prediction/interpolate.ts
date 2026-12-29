import type { PredictionRender, RenderEntity } from '@sistemazero/core/multiplayer'
import { PredictionError } from './error'
export function interpolateEntity(
  a: RenderEntity | undefined,
  b: RenderEntity,
  alpha: number,
): RenderEntity {
  if (!a || a.generation !== b.generation || a.transformEpoch !== b.transformEpoch)
    return structuredClone(b)
  const position = b.position.map((v, i) => (a.position[i] ?? v) * (1 - alpha) + v * alpha) as [
    number,
    number,
    number,
  ]
  const dot = a.rotation.reduce((sum, v, i) => sum + v * (b.rotation[i] ?? 0), 0),
    sign = dot < 0 ? -1 : 1
  const q = b.rotation.map((v, i) => (a.rotation[i] ?? 0) * (1 - alpha) + sign * v * alpha)
  const length = Math.hypot(...q)
  const rotation = (length > 0 ? q.map((v) => v / length) : b.rotation.slice()) as [
    number,
    number,
    number,
    number,
  ]
  return { ...b, position, rotation }
}
/** Presentation math only. No interpolated value is sent back into simulation. */
export function interpolate(
  previous: PredictionRender,
  current: PredictionRender,
  alpha: number,
): PredictionRender {
  if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1) throw new PredictionError('RULES_INVALID')
  const old = new Map(previous.entities.map((e) => [e.entityId, e]))
  return {
    version: 1,
    tick: current.tick,
    entities: current.entities.map((e) => interpolateEntity(old.get(e.entityId), e, alpha)),
  }
}
