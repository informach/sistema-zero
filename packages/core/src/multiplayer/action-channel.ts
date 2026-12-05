import type { ActionDefinition, RuleEffect } from './rule-bindings.generated'

/** Count direct control effects; -1 means that the action needs the reliable command channel. */
function controls(effects: readonly RuleEffect[]): number {
  let count = 0
  for (const effect of effects) {
    let nested: number
    switch (effect.kind) {
      case 'control':
        count++
        continue
      case 'if': {
        const yes = controls(effect.onTrue)
        const no = controls(effect.onFalse)
        if (yes < 0 || no < 0) return -1
        nested = yes + no
        break
      }
      case 'for-players':
      case 'for-entities':
        nested = controls(effect.body)
        break
      default:
        return -1
    }
    if (nested < 0) return -1
    count += nested
  }
  return count
}

/**
 * Delivery classification over an action from validateRules, never permission to execute it.
 * The movement lane accepts only control effects and their structured branches/loops.
 * Movement may still cause an automatic objective: its causal prefix must be journalled before
 * confirming any irreversible outcome (MP-18/23). This is not a durability exemption.
 */
export function multiplayerActionChannel(action: ActionDefinition): 'movement' | 'command' | null {
  if (action.trigger !== 'input') return null
  return controls(action.effects) > 0 ? 'movement' : 'command'
}
