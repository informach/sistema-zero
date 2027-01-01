import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
/** A demonstração aberta: o conteúdo da criança da variante e a revisão salva de cada etapa. */
export const ActivityDemoCapabilitiesSchema = z.strictObject({
  state: z.enum(['active', 'continuity', 'expired', 'legacy_unqualified', 'security']),
  canEdit: z.boolean(),
  canExecute: z.boolean(),
  canRead: z.boolean(),
  canExport: z.boolean(),
  editUntil: InstantSchema.nullable(),
  readUntil: InstantSchema.nullable(),
  lastCoverageEnd: InstantSchema.nullable(),
  retentionEligibleAt: InstantSchema.nullable(),
  noticeState: z.enum(['not_required', 'not_notified', 'notified']),
  noticeDeliveredAt: InstantSchema.nullable(),
  cleanupNotBefore: InstantSchema.nullable(),
})
export type ActivityDemoCapabilities = z.infer<typeof ActivityDemoCapabilitiesSchema>

export function guardianDemoFor<T extends z.ZodType>(content: T) {
  return z.strictObject({
    demoId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    activityId: IdentityUuidSchema,
    revisionId: IdentityUuidSchema,
    variantId: IdentityUuidSchema,
    /** A revisão deixou de ser a vigente (substituída ou retirada sem bloqueio): segue, com aviso. */
    revisionCurrent: z.boolean(),
    capabilities: ActivityDemoCapabilitiesSchema,
    content,
    steps: z
      .array(
        z.strictObject({
          stepId: IdentityUuidSchema,
          kind: z.enum(['project', 'playtest', 'reflection', 'interactive']),
          /** Etapa de projeto (a própria) ou a jogada (`playtest`); `null` na reflexão. */
          projectStepId: IdentityUuidSchema.nullable(),
          latestRevision: z.number().int().min(0),
        }),
      )
      .max(64),
  })
}
