import { z } from 'zod'
import { canonicalJson } from '../creations/content-fingerprint'
import { IdentityUuidSchema } from '../identity'
import { LearningSubjectSchema } from '../learning-identity/learning-subject'
import {
  type ExecutionDecision,
  RightsIntervalSchema,
  resolveTemporalHostingRights,
} from './hosting-policy'
import { type PublicationBindingV2, PublicationBindingV2Schema } from './publication-binding-v2'

const instant = z.iso.datetime({ offset: true }).transform((value) => new Date(value).toISOString())
const generation = z.iso.datetime({ precision: 6 })
const interval = RightsIntervalSchema.safeExtend({
  author: LearningSubjectSchema,
  subjectGenerationCreatedAt: generation,
  publicationId: IdentityUuidSchema,
})
export const NativeHostingRightsInputSchema = z
  .strictObject({
    now: instant,
    binding: PublicationBindingV2Schema,
    subjectGenerationCreatedAt: generation,
    intervals: z.array(interval).max(4096),
    policyVersion: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    rightsEpoch: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    proof: z.strictObject({ checkedAt: instant, validUntil: instant }),
  })
  .superRefine((input, ctx) => {
    const now = Date.parse(input.now),
      checked = Date.parse(input.proof.checkedAt),
      end = Date.parse(input.proof.validUntil)
    if (checked > now || now >= end || end - checked > 2000 || end <= checked)
      ctx.addIssue({
        code: 'custom',
        path: ['proof'],
        message: 'A janela original de conferência não está vigente.',
      })
    const author = canonicalJson(input.binding.author)
    for (const [index, interval] of input.intervals.entries()) {
      if (
        canonicalJson(interval.author) !== author ||
        interval.subjectGenerationCreatedAt !== input.subjectGenerationCreatedAt ||
        interval.publicationId !== input.binding.publicationId
      )
        ctx.addIssue({
          code: 'custom',
          path: ['intervals', index],
          message: 'Intervalo de outro sujeito, geração ou publicação.',
        })
    }
  })
export type NativeHostingRightsInput = z.input<typeof NativeHostingRightsInputSchema>

/**
 * Pure calculation over already verified, publication-scoped source facts. Parsing is not a
 * licence or an authority. Callers must qualify current sources before invoking this boundary.
 * Neither a creator nor a payer is substituted for the native author.
 */
export function resolveNativeHostingRights(raw: unknown): {
  individual: ExecutionDecision<PublicationBindingV2>
  multiplayer: ExecutionDecision<PublicationBindingV2>
} {
  if (
    raw &&
    typeof raw === 'object' &&
    'intervals' in raw &&
    Array.isArray(raw.intervals) &&
    raw.intervals.length > 4096
  )
    throw new RangeError('Intervalos acima do limite da política.')
  const input = NativeHostingRightsInputSchema.parse(raw)
  const intervals = input.intervals.map(
    ({
      author: _author,
      subjectGenerationCreatedAt: _generation,
      publicationId: _publication,
      ...period
    }) => period,
  )
  const decisions = resolveTemporalHostingRights(
    { ...input, intervals, legacyGraceEnd: null },
    input.binding,
  )
  for (const decision of [decisions.individual, decisions.multiplayer])
    if (Date.parse(decision.recheckAt) > Date.parse(input.proof.validUntil))
      decision.recheckAt = input.proof.validUntil
  return decisions
}
