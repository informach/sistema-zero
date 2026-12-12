import 'server-only'
import { canonicalJson } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { FreeToolAccessReadReceiptSchema } from '@sistemazero/core/creations/free-tool-access'
import { studioSealedBlobKey } from '@sistemazero/core/creations/studio-sealed-storage'
import {
  StudioSealedReserveSchema,
  StudioSealedTicketSchema,
} from '@sistemazero/core/creations/studio-sealed-writer'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import type { SessionUser } from '../lib/types'
import { CREATION_BLOB_CONTENT_TYPE } from './creation-download'
import { captureFreeToolAccessRead, type FreeToolReadObservation } from './free-tool-access-read'
import type { r2PresignPutUgc } from './r2'

const source = z.strictObject({
  readReceipt: FreeToolAccessReadReceiptSchema,
  result: z.object({
    studioSealTicket: StudioSealedTicketSchema,
    revision: z.number().int().positive(),
    formatVersion: z.number().int().positive(),
    bytes: z.number().int().positive(),
    storageKey: z.string(),
  }),
})

/** Signs only the exact intent accepted by the private, current Members reserve. */
export async function signNativeStudioUpload(input: {
  raw: unknown
  user: SessionUser
  actor?: LearningDeliveryActor
  expected: unknown
  catalogAudience: 'kids' | 'adult'
  started: number
  observation?: FreeToolReadObservation
  presignPut: typeof r2PresignPutUgc
  clock?: () => number
}) {
  const parsed = source.parse(input.raw),
    expected = StudioSealedReserveSchema.parse(input.expected),
    clock = input.clock ?? Date.now,
    read = captureFreeToolAccessRead(
      parsed.readReceipt,
      input.user,
      {
        resource: { kind: 'free_tool', tool: 'studio' },
        operation: 'reserve',
        catalogAudience: input.catalogAudience,
      },
      input.started,
      clock,
      input.actor,
      input.observation,
    ),
    ticket = parsed.result.studioSealTicket,
    identity = read.receipt.identity,
    id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    origin =
      identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId,
    audience = identity.kind === 'adult_account' ? 'adult' : 'kids',
    project = (key: string) => canonicalCreationObjectKey(identity, key)
  if (
    ticket.scope.userId !== id ||
    ticket.scope.accountId !== origin ||
    ticket.scope.audience !== audience ||
    ticket.scope.itemId !== expected.itemId ||
    ticket.baseGeneration !== expected.baseGeneration ||
    ticket.baseRevision !== expected.baseRevision ||
    ticket.bytes !== expected.bytes ||
    ticket.name !== expected.name ||
    ticket.kind !== expected.kind ||
    Date.parse(ticket.itemUpdatedAt) !== Date.parse(expected.itemUpdatedAt) ||
    canonicalJson(ticket.requirements) !== canonicalJson(expected.requirements) ||
    ticket.parts.length !== expected.parts.length ||
    ticket.parts.some((part, index) => {
      const requested = expected.parts[index]
      return (
        !requested ||
        part.hash !== requested.hash ||
        (requested.upload === true && part.source !== 'upload') ||
        (part.source === 'upload' && part.bytes !== requested.bytes)
      )
    }) ||
    parsed.result.revision !== ticket.revision ||
    parsed.result.bytes !== ticket.bytes ||
    parsed.result.formatVersion !== ticket.requirements.projectFormat ||
    parsed.result.storageKey !== project(studioSealedBlobKey(ticket.scope, ticket.nonce, 'upload'))
  )
    throw new Error('A reserva não corresponde ao envio solicitado.')
  read.assertCurrent()
  const signingDate = new Date(clock()),
    expiresInSeconds = Math.min(
      600,
      Math.floor((Date.parse(ticket.expiresAt) - signingDate.getTime()) / 1000),
    )
  if (!Number.isFinite(expiresInSeconds) || expiresInSeconds < 1)
    throw new Error('A reserva expirou.')
  const sign = async (bytes: number, hash?: string) => {
    read.assertCurrent()
    const url = await input.presignPut({
      key: project(studioSealedBlobKey(ticket.scope, ticket.nonce, 'upload', hash)),
      contentLength: bytes,
      contentType: CREATION_BLOB_CONTENT_TYPE,
      signingDate,
      expiresInSeconds,
      criarUmaVez: true,
    })
    read.assertCurrent()
    return url
  }
  const uploadUrl = await sign(ticket.bytes),
    parts = await Promise.all(
      ticket.parts
        .filter((part) => part.source === 'upload')
        .map(async (part) => ({
          hash: part.hash,
          bytes: part.bytes,
          uploadUrl: await sign(part.bytes, part.hash),
        })),
    )
  read.assertCurrent()
  return {
    ticket,
    uploadUrl,
    parts,
    method: 'PUT' as const,
    headers: { 'content-type': CREATION_BLOB_CONTENT_TYPE, 'if-none-match': '*' },
  }
}
