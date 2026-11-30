import {
  MULTIPLAYER_OPERATIONS,
  type MultiplayerOperationName,
} from '@sistemazero/core/multiplayer'
import { CompilerProblem, record, type StaticCall } from './source-map'

/** All builders lower into the existing typed kernel IR; no engine-specific authority. */
export function lowerBuilder(method: string, argument: unknown, call: StaticCall): unknown {
  const fail = (): never => {
    throw new CompilerProblem('Use parâmetros estruturados nos blocos Multiplayer.', call.location)
  }
  const object = () => {
    if (!record(argument) || Object.hasOwn(argument, 'kind')) fail()
    return argument as Record<string, unknown>
  }
  const tagged = (kind: string) => ({ kind, ...object() })
  const empty = (value: unknown) => {
    if (!record(argument) || Object.keys(argument).length) fail()
    return value
  }
  switch (method) {
    case 'my_player':
      return empty({ kind: 'player', source: 'actor', iteratorId: null })
    case 'player_count':
      return empty({ kind: 'player-count' })
    case 'current_player':
      return empty({ kind: 'player', source: 'current-turn', iteratorId: null })
    case 'is_my_turn':
      return empty({ kind: 'my-turn' })
    case 'is_connected':
      return tagged('connected')
    case 'shared_value':
      return tagged('global')
    case 'team_score':
      return tagged('team-score')
    case 'for_each_player': {
      const fields = object()
      if (Object.hasOwn(fields, 'maxIterations') && fields.maxIterations !== 4) fail()
      return { kind: 'for-players', ...fields, maxIterations: 4 }
    }
    case 'bind_player':
      return tagged('bind-player')
    case 'spawn_shared':
      return tagged('spawn')
    case 'set_shared':
      return tagged('set-global')
    case 'set_team':
      return tagged('set-team')
    case 'set_team_score':
      return tagged('set-score')
    case 'confirm_point':
      return tagged('score')
    case 'use_player_controls':
      return tagged('control')
    case 'start_round':
      return empty({ kind: 'round', operation: 'start' })
    case 'end_round':
      return empty({ kind: 'round', operation: 'end' })
    case 'pass_turn':
      return tagged('turn')
    case 'declare_winner':
      return tagged('result')
    default:
      throw new CompilerProblem(
        'Este bloco precisa ficar na apresentação ou na declaração do jogo.',
        call.location,
      )
  }
}
export function operationName(method: string): MultiplayerOperationName | null {
  const normalized = method.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
  return Object.hasOwn(MULTIPLAYER_OPERATIONS, normalized)
    ? (normalized as MultiplayerOperationName)
    : null
}
