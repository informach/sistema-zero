import { copyStudioProjectJson, StudioProjectJsonError } from '../studio/project-json'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'

const wireTextEncoder = new TextEncoder()

export interface RuleWireSchema {
  $ref?: string
  type?: 'object' | 'array' | 'number' | 'integer' | 'string' | 'boolean' | 'null'
  const?: string | number | boolean | null
  enum?: readonly (string | number | boolean | null)[]
  anyOf?: readonly RuleWireSchema[]
  properties?: Readonly<Record<string, RuleWireSchema>>
  required?: readonly string[]
  additionalProperties?: false
  items?: RuleWireSchema
  minItems?: number
  maxItems?: number
  minLength?: number
  maxLength?: number
  minimum?: number
  maximum?: number
  pattern?: string
}
export interface RuleShapeIssue {
  path: string
  reason: 'shape' | 'budget' | 'json'
}
export type RuleShapeResult<T> = { ok: true; value: T } | { ok: false; issue: RuleShapeIssue }
export interface RuleShapeContext {
  issue: RuleShapeIssue | null
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function copyRuleWireJson(input: unknown, bytes: number): RuleShapeResult<unknown> {
  try {
    const value = copyStudioProjectJson(input, {
      nodes:
        bytes === limits.maxCheckpointBytes ? limits.maxStateJsonNodes : limits.maxRulesJsonNodes,
      textChars: bytes,
      depth: limits.maxRulesJsonDepth,
    })
    // Os registros da publicação são JSON estrito, sem metadados ocultos ou símbolos.
    const pending: unknown[] = [input]
    const seen = new Set<object>()
    while (pending.length) {
      const item = pending.pop()
      if (!item || typeof item !== 'object' || seen.has(item)) continue
      seen.add(item)
      const keys = Object.keys(item)
      if (
        Object.getOwnPropertySymbols(item).length ||
        Object.getOwnPropertyNames(item).length !== keys.length + (Array.isArray(item) ? 1 : 0)
      )
        return { ok: false, issue: { path: '$', reason: 'json' } }
      for (const key of keys) {
        const descriptor = Object.getOwnPropertyDescriptor(item, key)
        if (!descriptor || !('value' in descriptor))
          return { ok: false, issue: { path: '$', reason: 'json' } }
        pending.push(descriptor.value)
      }
    }
    // A cópia expande aliases. Todo número reserva 24 bytes, independentemente do host.
    function wireSize(item: unknown): number {
      if (typeof item === 'number') return 24
      if (typeof item === 'string') return wireTextEncoder.encode(JSON.stringify(item)).length
      if (typeof item === 'boolean') return item ? 4 : 5
      if (item === null) return 4
      if (Array.isArray(item))
        return 2 + Math.max(0, item.length - 1) + item.reduce((n, child) => n + wireSize(child), 0)
      if (isRecord(item)) {
        const entries = Object.entries(item)
        return (
          2 +
          Math.max(0, entries.length - 1) +
          entries.reduce((n, [key, child]) => n + wireSize(key) + 1 + wireSize(child), 0)
        )
      }
      return bytes + 1 // Undefined não pertence ao contrato JSON de regras.
    }
    if (wireSize(value) > bytes) return { ok: false, issue: { path: '$', reason: 'budget' } }
    return { ok: true, value }
  } catch (error) {
    if (!(error instanceof StudioProjectJsonError)) throw error
    return {
      ok: false,
      issue: { path: '$', reason: error.code === 'json-budget' ? 'budget' : 'json' },
    }
  }
}

/** Interpretador do subconjunto fechado de JSON Schema qualificado pelo gerador. Sem eval. */
export function inspectRuleWireShape(
  definitions: Readonly<Record<string, RuleWireSchema>>,
  name: string,
  value: unknown,
): RuleShapeIssue | null {
  const fail = (path: string): RuleShapeIssue => ({ path, reason: 'shape' })
  function check(schema: RuleWireSchema, item: unknown, path: string): RuleShapeIssue | null {
    if (schema.$ref) {
      const target = definitions[schema.$ref.slice(8)]
      if (!target) throw new Error('Referência inválida no schema gerado.')
      return check(target, item, path)
    }
    if (Object.hasOwn(schema, 'const')) return item === schema.const ? null : fail(path)
    if (schema.enum) return schema.enum.some((entry) => entry === item) ? null : fail(path)
    if (schema.anyOf) {
      let best: RuleShapeIssue | null = null
      for (const branch of schema.anyOf) {
        const issue = check(branch, item, path)
        if (!issue) return null
        if (!best || issue.path.length > best.path.length) best = issue
      }
      return best ?? fail(path)
    }
    switch (schema.type) {
      case 'null':
        return item === null ? null : fail(path)
      case 'boolean':
        return typeof item === 'boolean' ? null : fail(path)
      case 'number':
      case 'integer':
        return typeof item === 'number' &&
          Number.isFinite(item) &&
          (schema.type !== 'integer' || Number.isInteger(item)) &&
          (schema.minimum === undefined || item >= schema.minimum) &&
          (schema.maximum === undefined || item <= schema.maximum)
          ? null
          : fail(path)
      case 'string': {
        if (typeof item !== 'string') return fail(path)
        const chars = [...item]
        if (
          chars.some((char) => {
            const code = char.codePointAt(0)
            return code !== undefined && code >= 0xd800 && code <= 0xdfff
          })
        )
          return fail(path)
        if (
          (schema.minLength !== undefined && chars.length < schema.minLength) ||
          (schema.maxLength !== undefined && chars.length > schema.maxLength)
        )
          return fail(path)
        if (schema.pattern && new RegExp(schema.pattern, 'u').exec(item)?.[0] !== item)
          return fail(path)
        return null
      }
      case 'array':
        if (
          !Array.isArray(item) ||
          !schema.items ||
          (schema.minItems !== undefined && item.length < schema.minItems) ||
          (schema.maxItems !== undefined && item.length > schema.maxItems)
        )
          return fail(path)
        for (const [i, child] of item.entries()) {
          const issue = check(schema.items, child, `${path}[${i}]`)
          if (issue) return issue
        }
        return null
      case 'object': {
        if (!isRecord(item) || !schema.properties || !schema.required) return fail(path)
        const data: Record<string, unknown> = item
        // Discriminantes são conferidos primeiro: uma união recursiva não reexamina corpos de outros tipos.
        const entries = Object.entries(schema.properties)
        for (const [key, childSchema] of entries)
          if (Object.hasOwn(childSchema, 'const') && data[key] !== childSchema.const)
            return fail(`${path}.${key}`)
        if (Object.keys(data).length !== schema.required.length) return fail(path)
        for (const [key, childSchema] of entries) {
          if (!Object.hasOwn(data, key)) return fail(`${path}.${key}`)
          const issue = check(childSchema, data[key], `${path}.${key}`)
          if (issue) return issue
        }
        return null
      }
      default:
        throw new Error('Forma inválida no schema gerado.')
    }
  }
  const schema = definitions[name]
  if (!schema) throw new Error('Raiz inválida no schema gerado.')
  return check(schema, value, '$')
}
