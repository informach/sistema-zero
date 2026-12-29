import { InstitutionalLearnerStorageIdentitySchema } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'

/** A provenance fingerprint is not an account or a license; it anchors the original registration. */
export function institutionalProfileProvenance(input: unknown, birthInput: string) {
  const identity = InstitutionalLearnerStorageIdentitySchema.parse(input)
  const birth = z.iso.datetime({ precision: 6 }).parse(birthInput)
  const { institutionId, registrationId } = identity.provenance
  return {
    originInstitutionId: institutionId,
    originRegistrationId: registrationId,
    originAuthCreatedAt: birth,
    institutionOriginSha256: sha256Hex(
      ['institution-learning-origin-v1', institutionId, registrationId, birth].join('\n'),
    ),
  }
}
