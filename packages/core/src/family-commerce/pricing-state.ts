import { z } from 'zod'
import { CentsSchema, InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

const https = z
  .url()
  .max(2_000)
  .refine((url) => new URL(url).protocol === 'https:', 'Documento exige HTTPS.')
const count = z.number().int().min(0).max(2_147_483_647)

export const FamilyPricePublicationCursorSchema = z
  .strictObject({
    happenedAt: z.iso.datetime().regex(/^(?!0000-)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/),
    kind: z.enum(['publish', 'withdraw']),
    operationId: IdentityUuidSchema,
  })
  .readonly()
export const FamilyPricingStateRequestSchema = z
  .strictObject({
    limit: z.coerce.number().int().min(1).max(100).default(100),
    afterOfferId: IdentityUuidSchema.optional(),
    afterApprovalId: IdentityUuidSchema.optional(),
    productId: IdentityUuidSchema.optional(),
    historyOfferId: IdentityUuidSchema.optional(),
    revisionBefore: z.coerce.number().int().min(1).max(2_147_483_647).optional(),
    publicationBeforeAt: FamilyPricePublicationCursorSchema.unwrap().shape.happenedAt.optional(),
    publicationBeforeKind: z.enum(['publish', 'withdraw']).optional(),
    publicationBeforeId: IdentityUuidSchema.optional(),
  })
  .superRefine((request, ctx) => {
    const publication = [
      request.publicationBeforeAt,
      request.publicationBeforeKind,
      request.publicationBeforeId,
    ]
    if (
      publication.some((value) => value !== undefined) &&
      publication.some((value) => value === undefined)
    )
      ctx.addIssue({ code: 'custom', message: 'Cursor de publicação incompleto.' })
    if (
      (request.revisionBefore !== undefined || publication.some((value) => value !== undefined)) &&
      !request.historyOfferId
    )
      ctx.addIssue({ code: 'custom', message: 'O histórico precisa selecionar uma oferta.' })
    if (request.historyOfferId && request.afterOfferId)
      ctx.addIssue({ code: 'custom', message: 'Histórico não percorre a lista de ofertas.' })
  })
  .readonly()
export type FamilyPricingStateRequest = z.infer<typeof FamilyPricingStateRequestSchema>

export const FamilyPriceApprovalKindSchema = z.enum(['pricing', 'delivery_qualification'])
export const FamilyPriceApprovalScopeSchema = z.enum(['homologation', 'sale'])

/** Aceite humano registrado no Catalog: documento conferido, cobertura e estado. */
export const FamilyPriceApprovalSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    kind: FamilyPriceApprovalKindSchema,
    scope: FamilyPriceApprovalScopeSchema,
    sourceSha256: Sha256Schema,
    /** Revisões exatas aceitas: um aceite não vale para revisão posterior da mesma oferta. */
    revisionIds: z
      .array(IdentityUuidSchema)
      .max(100)
      .refine((ids) => new Set(ids).size === ids.length, 'Revisão repetida.')
      .readonly(),
    offerIds: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(100)
      .refine((ids) => new Set(ids).size === ids.length, 'Oferta repetida.')
      .readonly(),
    documentUrl: https,
    documentSha256: Sha256Schema,
    createdBy: IdentityUuidSchema,
    createdAt: InstantSchema,
    state: z.enum(['active', 'revoked']),
    revokedAt: InstantSchema.nullable(),
    revokedBy: IdentityUuidSchema.nullable(),
    revokeReason: z.string().min(1).max(500).nullable(),
  })
  .readonly()
export type FamilyPriceApproval = z.infer<typeof FamilyPriceApprovalSchema>

const revisionState = z.enum(['draft', 'published', 'withdrawn'])

/** Leitura administrativa: estado comercial das ofertas familiares, sem dados de pedido. */
export const FamilyPricingStateViewSchema = z
  .strictObject({
    generatedAt: InstantSchema,
    sourceSha256: Sha256Schema,
    offers: z
      .array(
        z
          .strictObject({
            offerId: IdentityUuidSchema,
            productId: IdentityUuidSchema,
            code: z.string().min(1).max(120),
            name: z.string().min(1).max(500),
            offerStatus: z.enum(['draft', 'active', 'paused', 'archived']),
            productStatus: z.enum(['draft', 'active', 'archived']),
            /** CAS da oferta começa em0 no agregado e no banco; revisão comercial começa em1. */
            offerVersion: count,
            offerPriceCents: CentsSchema,
            latestRevision: count,
            /** Janelas do histórico desta oferta; não declara inexistência além da página. */
            history: z
              .strictObject({
                revisionsTotal: count,
                publicationsTotal: count,
                nextRevisionBefore: VersionSchema.nullable(),
                nextPublicationBefore: FamilyPricePublicationCursorSchema.nullable(),
              })
              .readonly()
              .optional(),
            head: z
              .strictObject({
                revisionId: IdentityUuidSchema,
                revision: VersionSchema,
                state: revisionState,
                priceCents: CentsSchema,
                termsVersion: z.string().min(1).max(120),
              })
              .readonly()
              .nullable(),
            revisions: z
              .array(
                z
                  .strictObject({
                    id: IdentityUuidSchema,
                    revision: VersionSchema,
                    state: revisionState,
                    priceCents: CentsSchema,
                    sourceSha256: Sha256Schema,
                    termsVersion: z.string().min(1).max(120),
                    termsUrl: https,
                    guaranteeDays: z.number().int().min(0).max(365),
                    createdAt: InstantSchema,
                    createdBy: IdentityUuidSchema,
                  })
                  .readonly(),
              )
              .max(20)
              .readonly(),
            publications: z
              .array(
                z
                  .strictObject({
                    operationId: IdentityUuidSchema,
                    revisionId: IdentityUuidSchema,
                    revision: VersionSchema.optional(),
                    kind: z.enum(['publish', 'withdraw']),
                    actorUserId: IdentityUuidSchema,
                    happenedAt: InstantSchema,
                    reason: z.string().min(1).max(500).nullable(),
                  })
                  .readonly(),
              )
              .max(20)
              .readonly(),
          })
          .readonly(),
      )
      .max(100)
      .readonly(),
    approvals: z.array(FamilyPriceApprovalSchema).max(100).readonly(),
    quotes: z.strictObject({ open: count, claimed: count, expired: count }).readonly(),
    /** Aditivo para leitores antigos; o produtor atual sempre informa a continuação. */
    pagination: z
      .strictObject({
        nextOfferId: IdentityUuidSchema.nullable(),
        nextApprovalId: IdentityUuidSchema.nullable(),
      })
      .readonly()
      .optional(),
  })
  .readonly()
export type FamilyPricingStateView = z.infer<typeof FamilyPricingStateViewSchema>
