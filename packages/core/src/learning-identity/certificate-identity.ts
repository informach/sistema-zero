import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { LearnerProfileActorSchema } from '../family-identity'
import { CertificateIdentityFactSchema } from './certificate-identity-fact'

export type { CertificateIdentityFact } from './certificate-identity-fact'

import { LearnerStorageIdentitySchema } from './index'

/** Nome privado confirmado para emissão própria; não é licença nem identificação pública. */
export const LearnerCertificateIdentityRequestSchema = z
  .strictObject({
    purpose: z.literal('learner_certificate_identity'),
    actor: LearnerProfileActorSchema,
  })
  .readonly()
export type LearnerCertificateIdentityRequest = z.infer<
  typeof LearnerCertificateIdentityRequestSchema
>
export const ResolvedLearnerCertificateIdentitySchema = z
  .strictObject({
    state: z.literal('resolved'),
    request: LearnerCertificateIdentityRequestSchema,
    identity: LearnerStorageIdentitySchema,
    authorizationVersion: VersionSchema,
    certificateIdentity: CertificateIdentityFactSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((proof, ctx) => {
    const start = Date.parse(proof.checkedAt),
      until = Date.parse(proof.validUntil)
    if (
      proof.identity.profileId !== proof.request.actor.profileId ||
      until <= start ||
      until > start + 2_000
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Identidade ou janela do certificado inconsistente.',
      })
  })
export const LearnerCertificateIdentityScopeSchema = z
  .discriminatedUnion('state', [
    z.strictObject({
      state: z.literal('denied'),
      request: LearnerCertificateIdentityRequestSchema,
    }),
    ResolvedLearnerCertificateIdentitySchema,
  ])
  .readonly()
export type LearnerCertificateIdentityScope = z.infer<typeof LearnerCertificateIdentityScopeSchema>
export type ResolvedLearnerCertificateIdentity = z.infer<
  typeof ResolvedLearnerCertificateIdentitySchema
>
