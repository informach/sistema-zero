import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import type {
  CollisionAsset,
  EntityTarget,
  RuleEffect,
  RuleExpression,
  RulesArtifact,
} from './rule-bindings.generated'

export interface RuleBudget {
  maxOpsPerTick: number
  maxEffectsPerCommand: number
  maxEntities: number
  maxColliders: number
  collisionGeometryBytes: number
}
function geometryBytes(asset: CollisionAsset): number {
  switch (asset.kind) {
    case 'convex':
      return (
        limits.convexGeometryBaseBytes + asset.vertices.length * limits.convexGeometryVertexBytes
      )
    case 'heightfield':
      return (
        limits.heightfieldGeometryBaseBytes +
        asset.heights.length * limits.heightfieldGeometrySampleBytes
      )
    case 'packed-heightfield':
      return (
        limits.heightfieldGeometryBaseBytes +
        asset.rows * asset.columns * limits.heightfieldGeometrySampleBytes
      )
    case 'packed-trimesh':
      return (
        limits.trimeshGeometryBaseBytes +
        asset.vertexCount * limits.trimeshGeometryVertexBytes +
        asset.triangleCount * limits.trimeshGeometryTriangleBytes
      )
    default:
      return limits.primitiveGeometryByteBudget
  }
}
type Cost = { ops: number; effects: number }
const add = (a: Cost, b: Cost): Cost => ({ ops: a.ops + b.ops, effects: a.effects + b.effects })
function targetCost(target: EntityTarget): number {
  return target.kind === 'player' ? expressionCost(target.player) : 0
}
function expressionCost(expression: RuleExpression): number {
  switch (expression.kind) {
    case 'binary':
      return 1 + expressionCost(expression.left) + expressionCost(expression.right)
    case 'unary':
    case 'reveal':
      return 1 + expressionCost(expression.value)
    case 'connected':
    case 'in-team':
      return 1 + expressionCost(expression.player)
    case 'entity-field':
    case 'position':
    case 'exists':
      return 1 + targetCost(expression.target)
    case 'distance':
    case 'touching':
      return 1 + targetCost(expression.a) + targetCost(expression.b)
    default:
      return 1
  }
}
function effectsCost(effects: readonly RuleEffect[], rules: RulesArtifact): Cost {
  let total: Cost = { ops: 0, effects: 0 }
  for (const effect of effects) {
    let cost: Cost
    switch (effect.kind) {
      case 'hitscan': {
        const body = effectsCost(effect.onHit, rules)
        cost = {
          ops: 1 + effect.direction.reduce((n, e) => n + expressionCost(e), 0) + body.ops,
          effects: 1 + body.effects,
        }
        break
      }
      case 'if': {
        const a = effectsCost(effect.onTrue, rules),
          b = effectsCost(effect.onFalse, rules)
        cost = {
          ops: expressionCost(effect.condition) + Math.max(a.ops, b.ops),
          effects: Math.max(a.effects, b.effects),
        }
        break
      }
      case 'for-players':
      case 'for-entities': {
        const body = effectsCost(effect.body, rules)
        cost = {
          ops: 1 + effect.maxIterations * body.ops,
          effects: effect.maxIterations * body.effects,
        }
        break
      }
      default: {
        let ops = 1
        switch (effect.kind) {
          case 'set-global':
          case 'score':
          case 'set-score':
          case 'objective':
            ops += expressionCost(effect.value)
            break
          case 'set-entity':
            ops += targetCost(effect.target) + expressionCost(effect.value)
            break
          case 'spawn':
            ops +=
              (effect.owner ? expressionCost(effect.owner) : 0) +
              effect.position.reduce((n, e) => n + expressionCost(e), 0) +
              effect.fields.reduce((n, f) => n + expressionCost(f.value), 0)
            break
          case 'despawn':
            ops += targetCost(effect.target)
            break
          case 'control':
            ops +=
              targetCost(effect.target) +
              expressionCost(effect.jump) +
              effect.axes.reduce((n, e) => n + expressionCost(e), 0)
            break
          case 'transform':
            ops +=
              targetCost(effect.target) + effect.position.reduce((n, e) => n + expressionCost(e), 0)
            break
          case 'turn':
          case 'set-team':
            ops += expressionCost(effect.player)
            break
          case 'result':
            ops += effect.winner ? expressionCost(effect.winner) : 0
            break
          case 'bind-player': {
            // Reset pode tocar todos os campos privados de um template. Nunca subestimar alvo indireto.
            const privateFields = Math.max(
              0,
              ...rules.entities.map((d) => d.fields.filter((f) => f.scope === 'owner').length),
            )
            ops +=
              targetCost(effect.target) +
              expressionCost(effect.player) +
              (effect.ownerPolicy === 'reset' ? privateFields : 0)
            break
          }
        }
        cost = { ops, effects: 1 }
      }
    }
    total = add(total, cost)
  }
  return total
}

/** Pior caso estático sobre a AST, incluindo ramos mortos e todos os eventos admissíveis do tick. */
export function estimateRuleCost(rules: RulesArtifact): RuleBudget {
  const assets = new Map(rules.assets.map((asset) => [asset.id, geometryBytes(asset)]))
  let maxOpsPerTick = rules.phases.reduce(
    (n, p) => n + (p.nextPhaseId === null ? 0 : expressionCost(p.transition)),
    0,
  )
  let maxEffectsPerCommand = 0
  for (const action of rules.actions) {
    const effects = effectsCost(action.effects, rules)
    const multiplier =
      action.trigger === 'input'
        ? limits.maxPendingCommandsPerRoom + limits.playersPerRoom
        : action.trigger === 'player-joined' || action.trigger === 'player-left'
          ? limits.playersPerRoom
          : 1
    maxOpsPerTick += multiplier * (expressionCost(action.condition) + effects.ops)
    if (action.trigger === 'input')
      maxEffectsPerCommand = Math.max(maxEffectsPerCommand, effects.effects)
  }
  return {
    maxOpsPerTick,
    maxEffectsPerCommand,
    maxEntities: rules.entities.reduce((n, d) => n + d.maxInstances, 0),
    maxColliders: rules.entities.reduce((n, d) => n + d.maxInstances * d.colliders.length, 0),
    collisionGeometryBytes: rules.entities.reduce(
      (n, d) =>
        n + d.maxInstances * d.colliders.reduce((sum, c) => sum + (assets.get(c.assetId) ?? 0), 0),
      0,
    ),
  }
}
