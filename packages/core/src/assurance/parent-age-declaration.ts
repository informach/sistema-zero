import { z } from 'zod'
import { InstantSchema, PolicyVersionSchema, Sha256Schema, VersionSchema } from '../contracts'
import { ParentProfileDetailsSchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'
import { AssuranceRulesSchema, InitialProfileAgeDeclarationSchema } from './index'

/** Published educational declaration terms, not administrative assessment notes or age authority. */
export const ParentAgeDeclarationTermsSchema = z
  .strictObject({
    policyId: IdentityUuidSchema,
    policyVersion: PolicyVersionSchema,
    methodRef: IdentityUuidSchema,
    bodySha256: Sha256Schema,
    rationale: AssuranceRulesSchema.unwrap().shape.rationale,
  })
  .readonly()
export type ParentAgeDeclarationTerms = z.infer<typeof ParentAgeDeclarationTermsSchema>

export const ParentAgeRegularizationStateSchema = z
  .discriminatedUnion('state', [
    z.strictObject({
      state: z.literal('declaration_available'),
      terms: ParentAgeDeclarationTermsSchema,
    }),
    z.strictObject({ state: z.literal('birth_date_required') }),
    z.strictObject({
      state: z.literal('not_required'),
      basis: z.enum(['human_verification', 'restricted_education']),
    }),
    z.strictObject({
      state: z.literal('manual_review_required'),
      reason: z.enum([
        'prior_human_review',
        'revoked_evidence',
        'inconclusive',
        'age_band_not_covered',
        'declaration_not_supported',
      ]),
    }),
    z.strictObject({
      state: z.literal('temporarily_unavailable'),
      reason: z.enum(['policy_unavailable', 'assessment_unavailable']),
    }),
  ])
  .readonly()
export type ParentAgeRegularizationState = z.infer<typeof ParentAgeRegularizationStateSchema>

/** Private principal-only view. Guardian visibility and a paid family relationship do not grant it. */
export const ParentAgeRegularizationViewSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    label: ParentProfileDetailsSchema.unwrap().shape.fullName,
    birthDate: ParentProfileDetailsSchema.unwrap().shape.birthDate,
    profileAgeVersion: VersionSchema,
    guardianAuthorizationVersion: VersionSchema,
    status: ParentAgeRegularizationStateSchema,
  })
  .superRefine((view, context) => {
    if ((view.birthDate === null) !== (view.status.state === 'birth_date_required'))
      context.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'A declaração exige nascimento persistido.',
      })
  })
  .readonly()
export type ParentAgeRegularizationView = z.infer<typeof ParentAgeRegularizationViewSchema>

/** Dates, band, result, expiry, actor and SID are derived/verified by Auth, never supplied here. */
export const DeclareExistingProfileAgeCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    expectedProfileAgeVersion: VersionSchema,
    expectedGuardianVersion: VersionSchema,
    declaration: InitialProfileAgeDeclarationSchema,
  })
  .readonly()
export type DeclareExistingProfileAgeCommand = z.infer<
  typeof DeclareExistingProfileAgeCommandSchema
>

/** Historical acknowledgement only; consumers must read the current qualification separately. */
export const ParentAgeDeclarationReceiptSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    profileAgeVersion: VersionSchema,
    assessmentId: IdentityUuidSchema,
    recordedAt: InstantSchema,
  })
  .readonly()
export type ParentAgeDeclarationReceipt = z.infer<typeof ParentAgeDeclarationReceiptSchema>
