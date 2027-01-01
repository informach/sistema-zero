import type * as Blockly from 'blockly/core'
import type { SerializedBlocklyBlock } from '../../codecs/types'
import type { JSExpr, JSStatement } from '../../ir/schema'
import { currentTrainingArea } from './areas'
import {
  TRAINING_GLOBAL,
  type TrainingArgument,
  type TrainingMethod,
  trainingBlockType,
  trainingMethod,
  trainingMethodOfBlock,
} from './catalog'
import {
  isTrainingExpression,
  isTrainingStatement,
  type TrainingExpression,
  type TrainingGame,
  type TrainingStatement,
  validTrainingArgs,
} from './ir'

const literal = (value: string | number | boolean): JSExpr =>
  typeof value === 'number'
    ? { type: 'num', value }
    : typeof value === 'boolean'
      ? { type: 'bool', value }
      : { type: 'str', value }

/** O literal com que um soquete de valor nasce (na paleta e de volta da Ponte). */
export function trainingLiteralShadow(arg: TrainingArgument): {
  type: string
  fields: Record<string, string | number>
} {
  return typeof arg.value === 'number'
    ? { type: 'sz_val_number', fields: { NUM: arg.value } }
    : typeof arg.value === 'boolean'
      ? { type: 'sz_val_bool', fields: { VALUE: arg.value ? 'true' : 'false' } }
      : { type: 'sz_val_text', fields: { TEXT: arg.value } }
}

// ---------------------------------------------------------------- bloco → IR

export interface TrainingBlockTools {
  field(block: Blockly.Block, name: string): string
  expression(block: Blockly.Block, name: string, fallback: JSExpr): JSExpr
  statements?(block: Blockly.Block, name: string): JSStatement[]
}

function readArgs(block: Blockly.Block, entry: TrainingMethod, tools: TrainingBlockTools) {
  const args = entry.args.map((arg): JSExpr => {
    if (arg.kind === 'value') return tools.expression(block, arg.name, literal(arg.value))
    const raw = tools.field(block, arg.name)
    if (arg.kind === 'number') {
      const n = Number(raw)
      return literal(Number.isFinite(n) ? n : Number(arg.value))
    }
    return literal(raw)
  })
  if (entry.method === 'cena' && args.slice(2).every((a) => a.type === 'str' && a.value === 'auto'))
    return args.slice(0, 2)
  return args
}

/** Comando ou "Quando…" do Jogo de Treino; undefined quando o bloco não é da extensão. */
export function trainingBlockToIR(
  block: Blockly.Block,
  tools: TrainingBlockTools,
): TrainingStatement | undefined {
  const entry = trainingMethodOfBlock(block.type)
  if (!entry || entry.value) return undefined
  const args = readArgs(block, entry, tools)
  if (entry.event) {
    if (!validTrainingArgs(entry.method, args, 'event')) return undefined
    return {
      type: 'jt:event',
      method: entry.method,
      args,
      body: tools.statements?.(block, 'BODY') ?? [],
    }
  }
  if (!validTrainingArgs(entry.method, args, 'command')) return undefined
  return { type: 'jt:command', method: entry.method, args }
}

/** Valor do Jogo de Treino (o nome sorteado, a conta); undefined quando não é da extensão. */
export function trainingBlockExpression(
  block: Blockly.Block,
  tools: TrainingBlockTools,
): JSExpr | undefined {
  const entry = trainingMethodOfBlock(block.type)
  if (!entry?.value) return undefined
  const args = readArgs(block, entry, tools)
  if (!validTrainingArgs(entry.method, args, 'value')) return undefined
  return { type: 'jt:value', method: entry.method, args }
}

// ---------------------------------------------------------------- IR → código

export interface TrainingCodeTools {
  pad: string
  expression(value: JSExpr): string
  /** Os statements compilados, `extra` níveis abaixo do statement atual. */
  body(statements: JSStatement[], extra: number): string
}

const GAME_PARTS: readonly [keyof Pick<TrainingGame, 'jtLook' | 'jtRule' | 'jtRounds'>, string][] =
  [
    ['jtLook', 'visual'],
    ['jtRule', 'regra'],
    ['jtRounds', 'rodadas'],
  ]

export function trainingStatementToCode(node: TrainingStatement, tools: TrainingCodeTools): string {
  const { pad } = tools
  if (node.type === 'jt:game') {
    const parts = GAME_PARTS.map(([key, name]) => {
      const inner = tools.body(node[key], 2)
      return `${pad}  ${name}: function () {\n${inner}${inner ? '\n' : ''}${pad}  },`
    })
    return `${pad}${TRAINING_GLOBAL}.jogo({\n${parts.join('\n')}\n${pad}});`
  }
  // O bloco juntar texto conserva a origem de cada parcela até a apresentação.
  const args = node.args.map((arg) =>
    arg.type === 'concat'
      ? `${TRAINING_GLOBAL}.juntar(${arg.parts.map(tools.expression).join(', ')})`
      : tools.expression(arg),
  )
  if (node.method === 'cena' && args.length === 4) {
    args.splice(2, 2, '{ cara: ' + args[2] + ', junto: ' + args[3] + ' }')
  }
  if (node.type === 'jt:event') {
    const inner = tools.body(node.body ?? [], 1)
    args.push(`function () {\n${inner}${inner ? '\n' : ''}${pad}}`)
  }
  return `${pad}${TRAINING_GLOBAL}.${node.method}(${args.join(', ')});`
}

export function trainingExpressionToCode(
  node: TrainingExpression,
  expression: (value: JSExpr) => string,
): string {
  return `${TRAINING_GLOBAL}.${node.method}(${node.args.map(expression).join(', ')})`
}

// ---------------------------------------------------------------- IR → bloco

export interface TrainingWorkspaceTools {
  expression(value: JSExpr): SerializedBlocklyBlock | null
  statements(values: JSStatement[]): SerializedBlocklyBlock[]
  /** O bloco de código avançado com o código do statement (nada se perde). */
  raw(statement: JSStatement): SerializedBlocklyBlock
}

function chain(children: SerializedBlocklyBlock[]): SerializedBlocklyBlock | undefined {
  for (let i = 0; i < children.length - 1; i++) children[i]!.next = { block: children[i + 1]! }
  return children[0]
}

function callToBlock(
  node: { method: string; args: JSExpr[]; __id?: string },
  entry: TrainingMethod,
  tools: Pick<TrainingWorkspaceTools, 'expression' | 'statements'>,
): SerializedBlocklyBlock | undefined {
  const fields: Record<string, string | number> = {}
  const inputs: NonNullable<SerializedBlocklyBlock['inputs']> = {}
  for (let index = 0; index < entry.args.length; index++) {
    const arg = entry.args[index]!
    const expr = node.args[index]
    if (!expr && node.method === 'cena' && index >= 2) {
      fields[arg.name] = 'auto'
      continue
    }
    if (!expr) return undefined
    if (arg.kind === 'value') {
      const born = trainingLiteralShadow(arg)
      const block = tools.expression(expr)
      if (!block) return undefined
      // Um literal do mesmo tipo do soquete É a sombra de novo; um valor calculado fica por
      // cima dela, e tirá-lo devolve o número (ou o texto) da paleta, nunca um soquete vazio.
      inputs[arg.name] =
        block.type === born.type && !block.inputs ? { shadow: block } : { block, shadow: born }
      continue
    }
    if (expr.type !== 'str' && expr.type !== 'num') return undefined
    fields[arg.name] = expr.value
  }
  return { type: trainingBlockType(entry), id: node.__id, fields, inputs }
}

export function trainingStatementToBlock(
  node: JSStatement,
  tools: TrainingWorkspaceTools,
): SerializedBlocklyBlock | undefined {
  if (!isTrainingStatement(node)) return undefined
  // Um jogo que não está na raiz do Ao iniciar (dentro de outro código, ou um segundo jogo):
  // as áreas só existem uma vez, então ele fica como código avançado.
  if (node.type === 'jt:game') return tools.raw(node)
  const entry = trainingMethod(node.method)
  if (
    !entry ||
    !validTrainingArgs(node.method, node.args, node.type === 'jt:event' ? 'event' : 'command')
  )
    return undefined
  // Um comando só vira bloco dentro da área dele (ver `currentTrainingArea`).
  const area = currentTrainingArea()
  if (area === null || (entry.area ?? 'rule') !== area) return tools.raw(node)
  const block = callToBlock(node, entry, tools)
  if (!block) return undefined
  if (node.type === 'jt:event') {
    const first = chain(tools.statements(node.body ?? []))
    if (first) block.inputs = { ...block.inputs, BODY: { block: first } }
  }
  return block
}

export function trainingExpressionToBlock(
  node: JSExpr,
  tools: Pick<TrainingWorkspaceTools, 'expression' | 'statements'>,
): SerializedBlocklyBlock | undefined {
  if (!isTrainingExpression(node)) return undefined
  const entry = trainingMethod(node.method)
  if (!entry || !validTrainingArgs(node.method, node.args, 'value')) return undefined
  return callToBlock(node, entry, tools)
}

// ---------------------------------------------------------------- código → IR (Ponte)

export interface TrainingParserTools {
  toExpr: (node: unknown) => JSExpr | null
  isSimpleValue: (expr: JSExpr | null) => expr is JSExpr
  isInlineFunction: (node: unknown) => boolean
  bodyOfFn: (node: unknown) => JSStatement[]
}

interface CallNode {
  type?: string
  callee?: {
    type?: string
    computed?: boolean
    object?: { type?: string; name?: string }
    property?: { type?: string; name?: string }
  }
  arguments?: unknown[]
}

function asTrainingCall(node: unknown): { method: string; args: unknown[] } | null {
  const call = node as CallNode | null
  if (call?.type !== 'CallExpression') return null
  const callee = call.callee
  if (callee?.type !== 'MemberExpression' || callee.computed) return null
  if (callee.object?.type !== 'Identifier' || callee.object.name !== TRAINING_GLOBAL) return null
  if (callee.property?.type !== 'Identifier' || !callee.property.name) return null
  return { method: callee.property.name, args: call.arguments ?? [] }
}

function fnParamCount(fn: unknown): number {
  return (fn as { params?: unknown[] }).params?.length ?? -1
}

function readGame(args: unknown[], tools: TrainingParserTools): TrainingGame | null {
  const object = args[0] as { type?: string; properties?: unknown[] } | undefined
  if (args.length !== 1 || object?.type !== 'ObjectExpression') return null
  const bodies = new Map<string, JSStatement[]>()
  for (const property of object.properties ?? []) {
    const prop = property as {
      type?: string
      computed?: boolean
      key?: { type?: string; name?: string }
      value?: unknown
    }
    if (prop.type !== 'ObjectProperty' || prop.computed || prop.key?.type !== 'Identifier')
      return null
    const name = prop.key.name ?? ''
    if (!GAME_PARTS.some(([, part]) => part === name) || bodies.has(name)) return null
    if (!tools.isInlineFunction(prop.value) || fnParamCount(prop.value) !== 0) return null
    bodies.set(name, tools.bodyOfFn(prop.value))
  }
  return {
    type: 'jt:game',
    jtLook: bodies.get('visual') ?? [],
    jtRule: bodies.get('regra') ?? [],
    jtRounds: bodies.get('rodadas') ?? [],
  }
}

function readCall(
  entry: TrainingMethod,
  nodes: readonly unknown[],
  tools: TrainingParserTools,
): JSExpr[] | null {
  if (entry.method === 'cena') {
    if (nodes.length === 3) {
      const options = nodes[2] as {
        type?: string
        properties?: Array<{
          type: string
          computed?: boolean
          key?: { type: string; name: string }
          value?: { type: string; value: string }
        }>
      }
      if (options?.type !== 'ObjectExpression') return null
      const fields = new Map<string, string>()
      for (const prop of options.properties ?? []) {
        if (
          prop.type !== 'ObjectProperty' ||
          prop.computed ||
          prop.key?.type !== 'Identifier' ||
          prop.value?.type !== 'StringLiteral'
        )
          return null
        const key = prop.key.name
        if ((key !== 'cara' && key !== 'junto') || fields.has(key)) return null
        fields.set(key, prop.value.value)
      }
      const base = readCall(entry, nodes.slice(0, 2), tools)
      if (!base) return null
      const face = fields.get('cara') ?? 'auto',
        companion = fields.get('junto') ?? 'auto'
      return face === 'auto' && companion === 'auto'
        ? base
        : [...base, literal(face), literal(companion)]
    }
    if (nodes.length !== 2) return null
  } else if (nodes.length !== entry.args.length) return null
  const args: JSExpr[] = []
  for (const node of nodes) {
    const joined = asTrainingCall(node)
    if (joined?.method === 'juntar') {
      const parts: JSExpr[] = []
      for (const part of joined.args) {
        const value = tools.toExpr(part)
        if (!tools.isSimpleValue(value)) return null
        parts.push(value)
      }
      args.push({ type: 'concat', parts })
      continue
    }
    const expr = tools.toExpr(node)
    if (!tools.isSimpleValue(expr)) return null
    args.push(expr)
  }
  return args
}

/** `SZTreino.metodo(...)` em posição de comando; undefined quando não é da extensão. */
export function trainingCallToIR(
  node: unknown,
  tools: TrainingParserTools,
): TrainingStatement | null | undefined {
  const call = asTrainingCall(node)
  if (!call) return undefined
  if (call.method === 'jogo') return readGame(call.args, tools)
  const entry = trainingMethod(call.method)
  if (!entry || entry.value) return null
  if (entry.event) {
    const fn = call.args[call.args.length - 1]
    if (!tools.isInlineFunction(fn) || fnParamCount(fn) !== 0) return null
    const args = readCall(entry, call.args.slice(0, -1), tools)
    if (!args || !validTrainingArgs(entry.method, args, 'event')) return null
    return { type: 'jt:event', method: entry.method, args, body: tools.bodyOfFn(fn) }
  }
  const args = readCall(entry, call.args, tools)
  if (!args || !validTrainingArgs(entry.method, args, 'command')) return null
  return { type: 'jt:command', method: entry.method, args }
}

/** `SZTreino.metodo(...)` em posição de valor. */
export function trainingExpressionCallToIR(
  node: unknown,
  tools: Pick<TrainingParserTools, 'toExpr' | 'isSimpleValue'>,
): TrainingExpression | undefined {
  const call = asTrainingCall(node)
  if (!call) return undefined
  const entry = trainingMethod(call.method)
  if (!entry?.value) return undefined
  const args = readCall(entry, call.args, tools as TrainingParserTools)
  if (!args || !validTrainingArgs(entry.method, args, 'value')) return undefined
  return { type: 'jt:value', method: entry.method, args }
}
