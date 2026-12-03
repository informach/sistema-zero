import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { CREATION_STORAGE_TOOLS } from './storage-keys'

export const CREATION_HISTORY_SOURCES = [
  'creations',
  'inventoryFloors',
  'studioHeads',
  'studioObjects',
  'pintaUnits',
  'pintaObjects',
] as const
const sourceRef = z
  .string()
  .refine(
    (value) =>
      [...value].length <= 64 &&
      !value.includes('\0') &&
      new TextDecoder().decode(new TextEncoder().encode(value)) === value,
    'Referência física inválida.',
  )

/** Chave física histórica. Só UUID de identidade/unidade é normalizado; itemId é opaco. */
export const CreationHistoryKeySchema = z
  .strictObject({
    userId: IdentityUuidSchema,
    physicalAudience: z.enum(['adult', 'kids']),
    scope: z.enum(['item', 'inventory', 'causal_unit']),
    tool: z.enum(CREATION_STORAGE_TOOLS),
    scopeRef: sourceRef,
  })
  .superRefine((key, ctx) => {
    if (
      (key.scope === 'inventory' && key.scopeRef !== '') ||
      (key.scope === 'item' && key.scopeRef === '') ||
      (key.scope === 'causal_unit' &&
        (key.tool !== 'pinta' || !IdentityUuidSchema.safeParse(key.scopeRef).success))
    )
      ctx.addIssue({ code: 'custom', message: 'Escopo físico incompatível com a referência.' })
  })
  .transform((key) => {
    const unit = key.scope === 'causal_unit' ? IdentityUuidSchema.safeParse(key.scopeRef) : null
    return unit?.success ? { ...key, scopeRef: unit.data } : key
  })
  .readonly()
export type CreationHistoryKey = z.infer<typeof CreationHistoryKeySchema>

export function creationHistoryKeyText(input: unknown) {
  return JSON.stringify(CreationHistoryKeySchema.parse(input))
}
/** Mesma ordem UTF8/C do PostgreSQL, inclusive itemId histórico fora de ASCII. */
export function compareCreationHistoryKeys(left: CreationHistoryKey, right: CreationHistoryKey) {
  const a = [left.userId, left.physicalAudience, left.tool, left.scope, left.scopeRef],
    b = [right.userId, right.physicalAudience, right.tool, right.scope, right.scopeRef]
  for (let column = 0; column < a.length; column++) {
    const aa = new TextEncoder().encode(a[column]),
      bb = new TextEncoder().encode(b[column])
    for (let index = 0; index < Math.max(aa.length, bb.length); index++) {
      const x = aa[index],
        y = bb[index]
      if (x === undefined) return -1
      if (y === undefined) return 1
      if (x !== y) return x < y ? -1 : 1
    }
  }
  return 0
}
