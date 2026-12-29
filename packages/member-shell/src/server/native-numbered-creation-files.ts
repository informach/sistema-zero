import { documentoSonora } from '@sistemazero/core/activity-games/sonora'
import 'server-only'
import { createHash } from 'node:crypto'
import {
  canonicalJson,
  creationStorageKey,
  PINTA_INVENTORY_READER_VERSION,
  PINTA_PALETTE_LIBRARY_ITEM_ID,
} from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { FreeToolAccessReadReceiptSchema } from '@sistemazero/core/creations/free-tool-access'
import {
  NumberedCreationAckSchema,
  type NumberedCreationProof,
  NumberedCreationProofSchema,
  type NumberedCreationRequest,
  NumberedCreationRequestSchema,
  type NumberedCreationTicket,
  NumberedCreationTicketSchema,
} from '@sistemazero/core/creations/numbered-intent'
import { readVerifiedCreationGzip, UnverifiedGzipContent } from '@sistemazero/core/http/gzip-file'
import type { PedagogicalVerifiedContent } from '@sistemazero/core/pedagogical-events'
import { assetFromJson, assetToJson, MOLDA_LIMITS } from '@sistemazero/molda/assets'
import { readSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import {
  inspectPintaCausalDocument,
  MAX_PINTA_CAUSAL_DOCUMENT_BYTES,
  verifyWorkshopRuleSheets,
} from '@sistemazero/pinta/assets/causal'
import { z } from 'zod'
import type { SessionUser } from '../lib/types'
import { captureFreeToolAccessRead } from './free-tool-access-read'
import { verifiedPedagogicalContent } from './pedagogical-content-facts'
import {
  type r2GetObjectUgc,
  type r2PresignPutUgc,
  UGC_SHA256_CHECKSUM_HEADER,
  ugcSha256ChecksumBase64,
} from './r2'

const hash = z.string().regex(/^[a-f0-9]{64}$/),
  positive = z.number().int().positive(),
  target = z.strictObject({
    tool: z.enum(['pinta', 'molda', 'sonora']),
    itemId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
    operationId: z.uuid(),
  }),
  receipt = FreeToolAccessReadReceiptSchema,
  pendingEnvelope = z.strictObject({
    readReceipt: receipt,
    result: z.strictObject({
      state: z.literal('pending'),
      ticket: NumberedCreationTicketSchema,
      ticketHash: hash,
    }),
  }),
  reserveEnvelope = z.strictObject({
    readReceipt: receipt,
    result: z.object({
      revision: positive,
      formatVersion: positive,
      bytes: positive,
      storageKey: z.string(),
      parts: z.array(z.unknown()).max(128),
      numberedTicket: NumberedCreationTicketSchema,
      numberedTicketHash: hash,
      paletteTicket: z.unknown().optional(),
      studioSealTicket: z.unknown().optional(),
    }),
  })
const digest = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
const objectHash = (value: unknown) => digest(canonicalJson(value))
export class NativeNumberedFileInvalidError extends Error {
  readonly code = 'NATIVE_NUMBERED_FILE_INVALID'
  constructor() {
    super('O arquivo não corresponde à intenção aceita. O original foi preservado.')
  }
}
export class NativeNumberedFileUnavailableError extends Error {
  readonly code = 'NATIVE_NUMBERED_FILE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o arquivo guardado. Tente novamente.')
  }
}
export class NativeNumberedFileFormatError extends Error {
  readonly code = 'NATIVE_NUMBERED_FILE_FORMAT_UNSUPPORTED'
  constructor() {
    super(
      'Este envio exige um documento único de Pinta ou Molda em formato conhecido, sem partes externas.',
    )
  }
}
function invalid(): never {
  throw new NativeNumberedFileInvalidError()
}
function monolithic(ticket: NumberedCreationTicket) {
  if (
    ticket.parts.length ||
    ticket.totalBytes !== ticket.manifestBytes ||
    (ticket.tool === 'sonora' && ticket.metadata.formatVersion !== 1) ||
    (ticket.tool === 'pinta' &&
      (ticket.itemId === PINTA_PALETTE_LIBRARY_ITEM_ID ||
        ticket.metadata.formatVersion > PINTA_INVENTORY_READER_VERSION)) ||
    (ticket.tool === 'molda' &&
      ticket.metadata.formatVersion !== 1 &&
      ticket.metadata.formatVersion !== 2 &&
      // 3 = a cena com as versões nomeadas do Construtor (`sceneToJson` no passo B).
      ticket.metadata.formatVersion !== 3 &&
      // 4 = a cena com o plano, o registro, os créditos e a marca `noContact` do Inventor
      // (`INVENTOR_FORMATO`): o leitor aceita antes de o gravador escrever (passo A).
      ticket.metadata.formatVersion !== 4 &&
      // 5 = a cena com o trabalho do Arquiteto (`arquiteto` no topo, `ARQUITETO_FORMATO`), 17/12/2026.
      ticket.metadata.formatVersion !== 5 &&
      // 6 = a cena com o trabalho do Visionário (`visionario` no topo, `VISIONARIO_FORMATO`),
      // 18/12/2026.
      ticket.metadata.formatVersion !== 6)
  )
    throw new NativeNumberedFileFormatError()
}
type Capture = { raw: unknown; user: SessionUser; started: number; clock?: () => number }
/** Capacidade somente em memória: ticket aceito e fonte privada correlacionados, nunca um receipt genérico. */
class CapturedNativeNumberedCreation {
  #ticket: NumberedCreationTicket
  #ticketHash: string
  #read: ReturnType<typeof captureFreeToolAccessRead>
  #clock: () => number
  #last: number
  #closed = false
  private constructor(
    ticket: NumberedCreationTicket,
    ticketHash: string,
    read: ReturnType<typeof captureFreeToolAccessRead>,
    clock: () => number,
    started: number,
  ) {
    this.#ticket = structuredClone(ticket)
    this.#ticketHash = ticketHash
    this.#read = read
    this.#clock = clock
    this.#last = started
    this.assertIntentCurrent()
  }
  static capture(
    input: Capture,
    ticket: NumberedCreationTicket,
    ticketHash: string,
    expected: z.infer<typeof target>,
    operation: 'reserve' | 'read_own',
  ) {
    ticket = NumberedCreationTicketSchema.parse(ticket)
    expected = target.parse(expected)
    hash.parse(ticketHash)
    const originalClock = input.clock ?? Date.now
    let last = input.started,
      closed = false
    const clock = () => {
      const now = originalClock()
      if (closed || !Number.isFinite(input.started) || !Number.isFinite(now) || now < last) {
        closed = true
        invalid()
      }
      last = now
      return now
    }
    const raw = z.object({ readReceipt: receipt }).parse(input.raw),
      read = captureFreeToolAccessRead(
        raw.readReceipt,
        input.user,
        {
          resource: { kind: 'free_tool', tool: expected.tool },
          operation,
          catalogAudience: raw.readReceipt.request.selection.catalogAudience,
        },
        input.started,
        clock,
      ),
      identity = read.receipt.identity,
      id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
      audience = identity.kind === 'adult_account' ? 'adult' : 'kids'
    if (
      objectHash(ticket) !== ticketHash ||
      canonicalJson(ticket.identity) !== canonicalJson(identity) ||
      ticket.authCreatedAtUTC6 !== read.receipt.generationCreatedAt ||
      ticket.operationId !== expected.operationId ||
      ticket.tool !== expected.tool ||
      ticket.itemId !== expected.itemId ||
      ticket.storageKey !==
        canonicalCreationObjectKey(
          identity,
          creationStorageKey(id, ticket.tool, ticket.itemId, ticket.revision, audience),
        )
    )
      invalid()
    monolithic(ticket)
    read.assertCurrent()
    return new CapturedNativeNumberedCreation(ticket, ticketHash, read, clock, input.started)
  }
  get ticket() {
    return structuredClone(this.#ticket)
  }
  get ticketHash() {
    return this.#ticketHash
  }
  assertSigningCurrent() {
    this.#read.assertCurrent()
    return this.assertIntentCurrent()
  }
  /** A leitura dos bytes tem o prazo aceito próprio; não renova nem reaproveita a prova Auth expirada. */
  assertIntentCurrent() {
    const now = this.#clock()
    if (
      this.#closed ||
      !Number.isFinite(now) ||
      now < this.#last ||
      now < Date.parse(this.#ticket.acceptedAt) ||
      now >= Date.parse(this.#ticket.expiresAt)
    ) {
      this.#closed = true
      invalid()
    }
    this.#last = now
    return now
  }
}

// Consumers may name the nominal capability, but cannot call its low-level
// factory with an unrelated ticket and a generic FREE receipt.
export type { CapturedNativeNumberedCreation }
/** expected é calculado independentemente pelo BFF a partir do comando capturado e limites exatos. */
export function captureNativeNumberedReservation(
  input: Capture & { expected: NumberedCreationRequest; catalogAudience: 'kids' | 'adult' },
) {
  try {
    const parsed = reserveEnvelope.parse(input.raw),
      expected = NumberedCreationRequestSchema.parse(input.expected),
      ticket = parsed.result.numberedTicket,
      { acceptance, ...request } = expected
    if (expected.parts.length || acceptance.parts.length) throw new NativeNumberedFileFormatError()
    if (
      ticket.requestHash !== objectHash(expected) ||
      ticket.baseRevision !== expected.baseRevision ||
      ticket.gzipSha256 !== acceptance.gzipSha256 ||
      ticket.metadata.name !== request.name ||
      ticket.metadata.kind !== request.kind ||
      ticket.metadata.itemUpdatedAt !== request.itemUpdatedAt ||
      ticket.metadata.formatVersion !== request.formatVersion ||
      ticket.metadata.maxReadFormatVersion !== request.maxReadFormatVersion ||
      ticket.metadata.thumbSha256 !== request.thumbSha256 ||
      ticket.metadata.contentFingerprint !== request.contentFingerprint ||
      ticket.manifestBytes !== request.bytes ||
      parsed.result.revision !== ticket.revision ||
      parsed.result.formatVersion !== ticket.metadata.formatVersion ||
      parsed.result.bytes !== ticket.manifestBytes ||
      parsed.result.storageKey !== ticket.storageKey ||
      parsed.result.parts.length ||
      parsed.result.paletteTicket !== undefined ||
      parsed.result.studioSealTicket !== undefined ||
      parsed.readReceipt.request.selection.catalogAudience !== input.catalogAudience
    )
      invalid()
    return CapturedNativeNumberedCreation.capture(
      input,
      ticket,
      parsed.result.numberedTicketHash,
      { tool: expected.tool, itemId: expected.itemId, operationId: acceptance.operationId },
      'reserve',
    )
  } catch (error) {
    if (error instanceof NativeNumberedFileFormatError) throw error
    throw new NativeNumberedFileInvalidError()
  }
}
export function captureNativeNumberedIntent(
  input: Capture & {
    expected: z.infer<typeof target> & { catalogAudience: 'kids' | 'adult'; ticketHash?: string }
  },
) {
  try {
    const parsed = pendingEnvelope.parse(input.raw),
      expected = target.parse({
        tool: input.expected.tool,
        itemId: input.expected.itemId,
        operationId: input.expected.operationId,
      })
    if (
      parsed.readReceipt.request.selection.catalogAudience !== input.expected.catalogAudience ||
      (input.expected.ticketHash !== undefined &&
        parsed.result.ticketHash !== input.expected.ticketHash)
    )
      invalid()
    return CapturedNativeNumberedCreation.capture(
      input,
      parsed.result.ticket,
      parsed.result.ticketHash,
      expected,
      'read_own',
    )
  } catch (error) {
    if (error instanceof NativeNumberedFileFormatError) throw error
    throw new NativeNumberedFileInvalidError()
  }
}
export async function signNativeNumberedUpload(input: {
  intent: CapturedNativeNumberedCreation
  presignPut: typeof r2PresignPutUgc
}) {
  try {
    if (!(input.intent instanceof CapturedNativeNumberedCreation)) invalid()
    const at = input.intent.assertSigningCurrent(),
      ticket = input.intent.ticket,
      expiresInSeconds = Math.min(600, Math.floor((Date.parse(ticket.expiresAt) - at) / 1000))
    if (expiresInSeconds < 1) invalid()
    const uploadUrl = await input.presignPut({
      key: ticket.storageKey,
      contentType: 'application/gzip',
      contentLength: ticket.manifestBytes,
      checksumSha256: ticket.gzipSha256,
      criarUmaVez: true,
      signingDate: new Date(at),
      expiresInSeconds,
    })
    input.intent.assertSigningCurrent()
    return {
      revision: ticket.revision,
      formatVersion: ticket.metadata.formatVersion,
      bytes: ticket.manifestBytes,
      operationId: ticket.operationId,
      expiresAt: ticket.expiresAt,
      uploadUrl,
      method: 'PUT' as const,
      headers: {
        'content-type': 'application/gzip',
        'if-none-match': '*',
        [UGC_SHA256_CHECKSUM_HEADER]: ugcSha256ChecksumBase64(ticket.gzipSha256),
      },
      parts: [],
    }
  } catch (error) {
    if (
      error instanceof NativeNumberedFileInvalidError ||
      error instanceof NativeNumberedFileFormatError
    )
      throw error
    throw new NativeNumberedFileUnavailableError()
  }
}
async function documentMatches(text: string, ticket: NumberedCreationTicket) {
  if (ticket.tool === 'pinta') {
    const document = inspectPintaCausalDocument(text, {
      itemId: ticket.itemId,
      kind: ticket.metadata.kind,
      formatVersion: ticket.metadata.formatVersion,
      allowRegions: true,
      allowWorkshop: PINTA_INVENTORY_READER_VERSION >= 8,
    })
    if (
      !document ||
      !(await verifyWorkshopRuleSheets(document)) ||
      document.asset.name !== ticket.metadata.name ||
      new Date(document.asset.updatedAt).toISOString() !== ticket.metadata.itemUpdatedAt
    )
      invalid()
    return verifiedPedagogicalContent('pinta', document.asset, text, document.authorial)
  }
  const raw: unknown = JSON.parse(text)
  if (ticket.tool === 'sonora') {
    const doc = documentoSonora.parse(raw)
    if (
      doc.musica.id !== ticket.itemId ||
      `sonora-${doc.musica.band}` !== ticket.metadata.kind ||
      doc.musica.nome.trim() !== ticket.metadata.name ||
      ticket.metadata.formatVersion !== 1
    )
      invalid()
    return
  }
  if (ticket.metadata.formatVersion === 1) {
    const asset = assetFromJson(raw)
    if (
      !asset ||
      canonicalJson(assetToJson(asset)) !== canonicalJson(raw) ||
      asset.id !== ticket.itemId ||
      asset.kind !== ticket.metadata.kind ||
      asset.name !== ticket.metadata.name ||
      new Date(asset.updatedAt).toISOString() !== ticket.metadata.itemUpdatedAt
    )
      invalid()
    return verifiedPedagogicalContent('molda', asset, text, assetToJson(asset))
  } else {
    const read = readSceneDocument(raw)
    if (read.status !== 'valid') invalid()
    const document = read.document
    const canonical = sceneToJson(document)
    if (
      // A declarada pode ficar ACIMA da do JSON (18/12/2026): a criação livre declara a geração do
      // documento com o piso do passo publicado (`moldaDeclaredFormatVersion`), e a criança que
      // apagou a última versão manda um JSON 2 para um item que a conta tem em 3/4/5/6. O documento
      // nunca fica acima da declarada (um leitor antigo o abriria cortado); o teto é o
      // `monolithic` (1 a 6, o que o Molda lê).
      canonical.formatVersion > ticket.metadata.formatVersion ||
      canonicalJson(canonical) !== canonicalJson(raw) ||
      document.id !== ticket.itemId ||
      document.kind !== ticket.metadata.kind ||
      document.name !== ticket.metadata.name ||
      new Date(document.updatedAt).toISOString() !== ticket.metadata.itemUpdatedAt
    )
      invalid()
    return verifiedPedagogicalContent('molda', document, text, canonical)
  }
}
/** Só lê os bytes do endereço aceito. O chamador confirma depois com nova fonte Auth atual. */
export async function verifyNativeNumberedUpload(input: {
  intent: CapturedNativeNumberedCreation
  onVerifiedContent?: (content: PedagogicalVerifiedContent) => void
  open: typeof r2GetObjectUgc
  signal: AbortSignal
}): Promise<NumberedCreationProof> {
  let signal = input.signal
  try {
    signal.throwIfAborted()
    if (!(input.intent instanceof CapturedNativeNumberedCreation)) invalid()
    const at = input.intent.assertIntentCurrent(),
      ticket = input.intent.ticket,
      remaining = Math.ceil(Date.parse(ticket.expiresAt) - at)
    signal = AbortSignal.any([signal, AbortSignal.timeout(remaining)])
    const blob = await input.open(ticket.storageKey, signal)
    if (!blob) invalid()
    try {
      signal.throwIfAborted()
      input.intent.assertIntentCurrent()
    } catch (error) {
      // A resposta R2 pode chegar junto do abort, antes de o leitor limitado assumir o stream.
      await blob.body.cancel().catch(() => undefined)
      throw error
    }
    const verified = await readVerifiedCreationGzip(
      blob,
      { bytes: ticket.manifestBytes, sha256: ticket.gzipSha256 },
      {
        compressedBytes: 40 * 1024 * 1024,
        jsonBytes:
          ticket.tool === 'sonora'
            ? 1024 * 1024
            : ticket.tool === 'pinta'
              ? MAX_PINTA_CAUSAL_DOCUMENT_BYTES
              : MOLDA_LIMITS.maxDocumentBytes,
      },
      signal,
    )
    input.intent.assertIntentCurrent()
    try {
      const content = await documentMatches(verified.text, ticket)
      if (content) input.onVerifiedContent?.(content)
    } catch {
      signal.throwIfAborted()
      throw new NativeNumberedFileInvalidError()
    }
    signal.throwIfAborted()
    input.intent.assertIntentCurrent()
    return NumberedCreationProofSchema.parse({
      operationId: ticket.operationId,
      ticketHash: input.intent.ticketHash,
      gzipSha256: verified.sha256,
      jsonSha256: digest(verified.text),
      manifestBytes: verified.gzip.byteLength,
      verifiedFormatVersion: ticket.metadata.formatVersion,
      parts: [],
    })
  } catch (error) {
    input.signal.throwIfAborted()
    if (
      signal.aborted ||
      error instanceof NativeNumberedFileInvalidError ||
      error instanceof UnverifiedGzipContent ||
      error instanceof SyntaxError
    )
      throw new NativeNumberedFileInvalidError()
    throw new NativeNumberedFileUnavailableError()
  }
}
/** ACK só é publicado após uma leitura Auth nova; não renova a intenção antiga. */
export function readNativeNumberedConfirmation(
  input: Capture & {
    intent: CapturedNativeNumberedCreation
    proof: NumberedCreationProof
    catalogAudience: 'kids' | 'adult'
  },
) {
  try {
    const raw = z
        .strictObject({
          readReceipt: receipt,
          result: z.object({
            item: NumberedCreationAckSchema.shape.item,
            numberedAck: NumberedCreationAckSchema,
          }),
        })
        .parse(input.raw),
      ticket = input.intent.ticket,
      proof = NumberedCreationProofSchema.parse(input.proof),
      ack = raw.result.numberedAck,
      current = captureFreeToolAccessRead(
        raw.readReceipt,
        input.user,
        {
          resource: { kind: 'free_tool', tool: ticket.tool },
          operation: 'confirm_accepted',
          catalogAudience: input.catalogAudience,
        },
        input.started,
        input.clock,
      )
    if (
      canonicalJson(current.receipt.identity) !== canonicalJson(ticket.identity) ||
      current.receipt.generationCreatedAt !== ticket.authCreatedAtUTC6 ||
      ack.operationId !== ticket.operationId ||
      proof.operationId !== ticket.operationId ||
      proof.ticketHash !== input.intent.ticketHash ||
      proof.gzipSha256 !== ticket.gzipSha256 ||
      proof.manifestBytes !== ticket.manifestBytes ||
      proof.verifiedFormatVersion !== ticket.metadata.formatVersion ||
      proof.parts.length !== 0 ||
      ack.ticketHash !== input.intent.ticketHash ||
      ack.proofHash !== objectHash(proof) ||
      ack.item.tool !== ticket.tool ||
      ack.item.itemId !== ticket.itemId ||
      ack.item.revision !== ticket.revision ||
      ack.item.bytes !== ticket.totalBytes ||
      ack.item.name !== ticket.metadata.name ||
      ack.item.kind !== ticket.metadata.kind ||
      ack.item.formatVersion !== ticket.metadata.formatVersion ||
      ack.item.itemUpdatedAt !== ticket.metadata.itemUpdatedAt ||
      objectHash(ack.item.thumb) !== ticket.metadata.thumbSha256 ||
      (ack.item.contentFingerprint ?? null) !== ticket.metadata.contentFingerprint ||
      Date.parse(ack.item.syncedAt) < Date.parse(ticket.acceptedAt) ||
      Date.parse(ack.item.syncedAt) >= Date.parse(ticket.expiresAt) ||
      canonicalJson(raw.result.item) !== canonicalJson(ack.item)
    )
      invalid()
    current.assertCurrent()
    return { item: ack.item }
  } catch {
    throw new NativeNumberedFileInvalidError()
  }
}
