import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { HubSubjectSnapshotSchema } from '../hub-moderation-delivery'
import { IdentityUuidSchema } from '../identity'
import {
  FAMILY_SHOWCASE_ROSTER_ADULTS_MAX,
  FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX,
} from './family-showcase'

export const FAMILY_SHOWCASE_ROSTER_V2_PATH = '/auth/internal/family-showcase-roster/v2'
const WindowSchema = z
  .strictObject({
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    sessionExpiresAt: InstantSchema,
  })
  .superRefine((v, c) => {
    const start = Date.parse(v.checkedAt),
      end = Date.parse(v.validUntil)
    if (!(end > start && end <= start + 2000 && end <= Date.parse(v.sessionExpiresAt)))
      c.addIssue({ code: 'custom', message: 'Janela original inválida.' })
  })
export const FamilyShowcaseRosterV2RequestSchema = z
  .strictObject({
    purpose: z.literal('family_showcase_roster_v2'),
    operationId: IdentityUuidSchema,
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }),
    window: WindowSchema,
  })
  .readonly()
export type FamilyShowcaseRosterV2Request = z.infer<typeof FamilyShowcaseRosterV2RequestSchema>
const SubjectsSchema = z
  .array(HubSubjectSnapshotSchema)
  .min(1)
  .max(FAMILY_SHOWCASE_ROSTER_ADULTS_MAX + FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX)
  .readonly()
  .superRefine((subjects, c) => {
    if (
      new Set(subjects.map((s) => `${s.subjectKind}:${s.subjectId}`)).size !== subjects.length ||
      subjects.filter((s) => s.subjectKind === 'adult_account').length >
        FAMILY_SHOWCASE_ROSTER_ADULTS_MAX ||
      subjects.filter((s) => s.subjectKind === 'learner_profile').length >
        FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX
    )
      c.addIssue({ code: 'custom', message: 'Roster incompleto ou duplicado.' })
  })
const PayloadSchema = z
  .strictObject({
    source: z.literal('auth-family-showcase-roster-v2'),
    request: FamilyShowcaseRosterV2RequestSchema,
    decision: z.discriminatedUnion('state', [
      z.strictObject({ state: z.literal('denied') }),
      z.strictObject({ state: z.literal('resolved'), subjects: SubjectsSchema }),
    ]),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((v, c) => {
    const start = Date.parse(v.checkedAt),
      end = Date.parse(v.validUntil)
    if (
      start < Date.parse(v.request.window.checkedAt) ||
      !(end > start && end <= start + 2000 && end <= Date.parse(v.request.window.validUntil))
    )
      c.addIssue({ code: 'custom', message: 'Prazo da fonte inválido.' })
    if (
      v.decision.state === 'resolved' &&
      !v.decision.subjects.some(
        (s) => s.subjectKind === 'adult_account' && s.subjectId === v.request.actor.userId,
      )
    )
      c.addIssue({ code: 'custom', message: 'Ator ausente do roster.' })
  })
export const FamilyShowcaseRosterV2Schema = PayloadSchema.safeExtend({
  snapshotHash: Sha256Schema,
}).readonly()
export type FamilyShowcaseRosterV2 = z.infer<typeof FamilyShowcaseRosterV2Schema>
/** Hash de correlação; só o transporte privado autenticado atesta a origem. */
export function canonicalFamilyShowcaseRosterV2(input: unknown): string {
  const { snapshotHash, ...payload } = z
    .looseObject({ snapshotHash: z.unknown().optional() })
    .parse(input)
  void snapshotHash
  return JSON.stringify(PayloadSchema.parse(payload))
}
