import { z } from 'zod'
import { AuthorityWindowSchema, InstantSchema } from '../contracts'
import { FAMILY_ADULT_CAPACITY } from '../family-membership'
import { IdentityUuidSchema } from '../identity'

const id = IdentityUuidSchema
const reminderDays = z.union([z.literal(30), z.literal(60)])
export const FAMILY_RENEWAL_PAGE_LIMIT = 25
export const FAMILY_RENEWAL_FACTS_PATH = '/payments/internal/family-renewal-facts'
export const FAMILY_RENEWAL_CANCEL_PATH = '/payments/internal/family-renewal-cancel'

export const FamilyRenewalFamiliesQuerySchema = z.strictObject({
  cursor: IdentityUuidSchema.optional(),
  limit: z.number().int().min(1).max(FAMILY_RENEWAL_PAGE_LIMIT).default(FAMILY_RENEWAL_PAGE_LIMIT),
})
export const FamilyRenewalFamiliesPageSchema = z.strictObject({
  families: z
    .array(
      z.strictObject({
        familyId: IdentityUuidSchema,
        createdAt: InstantSchema,
        adults: z
          .array(
            z.strictObject({
              nickname: z.string().min(1).max(64).nullable(),
              isViewer: z.boolean(),
            }),
          )
          .min(1)
          .max(FAMILY_ADULT_CAPACITY)
          .refine((adults) => adults.filter((adult) => adult.isViewer).length === 1),
      }),
    )
    .max(FAMILY_RENEWAL_PAGE_LIMIT)
    .refine(
      (families) => new Set(families.map((family) => family.familyId)).size === families.length,
    ),
  nextCursor: IdentityUuidSchema.nullable(),
})
export type FamilyRenewalFamiliesQuery = z.infer<typeof FamilyRenewalFamiliesQuerySchema>
export type FamilyRenewalFamiliesPage = z.infer<typeof FamilyRenewalFamiliesPageSchema>

/** Original contract coordinates, never a provider identifier or a buyer's private view. */
export const FamilyRenewalTargetSchema = z
  .strictObject({
    orderId: id,
    chargeId: id,
    subscriptionId: id,
  })
  .readonly()
export type FamilyRenewalTarget = z.infer<typeof FamilyRenewalTargetSchema>
export function sameFamilyRenewalTarget(
  left: FamilyRenewalTarget,
  right: FamilyRenewalTarget,
): boolean {
  return (
    left.orderId === right.orderId &&
    left.chargeId === right.chargeId &&
    left.subscriptionId === right.subscriptionId
  )
}

export const FamilyRenewalStatusSchema = z.enum([
  'pending',
  'renewing',
  'cancellation_pending',
  'canceled',
  'expired',
  'needs_review',
])
export type FamilyRenewalStatus = z.infer<typeof FamilyRenewalStatusSchema>

const FamilyScopedRenewalFactsRequestSchema = z
  .strictObject({
    purpose: z.literal('family_renewal_facts_v1'),
    familyId: id,
    targets: z.array(FamilyRenewalTargetSchema).min(1).max(FAMILY_RENEWAL_PAGE_LIMIT),
  })
  .refine(
    (value) =>
      new Set(value.targets.map((target) => target.subscriptionId)).size === value.targets.length,
  )
const MultiFamilyRenewalFactsRequestSchema = z.strictObject({
  purpose: z.literal('family_renewal_multi_family_facts_v1'),
  contracts: z
    .array(z.strictObject({ familyId: id, target: FamilyRenewalTargetSchema }).readonly())
    .min(1)
    .max(FAMILY_RENEWAL_PAGE_LIMIT)
    .refine(
      (contracts) =>
        new Set(contracts.map((contract) => contract.target.subscriptionId)).size ===
        contracts.length,
    ),
})
export const FamilyRenewalFactsRequestSchema = z.discriminatedUnion('purpose', [
  FamilyScopedRenewalFactsRequestSchema,
  MultiFamilyRenewalFactsRequestSchema,
])
export type FamilyRenewalFactsRequest = z.infer<typeof FamilyRenewalFactsRequestSchema>
export function familyRenewalFactContracts(
  input: FamilyRenewalFactsRequest,
): readonly Readonly<{ familyId: string; target: FamilyRenewalTarget }>[] {
  return input.purpose === 'family_renewal_multi_family_facts_v1'
    ? input.contracts
    : input.targets.map((target) => ({ familyId: input.familyId, target }))
}
export function sameFamilyRenewalFactsRequest(
  left: FamilyRenewalFactsRequest,
  right: FamilyRenewalFactsRequest,
): boolean {
  const first = familyRenewalFactContracts(left),
    second = familyRenewalFactContracts(right)
  return (
    left.purpose === right.purpose &&
    first.length === second.length &&
    first.every((contract, index) => {
      const other = second[index]
      return (
        other !== undefined &&
        contract.familyId === other.familyId &&
        sameFamilyRenewalTarget(contract.target, other.target)
      )
    })
  )
}

export const FamilyRenewalFactSchema = z.discriminatedUnion('resolution', [
  z.strictObject({
    target: FamilyRenewalTargetSchema,
    resolution: z.literal('found'),
    status: FamilyRenewalStatusSchema.exclude(['needs_review']),
  }),
  z.strictObject({
    target: FamilyRenewalTargetSchema,
    resolution: z.literal('unqualified'),
    status: z.null(),
  }),
])
export const FamilyRenewalFactsResponseSchema = z
  .strictObject({
    request: FamilyRenewalFactsRequestSchema,
    facts: z.array(FamilyRenewalFactSchema).min(1).max(FAMILY_RENEWAL_PAGE_LIMIT),
    window: AuthorityWindowSchema,
  })
  .refine((value) => {
    const contracts = familyRenewalFactContracts(value.request)
    return (
      value.facts.length === contracts.length &&
      value.facts.every((fact, index) => {
        const contract = contracts[index]
        return contract !== undefined && sameFamilyRenewalTarget(fact.target, contract.target)
      })
    )
  })
export type FamilyRenewalFactsResponse = z.infer<typeof FamilyRenewalFactsResponseSchema>

/** Sent only by the authenticated contract owner service after durable human confirmation. */
export const FamilyRenewalExecutionSchema = z
  .strictObject({
    purpose: z.literal('family_renewal_cancel_v1'),
    operationId: id,
    familyId: id,
    actorId: id,
    target: FamilyRenewalTargetSchema,
    reminderDays: reminderDays.optional(),
  })
  .readonly()
export type FamilyRenewalExecution = z.infer<typeof FamilyRenewalExecutionSchema>

export const FamilyRenewalExecutionResultSchema = z
  .strictObject({
    operationId: id,
    target: FamilyRenewalTargetSchema,
    status: z.enum(['canceled', 'expired']),
  })
  .readonly()
export type FamilyRenewalExecutionResult = z.infer<typeof FamilyRenewalExecutionResultSchema>

export const FamilyRenewalCursorSchema = z
  .strictObject({ createdAt: InstantSchema, orderId: id, chargeId: id })
  .readonly()
export const FamilyRenewalPageRequestSchema = z.strictObject({
  familyId: id,
  cursor: FamilyRenewalCursorSchema.optional(),
  limit: z.number().int().min(1).max(FAMILY_RENEWAL_PAGE_LIMIT).default(FAMILY_RENEWAL_PAGE_LIMIT),
})
export type FamilyRenewalPageRequest = z.infer<typeof FamilyRenewalPageRequestSchema>
export type FamilyRenewalCursor = z.infer<typeof FamilyRenewalCursorSchema>
const renewalContractFields = {
  target: FamilyRenewalTargetSchema,
  label: z.string().trim().min(1).max(500),
  paidUntil: InstantSchema.nullable(),
  status: FamilyRenewalStatusSchema,
  pauseAvailable: z.boolean().optional(),
}
export const FamilyRenewalContractSchema = z.strictObject(renewalContractFields).readonly()
export const FamilyOwnedRenewalQuerySchema = FamilyRenewalPageRequestSchema.omit({ familyId: true })
export type FamilyOwnedRenewalQuery = z.infer<typeof FamilyOwnedRenewalQuerySchema>
export const FamilyOwnedRenewalPageSchema = z.strictObject({
  items: z
    .array(z.strictObject({ ...renewalContractFields, familyId: id }).readonly())
    .max(FAMILY_RENEWAL_PAGE_LIMIT),
  nextCursor: FamilyRenewalCursorSchema.nullable(),
})
export type FamilyOwnedRenewalPage = z.infer<typeof FamilyOwnedRenewalPageSchema>
export const FamilyRenewalPageSchema = z.strictObject({
  familyId: id,
  items: z.array(FamilyRenewalContractSchema).max(FAMILY_RENEWAL_PAGE_LIMIT),
  nextCursor: FamilyRenewalCursorSchema.nullable(),
})
export type FamilyRenewalContract = z.infer<typeof FamilyRenewalContractSchema>
export type FamilyRenewalPage = z.infer<typeof FamilyRenewalPageSchema>
export const FamilyRenewalCancelRequestSchema = z
  .strictObject({
    operationId: id,
    familyId: id,
    target: FamilyRenewalTargetSchema,
    confirmed: z.literal(true),
    reminderDays: reminderDays.optional(),
  })
  .readonly()
export type FamilyRenewalCancelRequest = z.infer<typeof FamilyRenewalCancelRequestSchema>

export const FamilyRenewalReceiptSchema = z
  .strictObject({
    operationId: id,
    familyId: id,
    target: FamilyRenewalTargetSchema,
    state: z.enum(['requested', 'canceled', 'needs_review']),
    requestedAt: InstantSchema,
    completedAt: InstantSchema.nullable(),
    reminderDays: reminderDays.nullable().optional(),
  })
  .refine((value) => (value.state === 'canceled') === (value.completedAt !== null))
export type FamilyRenewalReceipt = z.infer<typeof FamilyRenewalReceiptSchema>
