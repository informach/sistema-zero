import {
  buildMultiplayerRuleNode,
  MULTIPLAYER_OPERATIONS,
  type MultiplayerOperationName,
  MultiplayerRuleBuilderError,
} from '@sistemazero/core/multiplayer'
import { CompilerProblem, type StaticCall } from './source-map'

/** All builders lower into the existing typed kernel IR; no engine-specific authority. */
export function lowerBuilder(method: string, argument: unknown, call: StaticCall): unknown {
  try {
    return buildMultiplayerRuleNode(method, argument)
  } catch (error) {
    if (error instanceof MultiplayerRuleBuilderError)
      throw new CompilerProblem(error.message, call.location)
    throw error
  }
}
export function operationName(method: string): MultiplayerOperationName | null {
  const normalized = method.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
  return Object.hasOwn(MULTIPLAYER_OPERATIONS, normalized)
    ? (normalized as MultiplayerOperationName)
    : null
}
