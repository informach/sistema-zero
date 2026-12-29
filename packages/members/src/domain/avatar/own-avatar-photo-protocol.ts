import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalOwnAvatarPhotoProof,
  canonicalOwnAvatarPhotoRequest,
  canonicalOwnAvatarPhotoTicket,
  OWN_AVATAR_PHOTO_TTL_SECONDS,
  OwnAvatarPhotoProofSchema,
  OwnAvatarPhotoRequestSchema,
  type OwnAvatarPhotoTicket,
  OwnAvatarPhotoTicketSchema,
  ownAvatarPhotoObjectKey,
} from '@sistemazero/core/own-persona-photo'
import { sha256Hex } from '@sistemazero/core/security'
import { LearningCreationContext } from '../creations/learning-creation-context'
import {
  OwnAvatarPhotoConflictError,
  OwnAvatarPhotoUnavailableError,
} from './own-avatar-photo.errors'

/** The reference is data; the repository must verify the persona origin in the same transaction. */
export function buildOwnAvatarPhotoTicket(input: {
  context: LearningCreationContext
  request: unknown
  expectedHeadRevision: number
  domainOrigin: OwnAvatarPhotoTicket['domainOrigin']
}) {
  const { context } = input
  if (!(context instanceof LearningCreationContext)) throw new OwnAvatarPhotoConflictError()
  const request = OwnAvatarPhotoRequestSchema.parse(input.request),
    acceptedAt = context.assertCurrent(),
    identity = context.identity,
    generationCreatedAt = context.authCreatedAtUTC6,
    ticket = OwnAvatarPhotoTicketSchema.parse({
      protocol: 'own-avatar-photo-v1',
      identity,
      generationCreatedAt,
      request,
      requestHash: sha256Hex(canonicalOwnAvatarPhotoRequest(request)),
      domainOrigin: input.domainOrigin,
      expectedHeadRevision: input.expectedHeadRevision,
      objectKey: ownAvatarPhotoObjectKey({
        identity,
        generationCreatedAt,
        operationId: request.operationId,
      }),
      acceptedAt: new Date(acceptedAt).toISOString(),
      expiresAt: new Date(acceptedAt + OWN_AVATAR_PHOTO_TTL_SECONDS * 1000).toISOString(),
    })
  context.assertCurrent()
  return { ticket, ticketHash: sha256Hex(canonicalOwnAvatarPhotoTicket(ticket)) }
}

/** Fresh identity may inspect an older byte admission; this does not renew its600s deadline. */
export function correlateOwnAvatarPhotoTicket(
  context: LearningCreationContext,
  input: unknown,
  ticketHash: string,
) {
  if (!(context instanceof LearningCreationContext)) throw new OwnAvatarPhotoConflictError()
  context.assertCurrent()
  const ticket = OwnAvatarPhotoTicketSchema.parse(input)
  if (
    ticketHash !== sha256Hex(canonicalOwnAvatarPhotoTicket(ticket)) ||
    ticket.requestHash !== sha256Hex(canonicalOwnAvatarPhotoRequest(ticket.request)) ||
    canonicalJson(ticket.identity) !== canonicalJson(context.identity) ||
    ticket.generationCreatedAt !== context.authCreatedAtUTC6
  )
    throw new OwnAvatarPhotoConflictError()
  context.assertCurrent()
  return ticket
}

function expectedPhotoUrls(ticket: OwnAvatarPhotoTicket, prefixes: readonly string[]) {
  const namespace = ticket.identity.kind === 'adult_account' ? 'avatar3d-adult' : 'avatar3d',
    keyPrefix = `community/${namespace}/`,
    tail = ticket.objectKey.slice(keyPrefix.length),
    result: URL[] = []
  for (const configured of prefixes) {
    try {
      const scoped =
          namespace === 'avatar3d-adult' && configured.endsWith('/avatar3d/')
            ? `${configured.slice(0, -'/avatar3d/'.length)}/avatar3d-adult/`
            : configured,
        prefix = new URL(scoped)
      if (
        !['http:', 'https:'].includes(prefix.protocol) ||
        prefix.username ||
        prefix.password ||
        prefix.search ||
        prefix.hash ||
        !prefix.pathname.endsWith(`/${namespace}/`)
      )
        continue
      result.push(new URL(tail.split('/').map(encodeURIComponent).join('/'), prefix))
    } catch {
      /* Invalid configuration is unavailable, never an unscoped allowlist. */
    }
  }
  if (!result.length) throw new OwnAvatarPhotoUnavailableError()
  return result
}

/** Proof metadata is measured by the private BFF producer; a public URL alone never suffices. */
export function verifyOwnAvatarPhotoProof(
  ticket: OwnAvatarPhotoTicket,
  ticketHash: string,
  input: unknown,
  prefixes: readonly string[],
) {
  const proof = OwnAvatarPhotoProofSchema.parse(input),
    expectedUrls = expectedPhotoUrls(ticket, prefixes)
  if (
    ticketHash !== sha256Hex(canonicalOwnAvatarPhotoTicket(ticket)) ||
    ticket.requestHash !== sha256Hex(canonicalOwnAvatarPhotoRequest(ticket.request)) ||
    proof.operationId !== ticket.request.operationId ||
    proof.ticketHash !== ticketHash ||
    proof.objectKey !== ticket.objectKey ||
    proof.sha256 !== ticket.request.sha256 ||
    proof.bytes !== ticket.request.bytes
  )
    throw new OwnAvatarPhotoConflictError()
  let sameUrl = false
  try {
    const actual = new URL(proof.photoUrl)
    sameUrl =
      !actual.username &&
      !actual.password &&
      !actual.search &&
      !actual.hash &&
      expectedUrls.some(
        (url) =>
          actual.origin === url.origin &&
          decodeURIComponent(actual.pathname) === decodeURIComponent(url.pathname),
      )
  } catch {
    sameUrl = false
  }
  if (!sameUrl) throw new OwnAvatarPhotoConflictError()
  return { proof, proofHash: sha256Hex(canonicalOwnAvatarPhotoProof(proof)) }
}
