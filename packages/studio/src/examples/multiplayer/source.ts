/**
 * Escreve as regras de um projeto de referência como a criança as escreveria: `mp.rules.*` no
 * JavaScript e `sz.rules.*` no Python, com os construtores de regra do contrato (MP-29/30) onde
 * existe um (`setShared`, `declareWinner`, `passTurn`, `myPlayer`...). O compilador da MP-08 lê
 * este texto de volta para os mesmos dados (o teste de referência confere byte a byte).
 */
import type { Json, ReferenceRules } from './rules'

type Language = 'javascript' | 'python'

const WIDTH = 96

interface Builder {
  /** Nome da operação no contrato (`set_shared`). */
  readonly operation: string
  /** Os parâmetros (sem o `kind`), ou `null` nos construtores sem parâmetro. */
  readonly fields: Json | null
}

const record = (value: unknown): value is Json =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const TAGGED: Readonly<Record<string, string>> = {
  connected: 'is_connected',
  global: 'shared_value',
  'team-score': 'team_score',
  'bind-player': 'bind_player',
  spawn: 'spawn_shared',
  'set-global': 'set_shared',
  'set-team': 'set_team',
  'set-score': 'set_team_score',
  score: 'confirm_point',
  control: 'use_player_controls',
  turn: 'pass_turn',
  result: 'declare_winner',
}

const without = (value: Json, ...keys: string[]): Json =>
  Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)))

function builderOf(value: unknown): Builder | null {
  if (!record(value) || typeof value.kind !== 'string') return null
  const keys = Object.keys(value).sort().join(',')
  if (value.kind === 'player' && value.iteratorId === null && keys === 'iteratorId,kind,source') {
    if (value.source === 'actor') return { operation: 'my_player', fields: null }
    if (value.source === 'current-turn') return { operation: 'current_player', fields: null }
  }
  if (value.kind === 'my-turn' && keys === 'kind') return { operation: 'is_my_turn', fields: null }
  if (value.kind === 'player-count' && keys === 'kind')
    return { operation: 'player_count', fields: null }
  if (value.kind === 'round' && keys === 'kind,operation')
    return { operation: value.operation === 'start' ? 'start_round' : 'end_round', fields: null }
  if (value.kind === 'for-players' && value.maxIterations === 4)
    return { operation: 'for_each_player', fields: without(value, 'kind', 'maxIterations') }
  const tagged = TAGGED[value.kind]
  return tagged ? { operation: tagged, fields: without(value, 'kind') } : null
}

const camel = (name: string) =>
  name.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/

function quote(text: string, language: Language): string {
  if (language === 'python') return JSON.stringify(text)
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

function scalar(value: unknown, language: Language): string {
  if (value === null) return language === 'python' ? 'None' : 'null'
  if (value === true) return language === 'python' ? 'True' : 'true'
  if (value === false) return language === 'python' ? 'False' : 'false'
  if (typeof value === 'string') return quote(value, language)
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Número fora das regras.')
    return Object.is(value, -0) ? '0' : String(value)
  }
  throw new Error(`Valor fora das regras: ${typeof value}`)
}

/** Lista de pares `chave: valor` (objeto JS ou dict Python) ou `chave=valor` (argumentos Python). */
function entries(fields: Json, language: Language, keyword: boolean, depth: number): string[] {
  return Object.entries(fields).map(([key, item]) => {
    const rendered = emit(item, language, depth + 1)
    if (keyword) return `${key}=${rendered}`
    const name = language === 'javascript' && IDENTIFIER.test(key) ? key : quote(key, language)
    return `${name}: ${rendered}`
  })
}

function wrap(open: string, items: string[], close: string, depth: number): string {
  const inline = `${open}${items.join(', ')}${close}`
  if (!inline.includes('\n') && inline.length + depth * 4 <= WIDTH) return inline
  if (items.length === 0) return `${open}${close}`
  const pad = '    '.repeat(depth + 1)
  return `${open}\n${items.map((item) => `${pad}${item},`).join('\n')}\n${'    '.repeat(depth)}${close}`
}

function call(name: string, fields: Json | null, language: Language, depth: number): string {
  if (fields === null) return `${name}()`
  if (language === 'python')
    return wrap(`${name}(`, entries(fields, language, true, depth), ')', depth)
  const object = wrap('{', entries(fields, language, false, depth), '}', depth)
  return `${name}(${object})`
}

function emit(value: unknown, language: Language, depth: number): string {
  if (Array.isArray(value))
    return wrap(
      '[',
      value.map((item) => emit(item, language, depth + 1)),
      ']',
      depth,
    )
  if (!record(value)) return scalar(value, language)
  const builder = builderOf(value)
  if (builder) {
    const name =
      language === 'python'
        ? `sz.rules.${builder.operation}`
        : `mp.rules.${camel(builder.operation)}`
    return call(name, builder.fields, language, depth)
  }
  return wrap('{', entries(value, language, false, depth), '}', depth)
}

/** As declarações das regras, na ordem: configuração, valores compartilhados, objetivos e ações. */
export function rulesSource(rules: ReferenceRules, language: Language): string {
  const namespace = language === 'python' ? 'sz.rules' : 'mp.rules'
  const end = language === 'python' ? '' : ';'
  const declaration = (method: string, fields: Json) => {
    if (language === 'python') return `${namespace}.${method}${call('', fields, language, 0)}`
    return `${namespace}.${camel(method)}(${emit(fields, language, 0)})${end}`
  }
  const lines: string[] = [
    `${namespace}.configure(${emit(rules.configuration, language, 0)})${end}`,
    ...rules.globals.map((global) => declaration('define_shared', global)),
    ...rules.objectives.map((objective) => declaration('define_objective', objective)),
    ...rules.actions.map((action) => {
      const { condition, effects, ...rest } = action
      return declaration('action', { ...rest, when: condition, effects })
    }),
  ]
  return lines.join('\n')
}
