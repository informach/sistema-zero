import {
  CanonicalObjectRetirementJobSchema,
  canonicalCreationObjectKey,
  canonicalObjectRetirementIntent,
} from '../src/creations/canonical-object-retirement'
import { sha256Hex } from '../src/security/hash'
/** Intenção sintética de protocolo, sem afirmar autoria ou objeto R2 real. */
export function canonicalRetirementFixture(now = new Date('2027-01-01T00:01:00.000Z')) {
  const subject = {
      kind: 'adult_account' as const,
      accountId: '11111111-1111-4111-8111-111111111111',
    },
    key = canonicalCreationObjectKey(
      subject,
      `creations/adult/${subject.accountId}/studio/obra/seals/22222222-2222-4222-8222-222222222222/sealed/project.gz`,
    )
  const base = CanonicalObjectRetirementJobSchema.parse({
    purpose: 'canonical_creation_object_retirement_v1',
    source: 'canonical',
    jobId: '33333333-3333-4333-8333-333333333333',
    subject,
    tool: 'studio',
    objectKey: key,
    objectKeySha256: sha256Hex(key),
    intentSha256: '0'.repeat(64),
    notBefore: new Date(now.getTime() - 1000).toISOString(),
    lease: {
      claimedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 600_000).toISOString(),
      attempt: 1,
    },
  })
  const job = { ...base, intentSha256: sha256Hex(canonicalObjectRetirementIntent(base)) }
  const receipt = {
    purpose: job.purpose,
    state: 'confirmed' as const,
    jobId: job.jobId,
    tool: job.tool,
    subject: job.subject,
    objectKeySha256: job.objectKeySha256,
    intentSha256: job.intentSha256,
    completedAt: now.toISOString(),
  }
  return { job, receipt }
}
