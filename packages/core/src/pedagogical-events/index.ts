import { z } from 'zod'
import { sha256Hex } from '../security/sha256'
/** Operational content criteria. These facts never establish learning or autonomy. */
export const PEDAGOGICAL_CONTENT_CRITERIA_VERSION = 1
export const PedagogicalVerifiedContentSchema = z.strictObject({
  version: z.literal(1),
  gzipSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  jsonSha256: z.string().regex(/^[a-f0-9]{64}$/),
  semanticSha256: z.string().regex(/^[a-f0-9]{64}$/),
  hasContent: z.boolean().nullable(),
  extensionVersions: z
    .array(z.strictObject({ id: z.string().min(1).max(120), version: z.string().min(1).max(120) }))
    .max(64)
    .optional(),
})
export type PedagogicalVerifiedContent = z.infer<typeof PedagogicalVerifiedContentSchema>
export function pensaHasContent(document: {
  nodes: readonly {
    kind: string
    text: string
    strokes: readonly unknown[]
    image: string | null
  }[]
}) {
  return document.nodes.some((node) =>
    node.kind === 'drawing'
      ? node.strokes.length > 0
      : node.kind === 'image'
        ? node.image !== null
        : node.kind === 'text' && node.text.trim().length > 0,
  )
}
/** Metadata for old facts remains unknown. Current snapshots never reclassify past events. */
export function eventBands(
  snapshot: { computedOn: string; band: string | null; ageBand: string | null } | undefined,
  day: string,
  adult: boolean,
) {
  if (adult)
    return { effectiveBand: 'realizador' as const, chronologicalBand: 'realizador' as const }
  if (!snapshot || snapshot.computedOn !== day)
    return { effectiveBand: null, chronologicalBand: null }
  return { effectiveBand: snapshot.band, chronologicalBand: snapshot.ageBand }
}

/** Stable across backfill/native capture; no session, clock or mutable metadata in the key. */
export function pedagogicalCreationEventKey(input: {
  subjectKind: 'adult_account' | 'learner_profile'
  subjectId: string
  generation: string
  tool: 'pensa' | 'molda' | 'studio' | 'pinta'
  itemId: string
  revision: number
}) {
  const item = input.tool === 'pensa' ? input.itemId.toLowerCase() : input.itemId
  return sha256Hex(
    new TextEncoder().encode(
      [
        'pedagogical-save-v1',
        input.subjectKind,
        input.subjectId.toLowerCase(),
        input.generation,
        input.tool,
        item,
        String(input.revision),
      ].join('\n'),
    ),
  )
}
