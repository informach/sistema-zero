/** Portable data constructors shared by static lowering and the authoring runtime. */
export class MultiplayerRuleBuilderError extends Error {
  constructor(message = 'Use parâmetros estruturados nos blocos Multiplayer.') {
    super(message)
    this.name = 'MultiplayerRuleBuilderError'
  }
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

/** Builds data only. Full rule validation, references and authority belong to the compiler/kernel. */
export function buildMultiplayerRuleNode(
  operation: string,
  argument: unknown,
): Readonly<Record<string, unknown>> {
  const object = () => {
    const value = argument
    if (!record(value) || Object.hasOwn(value, 'kind')) throw new MultiplayerRuleBuilderError()
    return value
  }
  const tagged = (kind: string) => ({ kind, ...object() })
  const empty = (value: Readonly<Record<string, unknown>>) => {
    if (!record(argument) || Object.keys(argument).length) throw new MultiplayerRuleBuilderError()
    return value
  }
  switch (operation) {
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
      if (Object.hasOwn(fields, 'maxIterations') && fields.maxIterations !== 4)
        throw new MultiplayerRuleBuilderError()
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
      throw new MultiplayerRuleBuilderError(
        'Este bloco precisa ficar na apresentação ou na declaração do jogo.',
      )
  }
}
