import { canonicalJson } from '@sistemazero/core/creations'
import {
  type AccountSessionLearningStorageContext as LearningStorageContext,
  AccountSessionLearningStorageContextSchema as LearningStorageContextSchema,
  OwnedLearningProfileScopeSchema,
} from '@sistemazero/core/learning-identity'
import {
  type CertificateIdentityFact,
  LearnerCertificateIdentityScopeSchema,
} from '@sistemazero/core/learning-identity/certificate'
import { ProfileIdentityRequiredError } from '../../domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { LearnerCertificateIdentityAuthority } from '../../domain/ports/learner-certificate-identity-authority.port'

/** Nome privado confirmado do mesmo perfil, por Study ou titularidade regular atual. */
export class LearnerCertificateNameService {
  constructor(
    private readonly source: LearnerCertificateIdentityAuthority,
    private readonly clock: () => Date,
  ) {}
  async resolve(input: LearningStorageContext) {
    const original = captureLearningStorageWindow(input, this.clock),
      context = original.context
    if (context.kind === 'adult_account') throw new LearningIdentityUnavailableError()
    let certificateIdentity: CertificateIdentityFact, validUntil: string
    if (context.kind === 'owned_learner_profile') {
      if (!this.source.readOwned) throw new LearningIdentityUnavailableError()
      const request = { ...context.scope.request, includeCertificateIdentity: true as const },
        parsed = OwnedLearningProfileScopeSchema.safeParse(await this.source.readOwned(request))
      if (!parsed.success || parsed.data.state !== 'resolved')
        throw new LearningIdentityUnavailableError()
      const proof = parsed.data,
        expected = context.scope
      if (
        !proof.certificateIdentity ||
        canonicalJson(proof.request) !== canonicalJson(request) ||
        canonicalJson(proof.identity) !== canonicalJson(expected.identity) ||
        proof.ownershipVersion !== expected.ownershipVersion ||
        proof.profileAgeVersion !== expected.profileAgeVersion ||
        proof.authCreatedAtUTC6 !== expected.authCreatedAtUTC6 ||
        proof.session.userVersion !== expected.session.userVersion ||
        proof.session.role !== expected.session.role ||
        Date.parse(proof.checkedAt) > original.assertCurrent()
      )
        throw new LearningIdentityUnavailableError()
      certificateIdentity = proof.certificateIdentity
      validUntil = proof.validUntil
    } else {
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
        canonicalJson(proof.identity) !== canonicalJson(expected.identity) ||
        proof.authorizationVersion !== expected.authorizationVersion ||
        Date.parse(proof.checkedAt) > original.assertCurrent()
      )
        throw new LearningIdentityUnavailableError()
      certificateIdentity = proof.certificateIdentity
      validUntil = proof.validUntil
    }
    const deadline = Math.min(original.deadline, Date.parse(validUntil))
    if (original.assertCurrent() >= deadline) throw new LearningIdentityUnavailableError()
    if (!certificateIdentity.confirmed || !certificateIdentity.fullName.trim())
      throw new ProfileIdentityRequiredError()
    return {
      fullName: certificateIdentity.fullName.trim(),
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
