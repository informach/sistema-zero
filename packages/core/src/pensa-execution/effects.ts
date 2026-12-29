import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { PensaNarratableRefSchema } from '../pensa/schemas'
import { PensaSubjectSnapshotSchema } from './identity'

const id = IdentityUuidSchema
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
export const PensaCommandReferenceSchema = z
  .strictObject({
    requestId: id,
    hashVersion: z.enum(['legacy_actor_v1', 'subject_v1']),
    sha256: Sha256Schema,
  })
  .readonly()
export const PensaExecutionBaseSchema = z
  .strictObject({
    revisionId: id.nullable(),
    draftRevision: count.nullable(),
    teamRevision: count,
    executionRevision: count,
  })
  .readonly()
const funding = z.strictObject({ accountId: id, familyId: id.nullable() }).readonly()
const common = {
  version: z.literal('pensa_effect_v1'),
  id,
  projectId: id,
  author: PensaSubjectSnapshotSchema,
  recipient: PensaSubjectSnapshotSchema,
  authorizerAccountId: id,
  command: PensaCommandReferenceSchema,
  payloadSha256: Sha256Schema,
  base: PensaExecutionBaseSchema,
  policyVersion: z.literal('pensa_execution_v1'),
  resourceObservationSha256: Sha256Schema,
  acceptedAt: InstantSchema,
}
/** Shape of a server ledger record. Parsing does not prove acceptance, cost or permission. */
export const PensaAcceptedEffectSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      ...common,
      kind: z.literal('planning'),
      operationId: id,
      funding,
      budgetSha256: Sha256Schema,
    }),
    z.strictObject({
      ...common,
      kind: z.literal('help'),
      operationId: id,
      funding,
      budgetSha256: Sha256Schema,
    }),
    z.strictObject({
      ...common,
      kind: z.literal('voice'),
      narrationId: Sha256Schema,
      source: PensaNarratableRefSchema,
      sourceTextSha256: Sha256Schema,
      chars: z.number().int().min(1).max(4000),
      funding,
      voicePolicySha256: Sha256Schema,
    }),
    z.strictObject({
      ...common,
      kind: z.literal('checkpoint_copy'),
      checkpointId: id,
      manifestSha256: Sha256Schema,
    }),
    z.strictObject({
      ...common,
      kind: z.literal('restore_copy'),
      checkpointId: id,
      manifestSha256: Sha256Schema,
    }),
    z.strictObject({
      ...common,
      kind: z.literal('reward'),
      eventId: id,
      reason: z.enum(['pensa_stage_complete', 'pensa_cycle_complete']),
      xp: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
      coins: count,
    }),
    z.strictObject({
      ...common,
      kind: z.literal('cleanup'),
      manifestSha256: Sha256Schema,
      notBefore: InstantSchema,
    }),
  ])
  .superRefine((effect, ctx) => {
    if (effect.kind === 'cleanup' && Date.parse(effect.notBefore) < Date.parse(effect.acceptedAt))
      ctx.addIssue({ code: 'custom', message: 'A limpeza antecede o aceite.' })
    if (
      effect.kind === 'voice' &&
      'projectId' in effect.source &&
      effect.source.projectId !== effect.projectId
    )
      ctx.addIssue({ code: 'custom', message: 'A fala pertence a outro projeto.' })
  })
  .readonly()
export type PensaAcceptedEffect = z.infer<typeof PensaAcceptedEffectSchema>
