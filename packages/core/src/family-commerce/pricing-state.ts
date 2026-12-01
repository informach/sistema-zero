import { z } from 'zod'
import { CentsSchema, InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

const https = z
  .url()
  .max(2_000)
  .refine((url) => new URL(url).protocol === 'https:', 'Documento exige HTTPS.')
const count = z.number().int().min(0).max(2_147_483_647)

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
            offerVersion: VersionSchema,
            offerPriceCents: CentsSchema,
            latestRevision: count,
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
  })
  .readonly()
export type FamilyPricingStateView = z.infer<typeof FamilyPricingStateViewSchema>
