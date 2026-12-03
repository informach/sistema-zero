import { z } from 'zod'
import { LearningStorageIdentitySchema } from '../learning-identity/storage-identity'

/** Factual identity snapshot, never a current session, project grant or license. */
export const PensaSubjectSnapshotSchema = z
  .strictObject({
    identity: LearningStorageIdentitySchema,
    generationCreatedAt: z.iso.datetime({ precision: 6 }),
  })
  .readonly()
export type PensaSubjectSnapshot = z.infer<typeof PensaSubjectSnapshotSchema>
export function pensaSubjectKey(subject: PensaSubjectSnapshot): string {
  const { identity } = subject
  return `${identity.kind}:${identity.kind === 'adult_account' ? identity.accountId : identity.profileId}`
}
export function samePensaSubject(left: PensaSubjectSnapshot, right: PensaSubjectSnapshot): boolean {
  return (
    pensaSubjectKey(left) === pensaSubjectKey(right) &&
    left.generationCreatedAt === right.generationCreatedAt &&
    (left.identity.kind === 'adult_account' ||
      (right.identity.kind === 'learner_profile' &&
        left.identity.creatorAccountSnapshotId === right.identity.creatorAccountSnapshotId))
  )
}
export const PensaExecutionActionSchema = z.enum([
  'read',
  'change',
  'plan',
  'help',
  'narrate',
  'share',
  'protect',
  'restore',
  'remove',
  'export',
])
export type PensaExecutionAction = z.infer<typeof PensaExecutionActionSchema>
