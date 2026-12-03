import { z } from 'zod'
import { InstantSchema, PolicyVersionSchema, Sha256Schema } from '../contracts'
import { FamilyPageRequestSchema, ProfileGuardianPermissionSchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'

export const INITIAL_GUARDIAN_METHOD = 'parental_declaration' as const
export const INITIAL_GUARDIAN_BASIS = 'accepted_creation_declaration' as const
export const INITIAL_GUARDIAN_PURPOSE = 'initial_profile_guardianship' as const
export const GuardianshipPolicyRulesSchema = z
  .strictObject({
    declarationResult: z.enum(['accept_scoped_declaration', 'regularization_required']),
    permissions: z
      .array(ProfileGuardianPermissionSchema)
      .max(4)
      .refine((values) => new Set(values).size === values.length, 'Permissão repetida.'),
    validitySeconds: z.number().int().min(60).max(31_536_000).nullable(),
  })
  .superRefine((rules, context) => {
    if ((rules.declarationResult === 'accept_scoped_declaration') !== rules.permissions.length > 0)
      context.addIssue({
        code: 'custom',
        path: ['permissions'],
        message: 'Aceite exige permissões; regularização não pode concedê-las.',
      })
  })
  .readonly()
export type GuardianshipPolicyRules = z.infer<typeof GuardianshipPolicyRulesSchema>

export const GuardianshipPolicyBodySchema = z
  .strictObject({
    policyVersion: PolicyVersionSchema,
    textVersion: PolicyVersionSchema,
    textBody: z
      .string()
      .trim()
      .min(40)
      .max(16_000)
      .refine(
        (value) => new TextEncoder().encode(JSON.stringify(value)).length <= 24 * 1024,
        'Texto excede o limite de bytes.',
      ),
    rules: GuardianshipPolicyRulesSchema,
  })
  .readonly()
export type GuardianshipPolicyBody = z.infer<typeof GuardianshipPolicyBodySchema>

/** Exact, inspectable document; permission order has no meaning. */
export function canonicalGuardianshipPolicy(input: GuardianshipPolicyBody): string {
  const body = GuardianshipPolicyBodySchema.parse({
    policyVersion: input.policyVersion,
    textVersion: input.textVersion,
    textBody: input.textBody,
    rules: input.rules,
  })
  return JSON.stringify({
    ...body,
    rules: { ...body.rules, permissions: [...body.rules.permissions].sort() },
  })
}
export const CreateGuardianshipPolicyCommandSchema = GuardianshipPolicyBodySchema.unwrap()
  .extend({
    requestId: IdentityUuidSchema,
  })
  .readonly()
export type CreateGuardianshipPolicyCommand = z.infer<typeof CreateGuardianshipPolicyCommandSchema>
export const GuardianshipPolicyPublicationSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    bodySha256: Sha256Schema,
    reviewedBy: IdentityUuidSchema,
    reviewedAt: InstantSchema,
    previousPolicyId: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type GuardianshipPolicyPublication = z.infer<typeof GuardianshipPolicyPublicationSchema>
export const GuardianshipPolicyViewSchema = GuardianshipPolicyBodySchema.unwrap()
  .extend({
    id: IdentityUuidSchema,
    bodySha256: Sha256Schema,
  })
  .readonly()
export type GuardianshipPolicyView = z.infer<typeof GuardianshipPolicyViewSchema>
export const GuardianshipPolicyDocumentSchema = GuardianshipPolicyViewSchema.unwrap()
  .extend({
    state: z.enum(['draft', 'published', 'superseded', 'withdrawn']),
    createdBy: IdentityUuidSchema,
    createdAt: InstantSchema,
    publication: GuardianshipPolicyPublicationSchema.nullable(),
  })
  .superRefine((document, context) => {
    if ((document.state === 'draft') !== (document.publication === null))
      context.addIssue({
        code: 'custom',
        path: ['publication'],
        message: 'Estado sem revisão correspondente.',
      })
    if (
      document.publication &&
      (document.publication.policyId !== document.id ||
        document.publication.bodySha256 !== document.bodySha256 ||
        Date.parse(document.publication.reviewedAt) < Date.parse(document.createdAt))
    )
      context.addIssue({
        code: 'custom',
        path: ['publication'],
        message: 'Revisão de outra versão.',
      })
  })
  .readonly()
export type GuardianshipPolicyDocument = z.infer<typeof GuardianshipPolicyDocumentSchema>
export const PublishGuardianshipPolicyCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    reviewedBodySha256: Sha256Schema,
    expectedPublishedPolicyId: IdentityUuidSchema.nullable(),
    confirmation: z.literal('reviewed_guardianship_policy'),
  })
  .readonly()
export type PublishGuardianshipPolicyCommand = z.infer<
  typeof PublishGuardianshipPolicyCommandSchema
>
export const GUARDIANSHIP_POLICY_WITHDRAW_REASONS = [
  'incorrect_policy',
  'normative_review',
  'retired',
] as const
export const WithdrawGuardianshipPolicyCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    expectedBodySha256: Sha256Schema,
    reason: z.enum(GUARDIANSHIP_POLICY_WITHDRAW_REASONS),
  })
  .readonly()
export type WithdrawGuardianshipPolicyCommand = z.infer<
  typeof WithdrawGuardianshipPolicyCommandSchema
>
export const GuardianshipPolicyFilterSchema = FamilyPageRequestSchema.extend({
  state: z.enum(['draft', 'published', 'superseded', 'withdrawn']).optional(),
}).readonly()
export type GuardianshipPolicyFilter = z.infer<typeof GuardianshipPolicyFilterSchema>
export const GuardianshipPolicyPageSchema = z
  .strictObject({
    policies: z.array(GuardianshipPolicyDocumentSchema).max(100).readonly(),
    nextCursor: IdentityUuidSchema.nullable(),
  })
  .readonly()
export const GuardianshipPolicyInspectionSchema = z
  .strictObject({
    document: GuardianshipPolicyDocumentSchema,
    currentPolicyId: IdentityUuidSchema.nullable(),
  })
  .superRefine((inspection, context) => {
    if (
      (inspection.document.state === 'published') !==
      (inspection.currentPolicyId === inspection.document.id)
    )
      context.addIssue({
        code: 'custom',
        path: ['currentPolicyId'],
        message: 'Estado corrente inconsistente.',
      })
  })
  .readonly()
export type GuardianshipPolicyInspection = z.infer<typeof GuardianshipPolicyInspectionSchema>
export const GuardianCreationDeclarationCommandSchema = z
  .strictObject({
    policyId: IdentityUuidSchema,
    policyVersion: PolicyVersionSchema,
    textVersion: PolicyVersionSchema,
    reviewedBodySha256: Sha256Schema,
    confirmation: z.literal('i_accept_responsibility_for_this_child'),
  })
  .readonly()
export type GuardianCreationDeclarationCommand = z.infer<
  typeof GuardianCreationDeclarationCommandSchema
>
