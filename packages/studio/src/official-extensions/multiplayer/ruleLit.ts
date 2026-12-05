import {
  MULTIPLAYER_OPERATIONS,
  type MultiplayerOperationName,
} from '@sistemazero/core/multiplayer/compiler-contract'
import { z } from 'zod'
import type { JSExpr } from '../../ir/schema'

/**
 * Valor ESTÁTICO de uma regra Multiplayer, como o compilador da MP-08 o aceita: literais,
 * listas, objetos e builders `mp.rules.<op>(…)`. Tudo o que não tem forma estrutural (uma
 * constante do nível principal, `-x`, `as`, um template) vira `code`, guardado palavra por
 * palavra: a ida e volta nunca reescreve o que não entende.
 *
 * ⚠️ Os nós usam `t`, não `type`, e nenhuma chave de corpo (`body`, `then`…): os percursos
 * genéricos da IR do Estúdio procuram `type` e essas chaves, e a regra NÃO é código local.
 * O único nó com `type` é `js`, que carrega a expressão de um bloco comum colocado dentro da
 * regra (o compilador decide se ela vale; os percursos podem enxergá-la normalmente).
 */
export type RuleLit =
  | { t: 'str'; v: string }
  | { t: 'num'; v: number }
  | { t: 'bool'; v: boolean }
  | { t: 'null' }
  | { t: 'arr'; items: RuleLit[] }
  | { t: 'obj'; entries: RuleEntry[] }
  | { t: 'call'; op: MultiplayerOperationName; arg: RuleLit | null }
  | { t: 'code'; code: string }
  | { t: 'js'; expr: JSExpr }

export interface RuleEntry {
  key: string
  value: RuleLit
}

/** Teto de profundidade aceito na IR (o compilador aceita 64; a regra guarda folga). */
export const RULE_LIT_MAX_DEPTH = 64

export function ruleLitSchema(expr: z.ZodType<JSExpr>): z.ZodType<RuleLit> {
  const self: z.ZodType<RuleLit> = z.lazy(() =>
    z.discriminatedUnion('t', [
      z.object({ t: z.literal('str'), v: z.string().max(4096) }),
      z.object({ t: z.literal('num'), v: z.number().finite() }),
      z.object({ t: z.literal('bool'), v: z.boolean() }),
      z.object({ t: z.literal('null') }),
      z.object({ t: z.literal('arr'), items: z.array(self).max(4096) }),
      z.object({
        t: z.literal('obj'),
        entries: z.array(z.object({ key: z.string().min(1).max(128), value: self })).max(512),
      }),
      z.object({
        t: z.literal('call'),
        op: z.enum(Object.keys(MULTIPLAYER_OPERATIONS) as [MultiplayerOperationName]),
        arg: self.nullable(),
      }),
      z.object({ t: z.literal('code'), code: z.string().min(1).max(65_536) }),
      z.object({ t: z.literal('js'), expr }),
    ]),
  ) as z.ZodType<RuleLit>
  return self
}

// ------------------------------------------------------------------ construtores

export const lit = {
  str: (v: string): RuleLit => ({ t: 'str', v }),
  num: (v: number): RuleLit => ({ t: 'num', v }),
  bool: (v: boolean): RuleLit => ({ t: 'bool', v }),
  null: (): RuleLit => ({ t: 'null' }),
  arr: (items: RuleLit[]): RuleLit => ({ t: 'arr', items }),
  obj: (entries: RuleEntry[]): RuleLit => ({ t: 'obj', entries }),
  call: (op: MultiplayerOperationName, arg: RuleLit | null): RuleLit => ({ t: 'call', op, arg }),
  code: (code: string): RuleLit => ({ t: 'code', code }),
}

export function entry(key: string, value: RuleLit): RuleEntry {
  return { key, value }
}

export function entryValue(value: RuleLit, key: string): RuleLit | undefined {
  return value.t === 'obj' ? value.entries.find((item) => item.key === key)?.value : undefined
}

/** `{kind:'literal', value: <número/booleano>}`, a forma de um valor fixo dentro da regra. */
export function literalExpression(value: RuleLit): RuleLit {
  return lit.obj([entry('kind', lit.str('literal')), entry('value', value)])
}

// ------------------------------------------------------------------ impressão

export const MP_GLOBAL = 'mp'

/** Nome do método em camelCase (o compilador aceita os dois e normaliza). */
export function camelOperation(op: string): string {
  return op.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
}

const IDENTIFIER_KEY = /^[A-Za-z_$][A-Za-z0-9_$]*$/

function printKey(key: string): string {
  return IDENTIFIER_KEY.test(key) ? key : JSON.stringify(key)
}

function printNumber(value: number): string {
  return Object.is(value, -0) ? '-0' : String(value)
}

export interface RuleLitPrintTools {
  /** Imprime uma expressão comum do Estúdio (nó `js`). */
  expression(value: JSExpr): string
}

const INLINE_LIMIT = 72

/**
 * Imprime um valor de regra de forma determinística. Objetos e listas curtos ficam numa linha;
 * os longos abrem uma linha por item, indentados a partir de `pad`. Fragmentos `code` saem
 * como foram lidos (o parser guarda o trecho sem a indentação comum).
 */
export function printRuleLit(value: RuleLit, pad: string, tools: RuleLitPrintTools): string {
  switch (value.t) {
    case 'str':
      return JSON.stringify(value.v)
    case 'num':
      return printNumber(value.v)
    case 'bool':
      return value.v ? 'true' : 'false'
    case 'null':
      return 'null'
    case 'code':
      return value.code.split('\n').join(`\n${pad}`)
    case 'js':
      return tools.expression(value.expr)
    case 'call': {
      const method = `${MP_GLOBAL}.rules.${camelOperation(value.op)}`
      return value.arg ? `${method}(${printRuleLit(value.arg, pad, tools)})` : `${method}()`
    }
    case 'arr': {
      if (value.items.length === 0) return '[]'
      const inner = `${pad}  `
      const items = value.items.map((item) => printRuleLit(item, inner, tools))
      const inline = `[${items.join(', ')}]`
      if (inline.length <= INLINE_LIMIT && !inline.includes('\n')) return inline
      return `[\n${items.map((item) => `${inner}${item},`).join('\n')}\n${pad}]`
    }
    case 'obj': {
      if (value.entries.length === 0) return '{}'
      const inner = `${pad}  `
      const items = value.entries.map(
        (item) => `${printKey(item.key)}: ${printRuleLit(item.value, inner, tools)}`,
      )
      const inline = `{ ${items.join(', ')} }`
      if (inline.length <= INLINE_LIMIT && !inline.includes('\n')) return inline
      return `{\n${items.map((item) => `${inner}${item},`).join('\n')}\n${pad}}`
    }
  }
}

// ------------------------------------------------------------------ leitura (AST do Babel)

interface AstNode {
  type?: string
  start?: number | null
  end?: number | null
  [key: string]: unknown
}

export interface RuleLitParseTools {
  /** O trecho do código-fonte de um nó, sem a indentação comum das continuações. */
  snippet(node: unknown): string
}

function asNode(value: unknown): AstNode | null {
  return value && typeof value === 'object' ? (value as AstNode) : null
}

function identifierName(node: unknown): string | null {
  const value = asNode(node)
  return value?.type === 'Identifier' && typeof value.name === 'string' ? value.name : null
}

/** `mp.rules.<metodo>` (sem computado, sem `?.`). */
export function rulesMethodName(callee: unknown): string | null {
  const member = asNode(callee)
  if (member?.type !== 'MemberExpression' || member.computed || member.optional) return null
  const object = asNode(member.object)
  if (object?.type !== 'MemberExpression' || object.computed || object.optional) return null
  if (identifierName(object.object) !== MP_GLOBAL || identifierName(object.property) !== 'rules') {
    return null
  }
  return identifierName(member.property)
}

/** `mp.<metodo>` (sem computado, sem `?.`). */
export function localMethodName(callee: unknown): string | null {
  const member = asNode(callee)
  if (member?.type !== 'MemberExpression' || member.computed || member.optional) return null
  if (identifierName(member.object) !== MP_GLOBAL) return null
  return identifierName(member.property)
}

/** Nome do catálogo (`snake_case`) a partir do método escrito; `null` se não for do catálogo. */
export function catalogOperation(method: string | null): MultiplayerOperationName | null {
  if (!method || !/^[a-z][A-Za-z0-9_]*$/.test(method)) return null
  const normalized = method.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
  return Object.hasOwn(MULTIPLAYER_OPERATIONS, normalized)
    ? (normalized as MultiplayerOperationName)
    : null
}

/** Builders que o compilador sabe baixar para a IR do kernel (expressões e efeitos). */
export function isRuleBuilder(op: MultiplayerOperationName): boolean {
  const kind = MULTIPLAYER_OPERATIONS[op]
  return kind === 'expression' || kind === 'effect'
}

function propertyKey(property: AstNode): string | null {
  if (property.computed) return null
  const key = asNode(property.key)
  if (key?.type === 'Identifier' && typeof key.name === 'string') return key.name
  if (key?.type === 'StringLiteral' && typeof key.value === 'string') return key.value
  return null
}

/**
 * Converte a AST de um argumento de regra no valor estruturado. O que a estrutura não cobre
 * vira `code` com o trecho original, nunca um valor aproximado.
 */
export function parseRuleLit(node: unknown, tools: RuleLitParseTools, depth = 0): RuleLit {
  const value = asNode(node)
  const code = (): RuleLit => lit.code(tools.snippet(node))
  if (!value || depth > RULE_LIT_MAX_DEPTH) return code()
  switch (value.type) {
    case 'StringLiteral':
      return typeof value.value === 'string' ? lit.str(value.value) : code()
    case 'NumericLiteral':
      return typeof value.value === 'number' && Number.isFinite(value.value)
        ? lit.num(value.value)
        : code()
    case 'BooleanLiteral':
      return lit.bool(value.value === true)
    case 'NullLiteral':
      return lit.null()
    case 'UnaryExpression': {
      const argument = asNode(value.argument)
      if (
        value.operator === '-' &&
        argument?.type === 'NumericLiteral' &&
        typeof argument.value === 'number' &&
        Number.isFinite(argument.value) &&
        !asNode(argument.extra)?.parenthesized
      ) {
        return lit.num(-argument.value)
      }
      return code()
    }
    case 'ArrayExpression': {
      const elements = Array.isArray(value.elements) ? value.elements : []
      if (elements.some((element) => !element || asNode(element)?.type === 'SpreadElement')) {
        return code()
      }
      return lit.arr(elements.map((element) => parseRuleLit(element, tools, depth + 1)))
    }
    case 'ObjectExpression': {
      const properties = Array.isArray(value.properties) ? value.properties : []
      const entries: RuleEntry[] = []
      const seen = new Set<string>()
      for (const candidate of properties) {
        const property = asNode(candidate)
        if (property?.type !== 'ObjectProperty' || property.shorthand) return code()
        const key = propertyKey(property)
        if (!key || seen.has(key)) return code()
        seen.add(key)
        entries.push(entry(key, parseRuleLit(property.value, tools, depth + 1)))
      }
      return lit.obj(entries)
    }
    case 'CallExpression': {
      const op = catalogOperation(rulesMethodName(value.callee))
      const args = Array.isArray(value.arguments) ? value.arguments : []
      if (!op || !isRuleBuilder(op) || args.length > 1 || value.optional) return code()
      return lit.call(op, args.length === 1 ? parseRuleLit(args[0], tools, depth + 1) : null)
    }
    default:
      return code()
  }
}

/** Remove a indentação comum das linhas de continuação (molde de `snippet` em `parsers/js.ts`). */
export function dedentSnippet(raw: string): string {
  const lines = raw.split('\n')
  if (lines.length <= 1) return raw.trim()
  let min = Number.POSITIVE_INFINITY
  for (let index = 1; index < lines.length; index += 1) {
    const line = lines[index]
    if (!line?.trim()) continue
    const indent = line.match(/^[ \t]*/)?.[0].length ?? 0
    if (indent < min) min = indent
  }
  if (!Number.isFinite(min)) min = 0
  return [
    lines[0]?.trimEnd() ?? '',
    ...lines.slice(1).map((line) => (line.trim() ? line.slice(min).trimEnd() : '')),
  ]
    .join('\n')
    .trim()
}

/** Identificadores citados por fragmentos `code` (para manter constantes no nível principal). */
export function ruleLitIdentifiers(value: RuleLit, names: Set<string>): void {
  switch (value.t) {
    case 'code':
      for (const match of value.code.matchAll(/[A-Za-z_$][A-Za-z0-9_$]*/g)) names.add(match[0])
      return
    case 'arr':
      for (const item of value.items) ruleLitIdentifiers(item, names)
      return
    case 'obj':
      for (const item of value.entries) ruleLitIdentifiers(item.value, names)
      return
    case 'call':
      if (value.arg) ruleLitIdentifiers(value.arg, names)
      return
    default:
      return
  }
}
