import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearningStorageIdentitySchema } from '../learning-identity/storage-identity'

export const CANONICAL_OBJECT_RETIREMENT_PURPOSE = 'canonical_creation_object_retirement_v1'
const tool = z.enum(['pinta', 'studio', 'molda', 'sonora'])
const subject = LearningStorageIdentitySchema
const legacyTail = {
  sonora: /^[A-Za-z0-9_-]{1,64}\/[1-9]\d*\.json\.gz$/,
  pinta:
    /^[A-Za-z0-9_-]{1,64}\/(?:[1-9]\d*\.json\.gz|units\/[0-9a-f-]{36}\/[1-9]\d*\.(?:upload|sealed)\.gz)$/,
  studio:
    /^[A-Za-z0-9_-]{1,64}\/(?:[1-9]\d*\.json\.gz|parts\/[a-f0-9]{64}\.[1-9]\d*\.gz|seals\/[0-9a-f-]{36}\/(?:upload|sealed)\/(?:project|parts\/[a-f0-9]{64})\.gz)$/,
  molda: /^[A-Za-z0-9_-]{1,64}\/(?:[1-9]\d*\.json\.gz|parts\/[a-f0-9]{64}\.[1-9]\d*\.gz)$/,
}
export function canonicalCreationObjectKey(
  input: z.infer<typeof subject>,
  physicalKey: string,
): string {
  const identity = subject.parse(input)
  const id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId
  const prefix = `creations/${identity.kind === 'adult_account' ? 'adult/' : ''}${id}/`
  if (!physicalKey.startsWith(prefix)) throw new Error('Endereço fora do sujeito canônico.')
  const rest = physicalKey.slice(prefix.length),
    split = rest.indexOf('/'),
    name = tool.parse(rest.slice(0, split)),
    tail = rest.slice(split + 1)
  if (!legacyTail[name].test(tail)) throw new Error('Endereço de objeto inválido.')
  return `subject-creations/v1/${identity.kind}/${physicalKey}`
}
export const CanonicalObjectRetirementJobSchema = z
  .strictObject({
    purpose: z.literal(CANONICAL_OBJECT_RETIREMENT_PURPOSE),
    source: z.literal('canonical'),
    jobId: IdentityUuidSchema,
    tool,
    subject,
    objectKey: z.string().min(1).max(1024),
    objectKeySha256: Sha256Schema,
    intentSha256: Sha256Schema,
    notBefore: InstantSchema,
    lease: z
      .strictObject({
        claimedAt: InstantSchema,
        expiresAt: InstantSchema,
        attempt: z.number().int().min(1).max(2147483647),
      })
      .readonly(),
  })
  .superRefine((job, ctx) => {
    const prefix = `subject-creations/v1/${job.subject.kind}/`,
      id = job.subject.kind === 'adult_account' ? job.subject.accountId : job.subject.profileId,
      physicalPrefix = `creations/${job.subject.kind === 'adult_account' ? 'adult/' : ''}${id}/${job.tool}/`
    let correct = false
    try {
      correct =
        job.objectKey.startsWith(prefix + physicalPrefix) &&
        canonicalCreationObjectKey(job.subject, job.objectKey.slice(prefix.length)) ===
          job.objectKey
    } catch {
      /* Rejeição abaixo. */
    }
    const claimed = Date.parse(job.lease.claimedAt),
      end = Date.parse(job.lease.expiresAt)
    if (
      !correct ||
      Date.parse(job.notBefore) > claimed ||
      end <= claimed ||
      end > claimed + 600_000
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Objeto, sujeito ou lease de limpeza inconsistente.',
      })
  })
  .readonly()
export type CanonicalObjectRetirementJob = z.infer<typeof CanonicalObjectRetirementJobSchema>

/** Identidade estável da intenção, independente de tentativas e do responsável que acessa o perfil. */
export function canonicalObjectRetirementIntent(input: CanonicalObjectRetirementJob): string {
  const job = CanonicalObjectRetirementJobSchema.parse(input)
  return JSON.stringify({
    purpose: job.purpose,
    source: job.source,
    jobId: job.jobId,
    tool: job.tool,
    subject: job.subject,
    objectKeySha256: job.objectKeySha256,
  })
}
export const CanonicalObjectRetirementConfirmSchema = z
  .strictObject({
    job: CanonicalObjectRetirementJobSchema,
  })
  .readonly()
export const CanonicalObjectRetirementFailureSchema = z
  .strictObject({
    job: CanonicalObjectRetirementJobSchema,
    reason: z.enum(['storage_unavailable', 'lease_expired', 'invalid_receipt']),
  })
  .readonly()
export const CanonicalObjectRetirementReceiptSchema = z
  .strictObject({
    purpose: z.literal(CANONICAL_OBJECT_RETIREMENT_PURPOSE),
    state: z.literal('confirmed'),
    jobId: IdentityUuidSchema,
    tool,
    subject,
    objectKeySha256: Sha256Schema,
    intentSha256: Sha256Schema,
    completedAt: InstantSchema,
  })
  .readonly()
export type CanonicalObjectRetirementReceipt = z.infer<
  typeof CanonicalObjectRetirementReceiptSchema
>

export const CanonicalObjectRetirementClaimSchema = z
  .strictObject({
    purpose: z.literal(CANONICAL_OBJECT_RETIREMENT_PURPOSE),
  })
  .readonly()
