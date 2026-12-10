import { z } from 'zod'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import { IdentityUuidSchema } from '../identity'

/** Structured commercial benefit, not a grant inferred from price, product name or course type. */
export const StudioHostingBenefitsSchema = z.strictObject({
  version: z.literal(1),
  singlePlayer: z.boolean(),
  multiplayer: z.boolean(),
})
export type StudioHostingBenefits = z.infer<typeof StudioHostingBenefitsSchema>

export const LegacyHostingBenefitsMapSchema = z
  .strictObject({
    version: z.literal(1),
    revision: z.number().int().positive().max(2147483647),
    decisionRef: z.string().min(1).max(200),
    entries: z
      .array(
        z.strictObject({
          productId: IdentityUuidSchema,
          contractHash: z.string().regex(/^[a-f0-9]{64}$/),
          benefits: StudioHostingBenefitsSchema,
        }),
      )
      .max(4096),
  })
  .superRefine((map, ctx) => {
    const known = new Set<string>()
    for (const [index, entry] of map.entries.entries()) {
      const key = JSON.stringify([entry.productId, entry.contractHash])
      if (known.has(key))
        ctx.addIssue({
          code: 'custom',
          path: ['entries', index],
          message: 'Contrato legado repetido no mapa.',
        })
      known.add(key)
    }
  })
export type LegacyHostingBenefitsMap = z.infer<typeof LegacyHostingBenefitsMapSchema>

/** Exact historical JSON, including its dates. No guessed equivalence by label or SKU. */
export async function legacyHostingSnapshotHash(snapshot: unknown): Promise<string | null> {
  const parsed = z.record(z.string(), z.json()).safeParse(snapshot)
  if (!parsed.success || !IdentityUuidSchema.safeParse(parsed.data.productId).success) return null
  const canonical = canonicalJson({ version: 1, snapshot: parsed.data })
  if (new TextEncoder().encode(canonical).byteLength > 128 * 1024) return null
  return sha256Hex(canonical)
}

const benefitSelection = z.strictObject({
  id: IdentityUuidSchema,
  benefits: StudioHostingBenefitsSchema,
})
export const HostingBenefitsPlanSelectionSchema = z
  .strictObject({
    version: z.literal(1),
    selectionRef: z.string().min(1).max(200),
    offers: z.array(benefitSelection).max(256),
    institutionEntitlements: z.array(benefitSelection).max(256),
  })
  .superRefine((value, ctx) => {
    if (value.offers.length + value.institutionEntitlements.length === 0)
      ctx.addIssue({
        code: 'custom',
        message: 'Selecione ao menos uma oferta ou concessão institucional.',
      })
    for (const key of ['offers', 'institutionEntitlements'] as const)
      if (new Set(value[key].map((item) => item.id)).size !== value[key].length)
        ctx.addIssue({ code: 'custom', path: [key], message: 'Seleção repetida.' })
  })
export type HostingBenefitsPlanSelection = z.infer<typeof HostingBenefitsPlanSelectionSchema>
export type HostingBenefitsResolution =
  | {
      status: 'resolved'
      benefits: StudioHostingBenefits
      source: 'snapshot'
      mapVersion: null
    }
  | {
      status: 'resolved'
      benefits: StudioHostingBenefits
      source: 'approved-legacy-map'
      mapVersion: 1
      mapRevision: number
      decisionRef: string
    }
  | { status: 'unresolved'; reason: 'missing-benefits' | 'invalid-benefits' | 'invalid-legacy-map' }

export function resolveStudioHostingBenefits(input: {
  recorded: unknown
  productId: string
  contractHash: string
  legacyMap?: unknown
}): HostingBenefitsResolution {
  if (input.recorded !== undefined) {
    const explicit = StudioHostingBenefitsSchema.safeParse(input.recorded)
    return explicit.success
      ? { status: 'resolved', benefits: explicit.data, source: 'snapshot', mapVersion: null }
      : { status: 'unresolved', reason: 'invalid-benefits' }
  }
  if (input.legacyMap === undefined) return { status: 'unresolved', reason: 'missing-benefits' }
  const map = LegacyHostingBenefitsMapSchema.safeParse(input.legacyMap)
  if (!map.success) return { status: 'unresolved', reason: 'invalid-legacy-map' }
  const match = map.data.entries.find(
    (entry) => entry.productId === input.productId && entry.contractHash === input.contractHash,
  )
  return match
    ? {
        status: 'resolved',
        benefits: match.benefits,
        source: 'approved-legacy-map',
        mapVersion: 1,
        mapRevision: map.data.revision,
        decisionRef: map.data.decisionRef,
      }
    : { status: 'unresolved', reason: 'missing-benefits' }
}
