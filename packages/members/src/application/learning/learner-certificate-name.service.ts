import {
  type AccountSessionLearningStorageContext as LearningStorageContext,
  AccountSessionLearningStorageContextSchema as LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { LearnerCertificateIdentityScopeSchema } from '@sistemazero/core/learning-identity/certificate'
import { ProfileIdentityRequiredError } from '../../domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { LearnerCertificateIdentityAuthority } from '../../domain/ports/learner-certificate-identity-authority.port'

/** Nome confirmado do perfil na Study atual; o criador histórico não precisa continuar como autorizador. */
export class LearnerCertificateNameService {
  constructor(
    private readonly source: LearnerCertificateIdentityAuthority,
    private readonly clock: () => Date,
  ) {}
  async resolve(input: LearningStorageContext) {
    const original = captureLearningStorageWindow(input, this.clock),
      context = original.context
    if (context.kind !== 'learner_profile') throw new LearningIdentityUnavailableError()
    const parsed = LearnerCertificateIdentityScopeSchema.safeParse(
      await this.source.read({
        purpose: 'learner_certificate_identity',
        actor: context.scope.actor,
      }),
    )
    if (!parsed.success || parsed.data.state !== 'resolved')
      throw new LearningIdentityUnavailableError()
    const proof = parsed.data,
      expected = context.scope
    if (
      proof.request.actor.userId !== expected.actor.userId ||
      proof.request.actor.sessionId !== expected.actor.sessionId ||
      proof.request.actor.profileId !== expected.actor.profileId ||
      proof.identity.profileId !== expected.identity.profileId ||
      proof.identity.creatorAccountSnapshotId !== expected.identity.creatorAccountSnapshotId ||
      proof.authorizationVersion !== expected.authorizationVersion ||
      Date.parse(proof.checkedAt) > original.assertCurrent()
    )
      throw new LearningIdentityUnavailableError()
    const deadline = Math.min(original.deadline, Date.parse(proof.validUntil))
    if (original.assertCurrent() >= deadline) throw new LearningIdentityUnavailableError()
    if (!proof.certificateIdentity.confirmed || !proof.certificateIdentity.fullName.trim())
      throw new ProfileIdentityRequiredError()
    return {
      fullName: proof.certificateIdentity.fullName.trim(),
      context: LearningStorageContextSchema.parse({
        ...context,
        executionWindow: {
          checkedAt: original.started.toISOString(),
          validUntil: new Date(deadline).toISOString(),
        },
      }),
    }
  }
}
