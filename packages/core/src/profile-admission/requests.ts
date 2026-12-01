import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { FamilyProfilePreparationSchema } from './index'

export const FamilyProfileRequestKindSchema = z.enum(['create', 'change'])
export const FamilyProfileRequestReferenceSchema = z
  .strictObject({
    kind: FamilyProfileRequestKindSchema,
    requestId: IdentityUuidSchema,
  })
  .readonly()
export type FamilyProfileRequestReference = z.infer<typeof FamilyProfileRequestReferenceSchema>
const reference = FamilyProfileRequestReferenceSchema.unwrap().shape
export const FamilyProfileRequestResolutionSchema = z
  .union([
    z.strictObject({ ...reference, state: z.literal('not_observed') }),
    z.strictObject({
      ...reference,
      state: z.literal('closed_without_effect'),
      closedAt: InstantSchema,
    }),
    // Owning a historical receipt does not grant current access to the child.
    z.strictObject({ ...reference, state: z.literal('recorded_unavailable') }),
    z.strictObject({
      kind: z.literal('create'),
      requestId: IdentityUuidSchema,
      state: z.literal('recorded'),
      profileLabel: z.string().trim().min(1).max(300),
      preparation: FamilyProfilePreparationSchema,
    }),
    z.strictObject({
      kind: z.literal('change'),
      requestId: IdentityUuidSchema,
      state: z.literal('recorded'),
      profileId: IdentityUuidSchema,
      familyId: IdentityUuidSchema,
      profileLabel: z.string().trim().min(1).max(300),
      recordedAttemptId: IdentityUuidSchema,
    }),
  ])
  .superRefine((value, ctx) => {
    if (
      value.state === 'recorded' &&
      value.kind === 'create' &&
      value.requestId !== value.preparation.requestId
    )
      ctx.addIssue({ code: 'custom', message: 'Resultado fora do pedido de criação.' })
  })
  .readonly()
export type FamilyProfileRequestResolution = z.infer<typeof FamilyProfileRequestResolutionSchema>
export const FamilyProfileRequestListQuerySchema = z
  .strictObject({
    kind: FamilyProfileRequestKindSchema,
    cursor: IdentityUuidSchema.nullable().default(null),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .readonly()
export type FamilyProfileRequestListQuery = z.infer<typeof FamilyProfileRequestListQuerySchema>
export const FamilyProfileRequestPageSchema = z
  .strictObject({
    kind: FamilyProfileRequestKindSchema,
    requests: z.array(FamilyProfileRequestResolutionSchema).max(50),
    page: z.strictObject({
      limit: z.number().int().min(1).max(50),
      nextCursor: IdentityUuidSchema.nullable(),
    }),
  })
  .superRefine((value, ctx) => {
    if (
      value.requests.length > value.page.limit ||
      value.requests.some(
        (item) =>
          item.kind !== value.kind || !['recorded', 'recorded_unavailable'].includes(item.state),
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Lista de pedidos não reconhecidos inconsistente.' })
    if (new Set(value.requests.map((item) => item.requestId)).size !== value.requests.length)
      ctx.addIssue({ code: 'custom', message: 'Pedido repetido na página.' })
    if (
      value.page.nextCursor !== null &&
      value.page.nextCursor !== value.requests.at(-1)?.requestId
    )
      ctx.addIssue({ code: 'custom', message: 'Cursor fora da página de pedidos.' })
  })
  .readonly()
export type FamilyProfileRequestPage = z.infer<typeof FamilyProfileRequestPageSchema>
export const FamilyProfileRequestAcknowledgementSchema = z
  .strictObject({
    ...reference,
    state: z.literal('acknowledged'),
    acknowledgedAt: InstantSchema,
  })
  .readonly()
export type FamilyProfileRequestAcknowledgement = z.infer<
  typeof FamilyProfileRequestAcknowledgementSchema
>
