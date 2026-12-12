import 'server-only'
import { creationStorageKey, PINTA_PALETTE_LIBRARY_ITEM_ID } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { FreeToolAccessReadReceiptSchema } from '@sistemazero/core/creations/free-tool-access'
import {
  resolveCreationPartKey,
  type StudioSealedLocator,
  StudioSealedPartRefSchema,
  StudioSealedReceiptSchema,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import type { SessionUser } from '../lib/types'
import { signCreationDownload } from './creation-download'
import { captureFreeToolAccessRead, type FreeToolReadObservation } from './free-tool-access-read'
import type { r2PresignGetUgc } from './r2'

const tool = z.enum(['pinta', 'studio', 'molda']),
  itemId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  positive = z.number().int().positive(),
  hash = z.string().regex(/^[a-f0-9]{64}$/),
  part = z.union([
    z.strictObject({ hash, bytes: positive, rev: positive, storageKey: z.string() }),
    StudioSealedPartRefSchema.extend({ storageKey: z.string() }),
  ]),
  summary = z.strictObject({
    tool,
    itemId,
    name: z.string(),
    kind: z.string(),
    itemUpdatedAt: z.iso.datetime(),
    revision: positive,
    formatVersion: positive,
    bytes: positive,
    thumb: z.string().nullable(),
    syncedAt: z.iso.datetime(),
    contentFingerprint: z.string().nullable().optional(),
    deletedAt: z.null().optional(),
  }),
  envelope = z.strictObject({
    readReceipt: FreeToolAccessReadReceiptSchema,
    result: z.strictObject({
      storageKey: z.string(),
      revision: positive,
      bytes: positive,
      summary,
      parts: z.array(part).max(128),
      studioSealReceipt: StudioSealedReceiptSchema.optional(),
    }),
  })

/**
 * A resposta do Members aponta para um arquivo fora do item conferido (chave de outro sujeito, de
 * outro item ou parte repetida). Multiplayer 6.4b: a sala online distingue esta recusa (a cópia não
 * serve) da leitura que expirou ou do Members fora (indisponível). Para os outros leitores nada muda:
 * continua um `Error` sem `code`.
 */
export class NativeCreationReferenceError extends Error {
  constructor() {
    super('A referência do arquivo não corresponde ao item conferido.')
    this.name = 'NativeCreationReferenceError'
  }
}

/** Only a private Members response. The generic FREE receipt alone never signs a file. */
export async function signNativeCreationDownload(input: {
  raw: unknown
  user: SessionUser
  actor?: LearningDeliveryActor
  expected: {
    tool: z.infer<typeof tool>
    itemId: string
    catalogAudience: 'kids' | 'adult'
    studioReader?: string
  }
  started: number
  observation?: FreeToolReadObservation
  presignGet: typeof r2PresignGetUgc
  clock?: () => number
}) {
  // Parsing owns a deep copy; no browser/caller mutation can change a later signature.
  const parsed = envelope.parse(input.raw),
    expected = structuredClone(input.expected),
    read = captureFreeToolAccessRead(
      parsed.readReceipt,
      input.user,
      {
        resource: { kind: 'free_tool', tool: expected.tool },
        operation: 'export_own',
        catalogAudience: expected.catalogAudience,
      },
      input.started,
      input.clock,
      input.actor,
      input.observation,
    ),
    ticket = parsed.result,
    identity = read.receipt.identity,
    id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    audience = identity.kind === 'adult_account' ? 'adult' : 'kids',
    locator: StudioSealedLocator & { tool: z.infer<typeof tool> } = {
      userId: id,
      audience,
      tool: expected.tool,
      itemId: itemId.parse(expected.itemId),
    },
    project = (key: string) => canonicalCreationObjectKey(identity, key),
    invalid = () => {
      throw new NativeCreationReferenceError()
    }
  if (
    ticket.summary.tool !== expected.tool ||
    ticket.summary.itemId !== locator.itemId ||
    ticket.summary.revision !== ticket.revision ||
    ticket.summary.bytes !== ticket.bytes ||
    new Set(ticket.parts.map((entry) => entry.hash)).size !== ticket.parts.length
  )
    invalid()
  if (ticket.studioSealReceipt) {
    if (
      expected.tool !== 'studio' ||
      ticket.storageKey !==
        project(studioSealedBlobKey(locator, ticket.studioSealReceipt.nonce, 'sealed'))
    )
      invalid()
  } else {
    const numbered = project(
      creationStorageKey(id, expected.tool, locator.itemId, ticket.revision, audience),
    )
    if (ticket.storageKey !== numbered) {
      // Palette CAS stores the accepted nonce in its exact persisted sealed reference.
      const prefix = numbered.slice(0, numbered.lastIndexOf('/') + 1),
        suffix = ticket.storageKey.startsWith(prefix) ? ticket.storageKey.slice(prefix.length) : ''
      if (
        expected.tool !== 'pinta' ||
        locator.itemId !== PINTA_PALETTE_LIBRARY_ITEM_ID ||
        !new RegExp(`^units/[0-9a-f-]{36}/${ticket.revision}\\.sealed\\.gz$`).test(suffix) ||
        ticket.parts.length
      )
        invalid()
    }
  }
  for (const reference of ticket.parts) {
    if (
      ('rev' in reference && reference.rev > ticket.revision) ||
      ticket.storageKey === reference.storageKey ||
      reference.storageKey !== project(resolveCreationPartKey(locator, reference))
    )
      invalid()
  }
  read.assertCurrent()
  const result = await signCreationDownload(
    async (key, options) => {
      read.assertCurrent()
      const signed = await input.presignGet(key, options)
      read.assertCurrent()
      return signed
    },
    ticket,
    expected.studioReader ? { reader: expected.studioReader, locator } : undefined,
    identity,
  )
  read.assertCurrent()
  return result
}
