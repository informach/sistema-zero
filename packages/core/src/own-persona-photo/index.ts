import { z } from 'zod'
import { Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearningStorageIdentitySchema } from '../learning-identity/storage-identity'

export const OWN_AVATAR_PHOTO_PROTOCOL = 'own-avatar-photo-v1'
export const OWN_AVATAR_PHOTO_MAX_BYTES = 5 * 1024 * 1024
export const OWN_AVATAR_PHOTO_TTL_SECONDS = 600
const revision = z.number().int().min(0).max(2_147_483_647)
const generation = z.iso.datetime({ precision: 6 }).regex(/^(?!0000-)/)
const instant = z.iso.datetime({ precision: 3 }).regex(/^(?!0000-)/)

/** Measured optimized bytes. This DTO is not browser authority or a content license. */
export const OwnAvatarPhotoRequestSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    sha256: Sha256Schema,
    bytes: z.number().int().positive().max(OWN_AVATAR_PHOTO_MAX_BYTES),
    contentType: z.literal('image/webp'),
    width: z.literal(512),
    height: z.literal(512),
  })
  .readonly()
export type OwnAvatarPhotoRequest = z.infer<typeof OwnAvatarPhotoRequestSchema>

/** A catalog audience never selects this physical namespace. */
export function ownAvatarPhotoObjectKey(input: {
  identity: z.infer<typeof LearningStorageIdentitySchema>
  generationCreatedAt: string
  operationId: string
}) {
  const identity = LearningStorageIdentitySchema.parse(input.identity),
    birth = generation.parse(input.generationCreatedAt),
    operationId = IdentityUuidSchema.parse(input.operationId),
    id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    namespace = identity.kind === 'adult_account' ? 'avatar3d-adult' : 'avatar3d'
  return `community/${namespace}/native-v1/${identity.kind}/${birth}/${id}/${operationId}.webp`
}

export const OwnAvatarPhotoTicketSchema = z
  .strictObject({
    protocol: z.literal(OWN_AVATAR_PHOTO_PROTOCOL),
    identity: LearningStorageIdentitySchema,
    generationCreatedAt: generation,
    request: OwnAvatarPhotoRequestSchema,
    requestHash: Sha256Schema,
    domainOrigin: z
      .strictObject({
        domain: z.literal('persona'),
        receiptRef: IdentityUuidSchema,
        originHash: Sha256Schema,
      })
      .readonly(),
    expectedHeadRevision: revision.refine((value) => value < 2_147_483_647),
    objectKey: z.string().min(1).max(512),
    acceptedAt: instant,
    expiresAt: instant,
  })
  .superRefine((ticket, ctx) => {
    if (
      Date.parse(ticket.expiresAt) - Date.parse(ticket.acceptedAt) !==
      OWN_AVATAR_PHOTO_TTL_SECONDS * 1000
    )
      ctx.addIssue({
        code: 'custom',
        message: 'O aceite de bytes deve preservar seus600segundos originais.',
      })
    if (
      !LearningStorageIdentitySchema.safeParse(ticket.identity).success ||
      !generation.safeParse(ticket.generationCreatedAt).success ||
      !IdentityUuidSchema.safeParse(ticket.request.operationId).success
    )
      return
    if (
      ticket.objectKey !==
      ownAvatarPhotoObjectKey({ ...ticket, operationId: ticket.request.operationId })
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Chave não corresponde ao sujeito, geração e operação.',
      })
  })
  .readonly()
export type OwnAvatarPhotoTicket = z.infer<typeof OwnAvatarPhotoTicketSchema>

/** Only a private BFF producer may submit this measured proof. */
export const OwnAvatarPhotoProofSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    ticketHash: Sha256Schema,
    objectKey: z.string().min(1).max(512),
    sha256: Sha256Schema,
    bytes: z.number().int().positive().max(OWN_AVATAR_PHOTO_MAX_BYTES),
    contentType: z.literal('image/webp'),
    width: z.literal(512),
    height: z.literal(512),
    photoUrl: z.url().max(2048),
  })
  .readonly()
export type OwnAvatarPhotoProof = z.infer<typeof OwnAvatarPhotoProofSchema>

export const OwnAvatarPhotoAckSchema = z
  .strictObject({
    protocol: z.literal(OWN_AVATAR_PHOTO_PROTOCOL),
    operationId: IdentityUuidSchema,
    ticketHash: Sha256Schema,
    proofHash: Sha256Schema,
    revision: revision.refine((value) => value > 0),
    photoUrl: z.url().max(2048),
    committedAt: instant,
  })
  .readonly()
export type OwnAvatarPhotoAck = z.infer<typeof OwnAvatarPhotoAckSchema>

export const OwnAvatarPhotoIntentViewSchema = z
  .discriminatedUnion('state', [
    z.strictObject({
      state: z.literal('pending'),
      ticket: OwnAvatarPhotoTicketSchema,
      ticketHash: Sha256Schema,
    }),
    z.strictObject({ state: z.literal('committed'), ack: OwnAvatarPhotoAckSchema }),
    z.strictObject({ state: z.literal('expired'), operationId: IdentityUuidSchema }),
    z.strictObject({ state: z.literal('superseded'), operationId: IdentityUuidSchema }),
  ])
  .readonly()
export type OwnAvatarPhotoIntentView = z.infer<typeof OwnAvatarPhotoIntentViewSchema>

export function canonicalOwnAvatarPhotoRequest(value: unknown) {
  return JSON.stringify({
    purpose: 'own-avatar-photo-request-v1',
    request: OwnAvatarPhotoRequestSchema.parse(value),
  })
}
export function canonicalOwnAvatarPhotoTicket(value: unknown) {
  return JSON.stringify({
    purpose: 'own-avatar-photo-ticket-v1',
    ticket: OwnAvatarPhotoTicketSchema.parse(value),
  })
}
export function canonicalOwnAvatarPhotoProof(value: unknown) {
  return JSON.stringify({
    purpose: 'own-avatar-photo-proof-v1',
    proof: OwnAvatarPhotoProofSchema.parse(value),
  })
}
export function canonicalOwnAvatarPhotoAck(value: unknown) {
  return JSON.stringify({
    purpose: 'own-avatar-photo-ack-v1',
    ack: OwnAvatarPhotoAckSchema.parse(value),
  })
}
