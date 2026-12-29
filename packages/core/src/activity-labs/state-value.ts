import { z } from 'zod'
import { getActivityLabClient } from './client/registry'
import type { ToolLaunch, ToolState } from './types'

export const ACTIVITY_LAB_TOOL_STATE_BYTES_MAX = 32_000

/** JSON finito e pequeno antes de entregar qualquer valor ao parser concreto da ferramenta. */
function boundedRecord(value: unknown): value is ToolState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  let entries = 0
  const seen = new Set<object>()
  const inspect = (item: unknown, depth: number): boolean => {
    if (++entries > 4_000 || depth > 12) return false
    if (item === null || typeof item === 'boolean') return true
    if (typeof item === 'string') return item.length <= 4_000
    if (typeof item === 'number') return Number.isFinite(item)
    if (typeof item !== 'object' || seen.has(item)) return false
    seen.add(item)
    if (Array.isArray(item))
      return item.length <= 1_300 && item.every((child) => inspect(child, depth + 1))
    if (Object.getPrototypeOf(item) !== Object.prototype && Object.getPrototypeOf(item) !== null)
      return false
    return Object.entries(item).every(
      ([key, child]) =>
        key.length <= 80 &&
        !['__proto__', 'constructor', 'prototype'].includes(key) &&
        inspect(child, depth + 1),
    )
  }
  return (
    inspect(value, 0) &&
    new TextEncoder().encode(JSON.stringify(value)).byteLength <= ACTIVITY_LAB_TOOL_STATE_BYTES_MAX
  )
}

export const ActivityLabToolStateSchema = z.custom<ToolState>(boundedRecord, {
  message: 'A montagem precisa conter somente dados válidos e respeitar os limites do laboratório.',
})

function hasOnlyParsedFields(raw: unknown, parsed: unknown): boolean {
  if (Array.isArray(raw))
    return (
      Array.isArray(parsed) &&
      raw.length === parsed.length &&
      raw.every((entry, index) => hasOnlyParsedFields(entry, parsed[index]))
    )
  if (raw && typeof raw === 'object') {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false
    return Object.entries(raw).every(
      ([key, value]) =>
        Object.hasOwn(parsed, key) &&
        hasOnlyParsedFields(value, (parsed as Record<string, unknown>)[key]),
    )
  }
  return true
}

/** O parser específico também recusa estado de outro modo e propriedades extras em objetos internos. */
export function parseActivityLabToolState(launch: ToolLaunch, raw: unknown): ToolState {
  const bounded = ActivityLabToolStateSchema.parse(raw)
  const parsed = getActivityLabClient(launch.family).parse(launch, bounded)
  if (!hasOnlyParsedFields(bounded, parsed))
    throw new Error('A montagem contém campos que não pertencem a este laboratório.')
  return ActivityLabToolStateSchema.parse(parsed)
}
