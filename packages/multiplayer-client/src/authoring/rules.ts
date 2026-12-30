import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  buildMultiplayerRuleNode,
  copyRuleWireJson,
  MULTIPLAYER_LIMITS_V1 as limits,
  validateRules,
} from '@sistemazero/core/multiplayer'
import type { MultiplayerRulesSdk } from './sdk-contract'

export class AuthoringRulesError extends Error {
  constructor() {
    super('Os blocos da regra precisam corresponder à versão preparada desta partida.')
    this.name = 'AuthoringRulesError'
  }
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

function data(raw: unknown): Record<string, unknown> {
  const copy = copyRuleWireJson(raw, limits.maxRulesBytes)
  if (!copy.ok || !record(copy.value)) throw new AuthoringRulesError()
  return copy.value
}

/** The compiler accepts both spellings; an alias is the same function, never another API. */
export function withAuthoringAliases<T extends Record<string, unknown>>(methods: T) {
  const aliases: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(methods))
    aliases[name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)] = value
  return Object.freeze({ ...aliases, ...methods })
}

/** Runtime declarations check approved data. They cannot install rules or alter authority. */
export function createAuthoringRules(rawRules: unknown, live: () => void) {
  const checked = validateRules(rawRules)
  if (!checked.ok) throw new AuthoringRulesError()
  const rules = checked.value
  const same = (left: unknown, right: unknown) => canonicalJson(left) === canonicalJson(right)
  function declared(raw: unknown, approved: readonly { readonly id: string }[]) {
    live()
    const value = data(raw)
    const match = approved.find((item) => item.id === value.id)
    if (!match || !same(value, match)) throw new AuthoringRulesError()
  }
  function configure(raw: unknown) {
    live()
    const config = data(raw)
    if (Object.hasOwn(config, 'actions')) throw new AuthoringRulesError()
    // Os valores e as metas que o programa declara aqui precisam ser os aprovados. A configuração
    // é conferida com os valores e as metas APROVADOS: o programa declara os dele depois
    // (`defineShared`/`defineObjective`), e uma fase que muda pela meta ou por um valor da sala
    // (os híbridos da MP-51) não fecha sem eles.
    const declaredGlobals = config.globals ?? []
    const declaredObjectives = config.objectives ?? []
    if (!Array.isArray(declaredGlobals) || !Array.isArray(declaredObjectives))
      throw new AuthoringRulesError()
    for (const field of declaredGlobals) declared(field, rules.globals)
    for (const objective of declaredObjectives) declared(objective, rules.objectives)
    const candidate = validateRules({
      ...config,
      globals: rules.globals,
      objectives: rules.objectives,
      actions: [],
    })
    if (!candidate.ok) throw new AuthoringRulesError()
    const {
      actions: _actions,
      globals: _globals,
      objectives: _objectives,
      ...rest
    } = candidate.value
    const {
      actions: _approvedActions,
      globals: _approvedGlobals,
      objectives: _approvedObjectives,
      ...approved
    } = rules
    if (!same(rest, approved)) throw new AuthoringRulesError()
  }
  function action(raw: unknown) {
    live()
    const value = data(raw)
    if (!Object.hasOwn(value, 'when') || Object.hasOwn(value, 'condition'))
      throw new AuthoringRulesError()
    const { when, ...rest } = value
    declared({ ...rest, condition: when }, rules.actions)
  }
  function node(operation: string, argument: unknown = {}) {
    live()
    return buildMultiplayerRuleNode(operation, data(argument))
  }
  return withAuthoringAliases({
    configure,
    action,
    defineActionRule: action,
    defineShared: (value: unknown) => declared(value, rules.globals),
    defineObjective: (value: unknown) => declared(value, rules.objectives),
    myPlayer: (value: unknown = {}) => node('my_player', value),
    playerCount: (value: unknown = {}) => node('player_count', value),
    currentPlayer: (value: unknown = {}) => node('current_player', value),
    isMyTurn: (value: unknown = {}) => node('is_my_turn', value),
    isConnected: (value: unknown) => node('is_connected', value),
    sharedValue: (value: unknown) => node('shared_value', value),
    teamScore: (value: unknown) => node('team_score', value),
    forEachPlayer: (value: unknown) => node('for_each_player', value),
    bindPlayer: (value: unknown) => node('bind_player', value),
    spawnShared: (value: unknown) => node('spawn_shared', value),
    setShared: (value: unknown) => node('set_shared', value),
    setTeam: (value: unknown) => node('set_team', value),
    setTeamScore: (value: unknown) => node('set_team_score', value),
    confirmPoint: (value: unknown) => node('confirm_point', value),
    usePlayerControls: (value: unknown) => node('use_player_controls', value),
    startRound: (value: unknown = {}) => node('start_round', value),
    endRound: (value: unknown = {}) => node('end_round', value),
    passTurn: (value: unknown) => node('pass_turn', value),
    declareWinner: (value: unknown) => node('declare_winner', value),
  } satisfies MultiplayerRulesSdk)
}

export type AuthoringRules = ReturnType<typeof createAuthoringRules>
