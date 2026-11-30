import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { RightsIntervalSchema } from './hosting-policy'

export const HostingSourceSchema = z.strictObject({
  kind: z.enum(['purchase', 'subscription', 'manual', 'institution-license']),
  id: z
    .string()
    .min(1)
    .max(160)
    .refine(
      (value) => !/[\p{Cc}\p{Cs}]/u.test(value),
      'A identidade da fonte precisa ter texto válido e sem caracteres de controle.',
    ),
})
export type HostingSource = z.infer<typeof HostingSourceSchema>

/** The fixed kind has no separator; the opaque ID is retained exactly, so kinds cannot collide. */
export function hostingSourceIntervalId(source: HostingSource): string {
  const parsed = HostingSourceSchema.parse(source)
  return intervalId(parsed)
}
const intervalId = (source: HostingSource) => `${source.kind}:${source.id}`

/**
 * Complete normalized Members source snapshot, including zero intervals. Its transactional source
 * head owns sourceVersion; raw Payments/audit versions remain separate evidence dependencies.
 */
export const HostingSourceChangeSchema = z
  .strictObject({
    version: z.literal(1),
    eventId: IdentityUuidSchema,
    source: HostingSourceSchema,
    sourceVersion: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    effectiveAt: z.iso
      .datetime({ offset: true })
      .refine((value) => {
        const year = new Date(value).getUTCFullYear()
        return year >= 100 && year <= 9999
      })
      .transform((value) => new Date(value).toISOString()),
    intervals: z.array(RightsIntervalSchema).max(4096),
  })
  .superRefine((value, ctx) => {
    // Refinement failures can be non-aborting. Do not call a throwing parser from safeParse.
    const sourceId = intervalId(value.source)
    for (const [index, interval] of value.intervals.entries()) {
      if (interval.sourceId !== sourceId || interval.sourceVersion !== value.sourceVersion)
        ctx.addIssue({
          code: 'custom',
          path: ['intervals', index],
          message: 'O intervalo precisa pertencer à mesma fonte e versão do snapshot.',
        })
      if (!interval.benefits.singlePlayer && !interval.benefits.multiplayer)
        ctx.addIssue({
          code: 'custom',
          path: ['intervals', index, 'benefits'],
          message: 'Uma fonte sem benefícios usa um snapshot sem intervalos.',
        })
    }
  })
export type HostingSourceChange = z.infer<typeof HostingSourceChangeSchema>
