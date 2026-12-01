import {
  MULTIPLAYER_OPERATIONS,
  type MultiplayerOperationName,
} from '@sistemazero/core/multiplayer'
import type * as Blockly from 'blockly/core'
import { z } from 'zod'
import type { SerializedBlocklyBlock } from '../../codecs/types'
import type { JSExpr, JSStatement } from '../../ir/schema'
import {
  isAuthorName,
  isJsIdentifier,
  isMultiplayerExpression,
  isMultiplayerStatement,
  MULTIPLAYER_CALL_ARITY,
  MULTIPLAYER_EVENT_ID_OPS,
  MULTIPLAYER_EXPR_ARITY,
  MULTIPLAYER_EXPR_ID_OPS,
  MULTIPLAYER_EXTENSION_ID,
  MULTIPLAYER_REQUEST_OPS,
  type MultiplayerCallNode,
  type MultiplayerCallOp,
  type MultiplayerDeclarationNode,
  type MultiplayerDeclarationOp,
  type MultiplayerEventOp,
  type MultiplayerExprNode,
  type MultiplayerExprOp,
  type MultiplayerOnNode,
} from './classicIR'
import {
  camelOperation,
  catalogOperation,
  entry,
  lit,
  literalExpression,
  localMethodName,
  MP_GLOBAL,
  parseRuleLit,
  printRuleLit,
  type RuleEntry,
  type RuleLit,
  ruleLitIdentifiers,
  ruleLitSchema,
  rulesMethodName,
} from './ruleLit'

/**
 * Codec do complemento Multiplayer: bloco → IR, IR → código, código → IR e IR → bloco.
 * As fachadas do Estúdio (`buildIR`, `generators`, `parsers`, `workspaceState`) só delegam,
 * com ganchos curtos (teto de linhas em `generators/__tests__/architecture.test.ts`).
 *
 * Duas superfícies, as mesmas que o compilador da MP-08 aceita:
 * - REGRA (`mp.rules.*`, nível principal): declarações com objetos estáticos. Dentro de
 *   "Regra da ação", os blocos viram builders e objetos da IR do kernel ({@link RuleLit}).
 * - LOCAL (`mp.*`): eventos, pedidos, apresentação e a ponte, sempre dentro da partida.
 *
 * Nada aqui decide se a regra é válida: o compilador do servidor confere tipos, limites e
 * privacidade. O codec garante só que a ida e volta não perde nem inventa conteúdo, e que
 * código que ele não entende volta palavra por palavra.
 */

// ================================================================ tabelas

const EXPRESSION_OPS: ReadonlySet<string> = new Set(
  Object.entries(MULTIPLAYER_OPERATIONS)
    .filter(([, kind]) => kind === 'expression')
    .map(([op]) => op),
)
const EFFECT_OPS: ReadonlySet<string> = new Set(
  Object.entries(MULTIPLAYER_OPERATIONS)
    .filter(([, kind]) => kind === 'effect')
    .map(([op]) => op),
)

const blockTypeOf = (op: string) => `multiplayer_${op}`
const opOfBlockType = (type: string): MultiplayerOperationName | null =>
  type.startsWith('multiplayer_') ? catalogOperation(type.slice('multiplayer_'.length)) : null

const DECLARATION_BLOCK: Readonly<Record<Exclude<MultiplayerDeclarationOp, 'code'>, string>> = {
  configure: 'multiplayer_configure',
  action: 'multiplayer_define_action_rule',
  define_shared: 'multiplayer_define_shared',
  define_objective: 'multiplayer_define_objective',
}
const DECLARATION_METHOD: Readonly<Record<Exclude<MultiplayerDeclarationOp, 'code'>, string>> = {
  configure: 'configure',
  action: 'action',
  define_shared: 'defineShared',
  define_objective: 'defineObjective',
}

/** Método escrito em `mp.rules.<x>(…)` → declaração (o compilador aceita os dois nomes da ação). */
function declarationOp(method: string | null): Exclude<MultiplayerDeclarationOp, 'code'> | null {
  if (!method) return null
  const normalized = method.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
  if (normalized === 'configure') return 'configure'
  if (normalized === 'action' || normalized === 'define_action_rule') return 'action'
  if (normalized === 'define_shared') return 'define_shared'
  if (normalized === 'define_objective') return 'define_objective'
  return null
}

const EVENT_ID_FIELD: Partial<Record<MultiplayerEventOp, string>> = {
  when_shared_changed: 'FIELD',
  when_objective_completed: 'OBJECTIVE',
}
const EXPR_ID_FIELD: Partial<Record<MultiplayerExprOp, string>> = {
  shared_value: 'FIELD',
  team_score: 'TEAM',
}

const myPlayer = (): RuleLit => lit.call('my_player', null)
const ACTOR_TARGET = (): RuleLit =>
  lit.obj([entry('kind', lit.str('actor')), entry('definitionId', lit.str('jogador'))])

/** Como um campo da regra aparece num bloco. */
type SlotSpec =
  | { kind: 'text'; field: string; fallback: string }
  | { kind: 'enum'; field: string; options: readonly string[] }
  | { kind: 'bool'; field: string; fallback: boolean }
  | { kind: 'number'; field: string; fallback: number }
  | { kind: 'expr'; input: string; fallback: () => RuleLit }
  | { kind: 'shared'; input: string; fallback: () => RuleLit }
  | { kind: 'effects'; input: string }
  | { kind: 'valueType' }
  | { kind: 'fixed'; fallback: () => RuleLit }

interface Slot {
  key: string
  spec: SlotSpec
}

const text = (key: string, field: string, fallback: string): Slot => ({
  key,
  spec: { kind: 'text', field, fallback },
})
const expr = (key: string, input: string, fallback: () => RuleLit): Slot => ({
  key,
  spec: { kind: 'expr', input, fallback },
})
const fixed = (key: string, fallback: () => RuleLit): Slot => ({
  key,
  spec: { kind: 'fixed', fallback },
})

const TRIGGERS = [
  'input',
  'started',
  'player-joined',
  'player-left',
  'phase-entered',
  'round-started',
  'round-ended',
  'tick',
] as const

/**
 * Campos de cada bloco de regra, na ordem canônica de impressão. Tudo o que o código tiver além
 * disso (ou com forma que o bloco não mostra) fica guardado em `block.data` e volta igual.
 */
const RULE_SLOTS: Readonly<Record<string, readonly Slot[]>> = {
  multiplayer_my_player: [],
  multiplayer_player_count: [],
  multiplayer_current_player: [],
  multiplayer_is_my_turn: [],
  multiplayer_start_round: [],
  multiplayer_end_round: [],
  multiplayer_is_connected: [expr('player', 'PLAYER', myPlayer)],
  multiplayer_shared_value: [text('fieldId', 'FIELD', 'placar')],
  multiplayer_team_score: [text('teamId', 'TEAM', 'familia')],
  multiplayer_for_each_player: [
    text('iteratorId', 'VAR', 'jogador'),
    { key: 'body', spec: { kind: 'effects', input: 'BODY' } },
  ],
  multiplayer_bind_player: [
    expr('player', 'PLAYER', myPlayer),
    expr('target', 'TARGET', ACTOR_TARGET),
    {
      key: 'ownerPolicy',
      spec: { kind: 'enum', field: 'OWNER', options: ['reset', 'transfer-private'] },
    },
  ],
  multiplayer_spawn_shared: [
    text('definitionId', 'KIND', 'estrela'),
    expr('owner', 'OWNER', () => lit.null()),
    expr('position', 'POSITION', () =>
      lit.arr([0, 0, 0].map((value) => literalExpression(lit.num(value)))),
    ),
    fixed('fields', () => lit.arr([])),
    { key: 'bindPlayer', spec: { kind: 'bool', field: 'BIND', fallback: false } },
  ],
  multiplayer_set_shared: [
    text('fieldId', 'FIELD', 'placar'),
    expr('value', 'VALUE', () => literalExpression(lit.num(0))),
  ],
  multiplayer_set_team: [text('teamId', 'TEAM', 'familia'), expr('player', 'PLAYER', myPlayer)],
  multiplayer_set_team_score: [
    text('teamId', 'TEAM', 'familia'),
    expr('value', 'VALUE', () => literalExpression(lit.num(0))),
  ],
  multiplayer_confirm_point: [
    text('teamId', 'TEAM', 'familia'),
    expr('value', 'VALUE', () => literalExpression(lit.num(1))),
  ],
  multiplayer_use_player_controls: [
    expr('target', 'TARGET', ACTOR_TARGET),
    expr('axes', 'AXES', () =>
      lit.arr([0, 0, 0].map((value) => literalExpression(lit.num(value)))),
    ),
    expr('jump', 'JUMP', () => literalExpression(lit.bool(false))),
  ],
  multiplayer_pass_turn: [expr('player', 'PLAYER', () => lit.call('current_player', null))],
  multiplayer_declare_winner: [expr('winner', 'WINNER', () => lit.null())],
  multiplayer_define_action_rule: [
    text('id', 'ID', 'coletar'),
    { key: 'trigger', spec: { kind: 'enum', field: 'TRIGGER', options: TRIGGERS } },
    fixed('allowedRoles', () => lit.arr([lit.str('host'), lit.str('player')])),
    fixed('phaseIds', () => lit.arr([])),
    fixed('arguments', () => lit.arr([])),
    expr('when', 'WHEN', () => literalExpression(lit.bool(true))),
    { key: 'effects', spec: { kind: 'effects', input: 'EFFECTS' } },
  ],
  multiplayer_define_shared: [
    text('id', 'ID', 'placar'),
    {
      key: 'scope',
      spec: { kind: 'enum', field: 'SCOPE', options: ['public', 'owner', 'server'] },
    },
    { key: 'valueType', spec: { kind: 'valueType' } },
    { key: 'initialValue', spec: { kind: 'shared', input: 'INITIAL', fallback: () => lit.num(0) } },
  ],
  multiplayer_define_objective: [
    text('id', 'ID', 'tesouro'),
    { key: 'target', spec: { kind: 'number', field: 'TARGET', fallback: 10 } },
    { key: 'initialProgress', spec: { kind: 'number', field: 'PROGRESS', fallback: 0 } },
  ],
}

/** Builders sem argumento: o compilador aceita `()` e recusa campos. */
const EMPTY_BUILDERS: ReadonlySet<string> = new Set([
  'my_player',
  'player_count',
  'current_player',
  'is_my_turn',
  'start_round',
  'end_round',
])

// Operadores dos blocos comuns que existem na IR do kernel.
const COMPARE_TO_RULE: Readonly<Record<string, { op: string; swap?: boolean; negate?: boolean }>> =
  {
    '===': { op: 'eq' },
    '==': { op: 'eq' },
    '!==': { op: 'eq', negate: true },
    '!=': { op: 'eq', negate: true },
    '<': { op: 'lt' },
    '<=': { op: 'lte' },
    '>': { op: 'lt', swap: true },
    '>=': { op: 'lte', swap: true },
  }
const ARITHMETIC_TO_RULE: Readonly<Record<string, string>> = {
  '+': 'add',
  '-': 'subtract',
  '*': 'multiply',
  '/': 'divide',
  '%': 'modulo',
}
const LOGIC_TO_RULE: Readonly<Record<string, string>> = { '&&': 'and', '||': 'or' }
const RULE_TO_BLOCK: Readonly<Record<string, { type: string; op: string }>> = {
  eq: { type: 'sz_val_compare', op: '===' },
  lt: { type: 'sz_val_compare', op: '<' },
  lte: { type: 'sz_val_compare', op: '<=' },
  add: { type: 'sz_math_arithmetic', op: '+' },
  subtract: { type: 'sz_math_arithmetic', op: '-' },
  multiply: { type: 'sz_math_arithmetic', op: '*' },
  divide: { type: 'sz_math_arithmetic', op: '/' },
  modulo: { type: 'sz_math_arithmetic', op: '%' },
  min: { type: 'sz_math_minmax', op: 'min' },
  max: { type: 'sz_math_minmax', op: 'max' },
  and: { type: 'sz_val_logic', op: '&&' },
  or: { type: 'sz_val_logic', op: '||' },
}
const BINARY_INPUTS: Readonly<Record<string, readonly [string, string]>> = {
  sz_val_compare: ['LEFT', 'RIGHT'],
  sz_val_logic: ['LEFT', 'RIGHT'],
  sz_math_arithmetic: ['A', 'B'],
  sz_math_minmax: ['A', 'B'],
}

// ================================================================ dados guardados no bloco

/**
 * O que um bloco de regra guarda além dos campos visíveis (`block.data`, serializado pelo
 * próprio Blockly): os campos que o código tinha e o bloco não mostra (`extra`) e os campos
 * que o código NÃO tinha (`absent`), para a volta não inventar nenhum.
 */
interface RuleBlockData {
  mp: 1
  extra?: RuleEntry[]
  absent?: string[]
  /** Ordem das chaves no código, quando difere da ordem padrão do bloco. */
  order?: string[]
  /** Configuração da partida inteira (só no bloco de configuração). */
  value?: RuleLit
}

const STORED_RULE_LIT = ruleLitSchema(z.never() as unknown as z.ZodType<JSExpr>)
const RuleBlockDataSchema = z.object({
  mp: z.literal(1),
  extra: z.array(z.object({ key: z.string().min(1).max(128), value: STORED_RULE_LIT })).optional(),
  absent: z.array(z.string().min(1).max(128)).optional(),
  order: z.array(z.string().min(1).max(128)).max(512).optional(),
  value: STORED_RULE_LIT.optional(),
})

function readData(block: Blockly.Block): RuleBlockData {
  const raw = (block as { data?: unknown }).data
  if (typeof raw !== 'string' || !raw) return { mp: 1 }
  try {
    const parsed = RuleBlockDataSchema.safeParse(JSON.parse(raw))
    return parsed.success ? (parsed.data as RuleBlockData) : { mp: 1 }
  } catch {
    return { mp: 1 }
  }
}

function writeData(data: RuleBlockData): string | undefined {
  const compact: RuleBlockData = { mp: 1 }
  if (data.extra?.length) compact.extra = data.extra
  if (data.absent?.length) compact.absent = data.absent
  if (data.order?.length) compact.order = data.order
  if (data.value) compact.value = data.value
  return Object.keys(compact).length > 1 ? JSON.stringify(compact) : undefined
}

// ================================================================ bloco → IR

export interface MultiplayerBlockTools {
  field(block: Blockly.Block, name: string): string
  expression(block: Blockly.Block, name: string, fallback: JSExpr): JSExpr
  statements(block: Blockly.Block, name: string): JSStatement[]
}

const live = (block: Blockly.Block | null): Blockly.Block | null =>
  block && !block.isInsertionMarker() && block.isEnabled() ? block : null

function fieldOf(block: Blockly.Block, name: string): string {
  const value = block.getFieldValue(name)
  return value === null || value === undefined ? '' : String(value)
}

function numberField(block: Blockly.Block, name: string, fallback: number): number {
  const value = Number(block.getFieldValue(name))
  return Number.isFinite(value) ? value : fallback
}

/** Converte um bloco de VALOR que está dentro de uma regra. */
function ruleValueFromBlock(
  parent: Blockly.Block,
  input: string,
  fallback: () => RuleLit,
  tools: MultiplayerBlockTools,
): RuleLit {
  const child = live(parent.getInputTargetBlock(input))
  if (!child) return fallback()
  const type = child.type
  const op = opOfBlockType(type)
  if (op && EXPRESSION_OPS.has(op)) return ruleBuilderFromBlock(child, op, tools)
  switch (type) {
    case 'multiplayer_rule_value':
      return storedOrCode(child, fallback)
    case 'sz_val_number':
      return literalExpression(lit.num(numberField(child, 'NUM', 0)))
    case 'sz_val_bool':
      return literalExpression(lit.bool(fieldOf(child, 'VALUE') === 'true'))
    case 'sz_val_null':
      return lit.null()
    case 'sz_val_variable':
      return lit.obj([
        entry('kind', lit.str('player')),
        entry('source', lit.str('iterator')),
        entry('iteratorId', lit.str(fieldOf(child, 'NAME'))),
      ])
    case 'sz_val_not':
      return lit.obj([
        entry('kind', lit.str('unary')),
        entry('op', lit.str('not')),
        entry(
          'value',
          ruleValueFromBlock(child, 'VALUE', () => literalExpression(lit.bool(false)), tools),
        ),
      ])
    default:
      break
  }
  const binary = ruleBinaryFromBlock(child, tools)
  if (binary) return binary
  // Bloco comum sem equivalente na regra: vai como está e o compilador explica a recusa.
  return { t: 'js', expr: tools.expression(parent, input, { type: 'null' }) }
}

function ruleBinaryFromBlock(block: Blockly.Block, tools: MultiplayerBlockTools): RuleLit | null {
  const inputs = BINARY_INPUTS[block.type]
  if (!inputs) return null
  const opField = fieldOf(block, 'OP')
  const zero = () => literalExpression(lit.num(0))
  let left = ruleValueFromBlock(block, inputs[0], zero, tools)
  let right = ruleValueFromBlock(block, inputs[1], zero, tools)
  let op: string | undefined
  let negate = false
  if (block.type === 'sz_val_compare') {
    const mapped = COMPARE_TO_RULE[opField]
    if (!mapped) return null
    op = mapped.op
    negate = mapped.negate === true
    if (mapped.swap) [left, right] = [right, left]
  } else if (block.type === 'sz_val_logic') {
    op = LOGIC_TO_RULE[opField]
  } else if (block.type === 'sz_math_arithmetic') {
    op = ARITHMETIC_TO_RULE[opField]
  } else if (opField === 'min' || opField === 'max') {
    op = opField
  }
  if (!op) return null
  const binary = lit.obj([
    entry('kind', lit.str('binary')),
    entry('op', lit.str(op)),
    entry('left', left),
    entry('right', right),
  ])
  return negate
    ? lit.obj([
        entry('kind', lit.str('unary')),
        entry('op', lit.str('not')),
        entry('value', binary),
      ])
    : binary
}

/**
 * Trecho de regra mostrado como texto. Enquanto a criança não edita o campo, volta a estrutura
 * guardada (a mesma IR); editado, vale o texto novo, que o compilador confere.
 */
function storedOrCode(block: Blockly.Block, fallback: () => RuleLit): RuleLit {
  const code = fieldOf(block, 'CODE').trim()
  const stored = readData(block).value
  if (stored && printedCode(stored) === code) return stored
  return code ? lit.code(code) : fallback()
}

/** Valor compartilhado fixo (`initialValue`): número ou verdadeiro/falso sem embrulho. */
function sharedValueFromBlock(
  parent: Blockly.Block,
  input: string,
  fallback: () => RuleLit,
  tools: MultiplayerBlockTools,
): RuleLit {
  const child = live(parent.getInputTargetBlock(input))
  if (!child) return fallback()
  if (child.type === 'sz_val_number') return lit.num(numberField(child, 'NUM', 0))
  if (child.type === 'sz_val_bool') return lit.bool(fieldOf(child, 'VALUE') === 'true')
  if (child.type === 'multiplayer_rule_value') return storedOrCode(child, fallback)
  return { t: 'js', expr: tools.expression(parent, input, { type: 'null' }) }
}

/** Efeitos encaixados numa boca de regra, na ordem. */
function ruleEffectsFromBlock(
  parent: Blockly.Block,
  input: string,
  tools: MultiplayerBlockTools,
): RuleLit {
  const effects: RuleLit[] = []
  for (let current = parent.getInputTargetBlock(input); current; current = current.getNextBlock()) {
    const block = live(current)
    if (!block) continue
    const op = opOfBlockType(block.type)
    if (op && EFFECT_OPS.has(op)) effects.push(ruleBuilderFromBlock(block, op, tools))
    else if (block.type === 'multiplayer_rule_code') {
      const value = storedOrCode(block, () => lit.null())
      if (value.t !== 'null') effects.push(value)
    } else {
      // Comando comum não é efeito de regra: o compilador recusa com localização.
      effects.push(lit.code('undefined'))
    }
  }
  return lit.arr(effects)
}

function slotValue(block: Blockly.Block, slot: Slot, tools: MultiplayerBlockTools): RuleLit {
  const spec = slot.spec
  switch (spec.kind) {
    case 'text':
      return lit.str(fieldOf(block, spec.field) || spec.fallback)
    case 'enum': {
      const value = fieldOf(block, spec.field)
      return lit.str(spec.options.includes(value) ? value : (spec.options[0] ?? ''))
    }
    case 'bool':
      return lit.bool(fieldOf(block, spec.field) === 'true')
    case 'number':
      return lit.num(numberField(block, spec.field, spec.fallback))
    case 'expr':
      return ruleValueFromBlock(block, spec.input, spec.fallback, tools)
    case 'shared':
      return sharedValueFromBlock(block, spec.input, spec.fallback, tools)
    case 'effects':
      return ruleEffectsFromBlock(block, spec.input, tools)
    case 'valueType':
      return fieldOf(block, 'TYPE') === 'boolean'
        ? lit.obj([entry('kind', lit.str('boolean'))])
        : lit.obj([
            entry('kind', lit.str('number')),
            entry('minimum', lit.num(numberField(block, 'MIN', 0))),
            entry('maximum', lit.num(numberField(block, 'MAX', 100))),
          ])
    case 'fixed':
      return spec.fallback()
  }
}

/** Monta o objeto da regra: campos do bloco + o que o código tinha guardado. */
function ruleObjectFromBlock(block: Blockly.Block, tools: MultiplayerBlockTools): RuleLit {
  const slots = RULE_SLOTS[block.type] ?? []
  const data = readData(block)
  const extra = new Map((data.extra ?? []).map((item) => [item.key, item.value]))
  const absent = new Set(data.absent ?? [])
  const entries: RuleEntry[] = []
  for (const slot of slots) {
    const stored = extra.get(slot.key)
    if (stored) {
      entries.push(entry(slot.key, stored))
      extra.delete(slot.key)
    } else if (!absent.has(slot.key)) {
      entries.push(entry(slot.key, slotValue(block, slot, tools)))
    }
  }
  for (const [key, value] of extra) entries.push(entry(key, value))
  if (data.order?.length) {
    const rank = new Map(data.order.map((key, index) => [key, index]))
    const position = (key: string) => rank.get(key) ?? Number.MAX_SAFE_INTEGER
    entries.sort((a, b) => position(a.key) - position(b.key))
  }
  return lit.obj(entries)
}

function ruleBuilderFromBlock(
  block: Blockly.Block,
  op: MultiplayerOperationName,
  tools: MultiplayerBlockTools,
): RuleLit {
  if (EMPTY_BUILDERS.has(op)) {
    const data = readData(block)
    return data.extra?.length ? lit.call(op, ruleObjectFromBlock(block, tools)) : lit.call(op, null)
  }
  return lit.call(op, ruleObjectFromBlock(block, tools))
}

function declaration(op: MultiplayerDeclarationOp, value: RuleLit): MultiplayerDeclarationNode {
  return { type: 'mp:declaration', op, value }
}

/** Bloco de comando → statement. `undefined` quando o bloco não é do Multiplayer. */
export function multiplayerBlockToIR(
  block: Blockly.Block,
  tools: MultiplayerBlockTools,
): { statement: JSStatement; extensionId: string } | undefined {
  if (!block.type.startsWith('multiplayer_')) return undefined
  const statement = multiplayerBlockStatement(block, tools)
  return statement
    ? { statement: statement as JSStatement, extensionId: MULTIPLAYER_EXTENSION_ID }
    : undefined
}

function multiplayerBlockStatement(
  block: Blockly.Block,
  tools: MultiplayerBlockTools,
): JSStatement | MultiplayerDeclarationNode | MultiplayerOnNode | MultiplayerCallNode | undefined {
  const field = (name: string) => tools.field(block, name)
  switch (block.type) {
    case 'multiplayer_configure':
      return declaration('configure', readData(block).value ?? lit.obj([]))
    case 'multiplayer_code':
      return declaration('code', lit.code(field('CODE').trim() || '/* regra vazia */'))
    case 'multiplayer_define_action_rule':
      return declaration('action', ruleObjectFromBlock(block, tools))
    case 'multiplayer_define_shared':
      return declaration('define_shared', ruleObjectFromBlock(block, tools))
    case 'multiplayer_define_objective':
      return declaration('define_objective', ruleObjectFromBlock(block, tools))
    default:
      break
  }
  const op = opOfBlockType(block.type)
  if (!op) return undefined
  const kind = MULTIPLAYER_OPERATIONS[op]
  if (kind === 'presentation-event') {
    const eventOp = op as MultiplayerEventOp
    const idField = EVENT_ID_FIELD[eventOp]
    const node: MultiplayerOnNode = {
      type: 'mp:on',
      op: eventOp,
      ...(idField ? { id: safeRuleId(field(idField), 'placar') } : {}),
      body: tools.statements(block, 'BODY'),
    }
    return node
  }
  const target = () => tools.expression(block, 'TARGET', { type: 'null' })
  switch (op) {
    case 'request_action':
    case 'submit_turn':
      return {
        type: 'mp:call',
        op,
        id: safeRuleId(field('ACTION'), op === 'submit_turn' ? 'jogar' : 'coletar'),
        args: [tools.expression(block, 'VALUES', { type: 'array', items: [] })],
      }
    case 'follow_player':
    case 'use_player_controls':
      return { type: 'mp:call', op, args: [target()] }
    case 'bind_player':
      return {
        type: 'mp:call',
        op,
        args: [target(), tools.expression(block, 'PLAYER', { type: 'num', value: 1 })],
      }
    case 'for_each_player': {
      const param = field('VAR')
      return {
        type: 'mp:call',
        op,
        args: [],
        param: isJsIdentifier(param) ? param : 'jogador',
        body: tools.statements(block, 'BODY'),
      }
    }
    default:
      break
  }
  if (kind === 'effect') {
    // Efeito de regra fora de uma regra: fica como código e o compilador diz onde ele cabe.
    const arg = EMPTY_BUILDERS.has(op) ? null : ruleObjectFromBlock(block, tools)
    const code = `${MP_GLOBAL}.${camelOperation(op)}(${arg ? printRuleLit(arg, '', SIMPLE_PRINT) : ''})`
    return { type: 'rawJS', code, advanced: true } as JSStatement
  }
  return undefined
}

/** Impressão mínima para o caso raro de um efeito fora da regra (sem gerador à mão). */
const SIMPLE_PRINT = {
  expression(value: JSExpr): string {
    switch (value.type) {
      case 'num':
        return String(value.value)
      case 'str':
        return JSON.stringify(value.value)
      case 'bool':
        return value.value ? 'true' : 'false'
      case 'var':
        return value.name
      default:
        return 'undefined'
    }
  },
}

/** Nome digitado no bloco; vazio volta ao padrão do bloco (o texto não é corrigido). */
function safeRuleId(value: string, fallback: string): string {
  return isAuthorName(value) ? value : fallback
}

/** Bloco de valor LOCAL → expressão. `undefined` quando o bloco não é do Multiplayer. */
export function multiplayerBlockExpression(
  block: Blockly.Block,
  tools: Pick<MultiplayerBlockTools, 'field' | 'expression'>,
): JSExpr | undefined {
  const op = opOfBlockType(block.type)
  if (!op || !(EXPR_OP_SET as ReadonlySet<string>).has(op)) return undefined
  const exprOp = op as MultiplayerExprOp
  const idField = EXPR_ID_FIELD[exprOp]
  const node: MultiplayerExprNode = {
    type: 'mp:expr',
    op: exprOp,
    ...(idField ? { id: safeRuleId(tools.field(block, idField), 'placar') } : {}),
    args:
      exprOp === 'is_connected'
        ? [
            tools.expression(block, 'PLAYER', {
              type: 'mp:expr',
              op: 'my_player',
              args: [],
            } as JSExpr),
          ]
        : [],
  }
  return node as unknown as JSExpr
}

const EXPR_OP_SET: ReadonlySet<MultiplayerExprOp> = new Set(
  Object.keys(MULTIPLAYER_EXPR_ARITY) as MultiplayerExprOp[],
)

// ================================================================ IR → código

export interface MultiplayerCodeTools {
  pad: string
  id(name: string): string
  expression(value: JSExpr): string
  body(statements: JSStatement[]): string
}

/** `true` para os nós que o gerador leva para o nível principal (fora do envelope). */
export function isHoistedMultiplayerStatement(statement: { type: string }): boolean {
  return statement.type === 'mp:declaration'
}

export function multiplayerStatementToCode(
  s: JSStatement,
  t: MultiplayerCodeTools,
): string | undefined {
  if (!isMultiplayerStatement(s)) return undefined
  const print = (value: RuleLit) => printRuleLit(value, t.pad, { expression: t.expression })
  if (s.type === 'mp:declaration') {
    if (s.op === 'code') return `${t.pad}${print(s.value)}`
    return `${t.pad}${MP_GLOBAL}.rules.${DECLARATION_METHOD[s.op]}(${print(s.value)});`
  }
  const call = (op: string, args: string[]) =>
    `${t.pad}${MP_GLOBAL}.${camelOperation(op)}(${args.join(', ')});`
  const callback = (params: string, statements: JSStatement[]) =>
    `(${params}) => {\n${t.body(statements)}\n${t.pad}}`
  if (s.type === 'mp:on') {
    const id = s.id === undefined ? [] : [JSON.stringify(s.id)]
    return call(s.op, [...id, callback('', s.body)])
  }
  switch (s.op) {
    case 'request_action':
    case 'submit_turn':
      return call(s.op, [JSON.stringify(s.id ?? ''), ...s.args.map(t.expression)])
    case 'for_each_player':
      return call(s.op, [callback(t.id(s.param ?? 'jogador'), s.body ?? [])])
    default:
      return call(s.op, s.args.map(t.expression))
  }
}

export function multiplayerExpressionToCode(
  expr: JSExpr,
  expression: (value: JSExpr) => string,
): string | undefined {
  if (!isMultiplayerExpression(expr)) return undefined
  const node = expr as unknown as MultiplayerExprNode
  const args = [
    ...(node.id === undefined ? [] : [JSON.stringify(node.id)]),
    ...node.args.map(expression),
  ]
  return `${MP_GLOBAL}.${camelOperation(node.op)}(${args.join(', ')})`
}

// ================================================================ código → IR

export interface MultiplayerParserTools {
  /** Trecho original do nó (sem a indentação comum), para preservar o que não vira bloco. */
  snippet(node: unknown): string
  /** O nó é um statement do nível principal da unidade analisada? */
  isTopLevel(node: unknown): boolean
  /** Constantes do nível principal citadas pelas regras (`const tesouro = {…}`). */
  ruleConstants: ReadonlySet<string>
  toExpr(node: unknown): JSExpr | null
  isSimpleValue(expr: JSExpr | null): expr is JSExpr
  isInlineFunction(node: unknown): boolean
  bodyOfFn(node: unknown): JSStatement[]
}

interface AstNode {
  type?: string
  [key: string]: unknown
}

const asNode = (value: unknown): AstNode | null =>
  value && typeof value === 'object' ? (value as AstNode) : null

function stringLiteral(node: unknown): string | null {
  const value = asNode(node)
  return value?.type === 'StringLiteral' && typeof value.value === 'string' ? value.value : null
}

function functionParams(node: unknown): AstNode[] {
  const params = asNode(node)?.params
  return Array.isArray(params) ? (params as AstNode[]) : []
}

function raw(node: unknown, tools: MultiplayerParserTools): JSStatement {
  return { type: 'rawJS', code: tools.snippet(node), advanced: true } as JSStatement
}

/**
 * Statement com `mp.*`/`mp.rules.*` (ou a constante de nível principal usada por uma regra).
 * `undefined` quando o statement não é do Multiplayer e o parser central segue.
 *
 * ⚠️ Toda chamada direta de `mp.` é tratada AQUI, mesmo a que não vira bloco: senão o
 * método genérico a absorveria (`memberCall`) e uma declaração fora do nível principal
 * poderia ser içada, mudando o que o compilador aceita.
 */
export function multiplayerStatementToIR(
  node: unknown,
  tools: MultiplayerParserTools,
): JSStatement | undefined {
  const statement = asNode(node)
  if (!statement) return undefined
  if (statement.type === 'VariableDeclaration') return ruleConstantToIR(statement, tools)
  if (statement.type !== 'ExpressionStatement') return undefined
  const call = asNode(statement.expression)
  if (call?.type !== 'CallExpression') return undefined
  const args = Array.isArray(call.arguments) ? (call.arguments as unknown[]) : []
  const rulesMethod = rulesMethodName(call.callee)
  if (rulesMethod !== null) {
    const op = declarationOp(rulesMethod)
    const plain = args.length === 1 && asNode(args[0])?.type !== 'SpreadElement'
    if (op && plain && !call.optional && tools.isTopLevel(node)) {
      return declaration(op, parseRuleLit(args[0], tools)) as unknown as JSStatement
    }
    return raw(node, tools)
  }
  const localMethod = localMethodName(call.callee)
  if (localMethod === null) return undefined
  const local = call.optional ? null : localCallToIR(catalogOperation(localMethod), args, tools)
  return (local as JSStatement | null) ?? raw(node, tools)
}

function ruleConstantToIR(
  statement: AstNode,
  tools: MultiplayerParserTools,
): JSStatement | undefined {
  if (statement.kind !== 'const' || !tools.isTopLevel(statement)) return undefined
  const declarations = Array.isArray(statement.declarations) ? statement.declarations : []
  const names = declarations.map((item) => {
    const id = asNode(asNode(item)?.id)
    return id?.type === 'Identifier' && typeof id.name === 'string' ? id.name : null
  })
  if (!names.some((name) => name !== null && tools.ruleConstants.has(name))) return undefined
  return declaration('code', lit.code(tools.snippet(statement))) as unknown as JSStatement
}

function localCallToIR(
  op: MultiplayerOperationName | null,
  args: unknown[],
  tools: MultiplayerParserTools,
): MultiplayerOnNode | MultiplayerCallNode | null {
  if (!op) return null
  const kind = MULTIPLAYER_OPERATIONS[op]
  const simple = (node: unknown): JSExpr | null => {
    const converted = tools.toExpr(node)
    return tools.isSimpleValue(converted) ? converted : null
  }
  if (kind === 'presentation-event') {
    const eventOp = op as MultiplayerEventOp
    const withId = MULTIPLAYER_EVENT_ID_OPS.has(eventOp)
    if (args.length !== (withId ? 2 : 1)) return null
    const id = withId ? stringLiteral(args[0]) : undefined
    if (withId && (id === null || id === undefined || !isAuthorName(id))) return null
    const fn = args[args.length - 1]
    if (!tools.isInlineFunction(fn) || functionParams(fn).length !== 0) return null
    return { type: 'mp:on', op: eventOp, ...(id ? { id } : {}), body: tools.bodyOfFn(fn) }
  }
  if (!(op in MULTIPLAYER_CALL_ARITY)) return null
  const callOp = op as MultiplayerCallOp
  if (callOp === 'for_each_player') {
    const fn = args[0]
    const params = functionParams(fn)
    const param = params[0]
    if (args.length !== 1 || !tools.isInlineFunction(fn) || params.length !== 1) return null
    if (
      param?.type !== 'Identifier' ||
      typeof param.name !== 'string' ||
      !isJsIdentifier(param.name)
    )
      return null
    return { type: 'mp:call', op: callOp, args: [], param: param.name, body: tools.bodyOfFn(fn) }
  }
  const request = MULTIPLAYER_REQUEST_OPS.has(callOp)
  const arity = MULTIPLAYER_CALL_ARITY[callOp] + (request ? 1 : 0)
  if (args.length !== arity) return null
  const id = request ? stringLiteral(args[0]) : undefined
  if (request && (id === null || id === undefined || !isAuthorName(id))) return null
  const values = (request ? args.slice(1) : args).map(simple)
  if (values.some((value) => value === null)) return null
  return {
    type: 'mp:call',
    op: callOp,
    ...(id ? { id } : {}),
    args: values as JSExpr[],
  }
}

/** Consulta local em posição de valor (`mp.myPlayer()`). */
export function multiplayerExpressionToIR(
  node: unknown,
  tools: Pick<MultiplayerParserTools, 'toExpr' | 'isSimpleValue'>,
): JSExpr | undefined {
  const call = asNode(node)
  if (call?.type !== 'CallExpression' || call.optional) return undefined
  const op = catalogOperation(localMethodName(call.callee))
  if (!op || !(EXPR_OP_SET as ReadonlySet<string>).has(op)) return undefined
  const exprOp = op as MultiplayerExprOp
  const args = Array.isArray(call.arguments) ? (call.arguments as unknown[]) : []
  const withId = MULTIPLAYER_EXPR_ID_OPS.has(exprOp)
  if (args.length !== MULTIPLAYER_EXPR_ARITY[exprOp] + (withId ? 1 : 0)) return undefined
  const id = withId ? stringLiteral(args[0]) : undefined
  if (withId && (id === null || id === undefined || !isAuthorName(id))) return undefined
  const values = (withId ? [] : args).map((arg) => {
    const converted = tools.toExpr(arg)
    return tools.isSimpleValue(converted) ? converted : null
  })
  if (values.some((value) => value === null)) return undefined
  const result: MultiplayerExprNode = {
    type: 'mp:expr',
    op: exprOp,
    ...(id ? { id } : {}),
    args: values as JSExpr[],
  }
  return result as unknown as JSExpr
}

export function multiplayerSimpleValue(
  expr: JSExpr,
  isSimpleValue: (value: JSExpr | null) => boolean,
): boolean | undefined {
  if (!isMultiplayerExpression(expr)) return undefined
  return (expr as unknown as MultiplayerExprNode).args.every((arg) => isSimpleValue(arg))
}

/**
 * Prelúdio do parser: os statements do nível principal e as constantes citadas pelas
 * declarações de regra. Só olha `mp.rules.<declaração>(…)` no nível principal.
 */
export function multiplayerParseContext(body: readonly unknown[]): {
  topLevel: ReadonlySet<unknown>
  ruleConstants: ReadonlySet<string>
} {
  const ruleConstants = new Set<string>()
  const visit = (value: unknown, depth: number): void => {
    const node = asNode(value)
    if (!node || depth > 200) return
    if (node.type === 'Identifier' && typeof node.name === 'string') ruleConstants.add(node.name)
    for (const [key, child] of Object.entries(node)) {
      if (key === 'loc' || key === 'start' || key === 'end' || key === 'extra') continue
      if (Array.isArray(child)) for (const item of child) visit(item, depth + 1)
      else if (child && typeof child === 'object') visit(child, depth + 1)
    }
  }
  for (const statement of body) {
    const node = asNode(statement)
    const call = asNode(node?.type === 'ExpressionStatement' ? node.expression : null)
    if (call?.type !== 'CallExpression' || !declarationOp(rulesMethodName(call.callee))) continue
    for (const arg of Array.isArray(call.arguments) ? call.arguments : []) visit(arg, 0)
  }
  ruleConstants.delete(MP_GLOBAL)
  return { topLevel: new Set(body), ruleConstants }
}

// ================================================================ IR → bloco

export interface MultiplayerWorkspaceTools {
  block(
    type: string,
    fields?: Record<string, string | number>,
    inputs?: Record<string, SerializedBlocklyBlock[]>,
    id?: string,
    values?: Record<string, SerializedBlocklyBlock>,
  ): SerializedBlocklyBlock
  expression(value: JSExpr): SerializedBlocklyBlock | null
  statements(values: JSStatement[]): SerializedBlocklyBlock[]
  raw(statement: JSStatement): SerializedBlocklyBlock
}

const RULE_PRINT_FOR_FIELD = { expression: () => 'undefined' }

function printedCode(value: RuleLit): string {
  return value.t === 'code' ? value.code : printRuleLit(value, '', RULE_PRINT_FOR_FIELD)
}

function chain(blocks: SerializedBlocklyBlock[]): SerializedBlocklyBlock | undefined {
  let next: SerializedBlocklyBlock | undefined
  for (let index = blocks.length - 1; index >= 0; index -= 1) {
    const current = blocks[index]
    if (!current) continue
    next = next ? { ...current, next: { block: next } } : current
  }
  return next
}

function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((key, index) => key === b[index])
}

function withData(block: SerializedBlocklyBlock, data: RuleBlockData): SerializedBlocklyBlock {
  const serialized = writeData(data)
  return serialized ? { ...block, data: serialized } : block
}

const literalOf = (value: RuleLit): RuleLit | null => {
  if (value.t !== 'obj' || value.entries.length !== 2) return null
  const kind = value.entries.find((item) => item.key === 'kind')?.value
  const inner = value.entries.find((item) => item.key === 'value')?.value
  return kind?.t === 'str' && kind.v === 'literal' && inner ? inner : null
}

const objectFields = (value: RuleLit): Map<string, RuleLit> | null =>
  value.t === 'obj' ? new Map(value.entries.map((item) => [item.key, item.value])) : null

function hasExactKeys(fields: Map<string, RuleLit>, keys: readonly string[]): boolean {
  return fields.size === keys.length && keys.every((key) => fields.has(key))
}

function strValue(value: RuleLit | undefined): string | null {
  return value?.t === 'str' ? value.v : null
}

/** Valor de regra → bloco de valor. Sempre devolve um bloco (o trecho de código no pior caso). */
function ruleValueToBlock(value: RuleLit, t: MultiplayerWorkspaceTools): SerializedBlocklyBlock {
  const codeBlock = () => codeFragmentBlock('multiplayer_rule_value', value)
  if (value.t === 'js') return t.expression(value.expr) ?? codeBlock()
  if (value.t === 'null') return { type: 'sz_val_null' }
  if (value.t === 'call') {
    return EXPRESSION_OPS.has(value.op)
      ? (ruleBuilderToBlock(value, t) ?? codeBlock())
      : codeBlock()
  }
  const literal = literalOf(value)
  if (literal?.t === 'num') return { type: 'sz_val_number', fields: { NUM: literal.v } }
  if (literal?.t === 'bool')
    return { type: 'sz_val_bool', fields: { VALUE: literal.v ? 'true' : 'false' } }
  const fields = objectFields(value)
  if (!fields) return codeBlock()
  const kind = strValue(fields.get('kind'))
  if (kind === 'binary' && hasExactKeys(fields, ['kind', 'op', 'left', 'right'])) {
    const mapped = RULE_TO_BLOCK[strValue(fields.get('op')) ?? '']
    const [leftName, rightName] = mapped ? (BINARY_INPUTS[mapped.type] ?? []) : []
    const left = fields.get('left')
    const right = fields.get('right')
    if (mapped && leftName && rightName && left && right) {
      return {
        type: mapped.type,
        fields: { OP: mapped.op },
        inputs: {
          [leftName]: { block: ruleValueToBlock(left, t) },
          [rightName]: { block: ruleValueToBlock(right, t) },
        },
      }
    }
  }
  if (
    kind === 'unary' &&
    hasExactKeys(fields, ['kind', 'op', 'value']) &&
    strValue(fields.get('op')) === 'not'
  ) {
    const inner = fields.get('value')
    if (inner)
      return { type: 'sz_val_not', inputs: { VALUE: { block: ruleValueToBlock(inner, t) } } }
  }
  if (
    kind === 'player' &&
    hasExactKeys(fields, ['kind', 'source', 'iteratorId']) &&
    strValue(fields.get('source')) === 'iterator'
  ) {
    const name = strValue(fields.get('iteratorId'))
    if (name && isJsIdentifier(name)) return { type: 'sz_val_variable', fields: { NAME: name } }
  }
  return codeBlock()
}

function sharedValueToBlock(value: RuleLit, t: MultiplayerWorkspaceTools): SerializedBlocklyBlock {
  if (value.t === 'num') return { type: 'sz_val_number', fields: { NUM: value.v } }
  if (value.t === 'bool')
    return { type: 'sz_val_bool', fields: { VALUE: value.v ? 'true' : 'false' } }
  if (value.t === 'js') {
    const block = t.expression(value.expr)
    if (block) return block
  }
  return codeFragmentBlock('multiplayer_rule_value', value)
}

function ruleEffectToBlock(value: RuleLit, t: MultiplayerWorkspaceTools): SerializedBlocklyBlock {
  if (value.t === 'call' && EFFECT_OPS.has(value.op)) {
    const block = ruleBuilderToBlock(value, t)
    if (block) return block
  }
  return codeFragmentBlock('multiplayer_rule_code', value)
}

/** Bloco de trecho: o texto no campo e a estrutura original guardada para a volta. */
function codeFragmentBlock(type: string, value: RuleLit): SerializedBlocklyBlock {
  const block = { type, fields: { CODE: printedCode(value) } }
  return value.t === 'code' ? block : withData(block, { mp: 1, value })
}

/**
 * Objeto de regra → campos e entradas do bloco. O que não cabe num campo (forma diferente,
 * chave desconhecida) vai para `data.extra`; chave ausente vai para `data.absent`.
 */
function ruleObjectToBlock(
  type: string,
  value: RuleLit | null,
  t: MultiplayerWorkspaceTools,
): SerializedBlocklyBlock | null {
  const slots = RULE_SLOTS[type]
  if (!slots) return null
  if (value !== null && value.t !== 'obj') return null
  const fieldsByKey = new Map((value?.entries ?? []).map((item) => [item.key, item.value]))
  const fields: Record<string, string | number> = {}
  const inputs: Record<string, { block: SerializedBlocklyBlock }> = {}
  const extra: RuleEntry[] = []
  const absent: string[] = []
  for (const slot of slots) {
    const stored = fieldsByKey.get(slot.key)
    fieldsByKey.delete(slot.key)
    if (!stored) {
      if (value !== null) absent.push(slot.key)
      continue
    }
    if (!placeSlot(slot, stored, fields, inputs, t)) extra.push(entry(slot.key, stored))
  }
  for (const [key, remaining] of fieldsByKey) extra.push(entry(key, remaining))
  const written = (value?.entries ?? []).map((item) => item.key)
  const canonical = [
    ...slots.map((slot) => slot.key).filter((key) => written.includes(key)),
    ...written.filter((key) => !slots.some((slot) => slot.key === key)),
  ]
  const order = sameOrder(written, canonical) ? undefined : written
  const block: SerializedBlocklyBlock = {
    type,
    ...(Object.keys(fields).length ? { fields } : {}),
    ...(Object.keys(inputs).length ? { inputs } : {}),
  }
  return withData(block, { mp: 1, extra, absent, ...(order ? { order } : {}) })
}

function placeSlot(
  slot: Slot,
  value: RuleLit,
  fields: Record<string, string | number>,
  inputs: Record<string, { block: SerializedBlocklyBlock }>,
  t: MultiplayerWorkspaceTools,
): boolean {
  const spec = slot.spec
  switch (spec.kind) {
    case 'text':
      if (value.t !== 'str') return false
      fields[spec.field] = value.v
      return true
    case 'enum':
      if (value.t !== 'str' || !spec.options.includes(value.v)) return false
      fields[spec.field] = value.v
      return true
    case 'bool':
      if (value.t !== 'bool') return false
      fields[spec.field] = value.v ? 'true' : 'false'
      return true
    case 'number':
      if (value.t !== 'num') return false
      fields[spec.field] = value.v
      return true
    case 'expr':
      inputs[spec.input] = { block: ruleValueToBlock(value, t) }
      return true
    case 'shared':
      inputs[spec.input] = { block: sharedValueToBlock(value, t) }
      return true
    case 'effects': {
      if (value.t !== 'arr') return false
      const first = chain(value.items.map((item) => ruleEffectToBlock(item, t)))
      if (first) inputs[spec.input] = { block: first }
      return true
    }
    case 'valueType': {
      const object = objectFields(value)
      const kind = strValue(object?.get('kind'))
      if (object && kind === 'boolean' && hasExactKeys(object, ['kind'])) {
        fields.TYPE = 'boolean'
        return true
      }
      const minimum = object?.get('minimum')
      const maximum = object?.get('maximum')
      if (
        object &&
        kind === 'number' &&
        hasExactKeys(object, ['kind', 'minimum', 'maximum']) &&
        minimum?.t === 'num' &&
        maximum?.t === 'num'
      ) {
        fields.TYPE = 'number'
        fields.MIN = minimum.v
        fields.MAX = maximum.v
        return true
      }
      return false
    }
    case 'fixed':
      return false
  }
}

function ruleBuilderToBlock(
  value: Extract<RuleLit, { t: 'call' }>,
  t: MultiplayerWorkspaceTools,
): SerializedBlocklyBlock | null {
  const type = blockTypeOf(value.op)
  if (EMPTY_BUILDERS.has(value.op) && value.arg === null) return { type }
  if (value.arg === null) return null
  return ruleObjectToBlock(type, value.arg, t)
}

function summaryOf(value: RuleLit): string {
  const fields = objectFields(value)
  if (!fields) return 'no código'
  const count = (key: string) => {
    const item = fields.get(key)
    return item?.t === 'arr' ? item.items.length : 0
  }
  const MODES: Readonly<Record<string, string>> = {
    cooperative: 'cooperação',
    'turn-based': 'turnos',
    'competitive-action': 'ação',
  }
  const mode = MODES[strValue(fields.get('mode')) ?? ''] ?? 'modo no código'
  return `${mode} · ${count('entities')} personagens · ${count('teams')} equipes · ${count('phases')} fases`
}

export function multiplayerStatementToBlock(
  s: JSStatement,
  t: MultiplayerWorkspaceTools,
): SerializedBlocklyBlock | undefined {
  if (!isMultiplayerStatement(s)) return undefined
  const id = s.__id
  const identify = (block: SerializedBlocklyBlock) => (id ? { ...block, id } : block)
  if (s.type === 'mp:declaration') {
    if (s.op === 'code') {
      return identify({ type: 'multiplayer_code', fields: { CODE: printedCode(s.value) } })
    }
    if (s.op === 'configure') {
      return identify(
        withData(
          { type: 'multiplayer_configure', fields: { SUMMARY: summaryOf(s.value) } },
          { mp: 1, value: s.value },
        ),
      )
    }
    const block = ruleObjectToBlock(DECLARATION_BLOCK[s.op], s.value, t)
    return identify(
      block ?? {
        type: 'multiplayer_code',
        fields: {
          CODE: `${MP_GLOBAL}.rules.${DECLARATION_METHOD[s.op]}(${printedCode(s.value)});`,
        },
      },
    )
  }
  if (s.type === 'mp:on') {
    const idField = EVENT_ID_FIELD[s.op]
    return t.block(
      blockTypeOf(s.op),
      idField && s.id !== undefined ? { [idField]: s.id } : {},
      { BODY: t.statements(s.body) },
      id,
    )
  }
  if (s.op === 'for_each_player') {
    return t.block(
      blockTypeOf(s.op),
      { VAR: s.param ?? 'jogador' },
      { BODY: t.statements(s.body ?? []) },
      id,
    )
  }
  const inputNames: Readonly<Record<string, readonly string[]>> = {
    request_action: ['VALUES'],
    submit_turn: ['VALUES'],
    follow_player: ['TARGET'],
    use_player_controls: ['TARGET'],
    bind_player: ['TARGET', 'PLAYER'],
  }
  const names = inputNames[s.op] ?? []
  const values: Record<string, SerializedBlocklyBlock> = {}
  for (const [index, name] of names.entries()) {
    const arg = s.args[index]
    const converted = arg ? t.expression(arg) : null
    if (!converted) return t.raw(s)
    values[name] = converted
  }
  const fields: Record<string, string> = MULTIPLAYER_REQUEST_OPS.has(s.op)
    ? { ACTION: s.id ?? '' }
    : {}
  return t.block(blockTypeOf(s.op), fields, {}, id, values)
}

export function multiplayerExpressionToBlock(
  expr: JSExpr,
  block: MultiplayerWorkspaceTools['block'],
  expression: MultiplayerWorkspaceTools['expression'],
): SerializedBlocklyBlock | null | undefined {
  if (!isMultiplayerExpression(expr)) return undefined
  const node = expr as unknown as MultiplayerExprNode
  const idField = EXPR_ID_FIELD[node.op]
  const fields = idField && node.id !== undefined ? { [idField]: node.id } : {}
  if (node.op === 'is_connected') {
    const player = node.args[0] ? expression(node.args[0]) : null
    if (!player) return null
    return block(blockTypeOf(node.op), fields, {}, node.__id, { PLAYER: player })
  }
  return block(blockTypeOf(node.op), fields, {}, node.__id)
}

// ================================================================ identificadores

export function collectMultiplayerIdentifiers(
  stmt: JSStatement,
  names: Set<string>,
  expression: (value: JSExpr, names: Set<string>) => void,
  statement: (value: JSStatement, names: Set<string>) => void,
): boolean {
  if (!isMultiplayerStatement(stmt)) return false
  if (stmt.type === 'mp:declaration') {
    ruleLitIdentifiers(stmt.value, names)
    collectRuleExpressions(stmt.value, (value) => expression(value, names))
    return true
  }
  if (stmt.type === 'mp:call') {
    for (const arg of stmt.args) expression(arg, names)
    if (stmt.param) names.add(stmt.param)
  }
  for (const child of stmt.body ?? []) statement(child, names)
  return true
}

export function collectMultiplayerExpressionIdentifiers(
  expr: JSExpr,
  names: Set<string>,
  expression: (value: JSExpr, names: Set<string>) => void,
): boolean {
  if (!isMultiplayerExpression(expr)) return false
  for (const arg of (expr as unknown as MultiplayerExprNode).args) expression(arg, names)
  return true
}

function collectRuleExpressions(value: RuleLit, visit: (expr: JSExpr) => void): void {
  switch (value.t) {
    case 'js':
      visit(value.expr)
      return
    case 'arr':
      for (const item of value.items) collectRuleExpressions(item, visit)
      return
    case 'obj':
      for (const item of value.entries) collectRuleExpressions(item.value, visit)
      return
    case 'call':
      if (value.arg) collectRuleExpressions(value.arg, visit)
      return
    default:
      return
  }
}
