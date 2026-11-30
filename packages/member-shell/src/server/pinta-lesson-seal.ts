import 'server-only'
import { creationStorageKey } from '@sistemazero/core/creations'
import {
  PintaLessonDraftTicketSchema,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { CREATION_BLOB_CONTENT_TYPE } from './creation-download'
import { readVerifiedCreationGzip } from './pinta-causal-content'
import type { PintaCausalStorage } from './pinta-causal-proof'

export class PintaLessonSealError extends Error {
  constructor() {
    super(
      'Não consegui confirmar o desenho completo para guardar na conta. Seus dados foram mantidos.',
    )
  }
}

/** Reuses the canonical gzip reader and R2 conditional writer; no new serialization or causal queue. */
export async function sealPintaLessonDraft(
  storage: PintaCausalStorage,
  raw: unknown,
  ownerSignal: AbortSignal,
) {
  const parsed = PintaLessonDraftTicketSchema.safeParse(raw)
  if (!parsed.success) throw new PintaLessonSealError()
  const ticket = parsed.data
  const lifetime = new AbortController()
  const signal = AbortSignal.any([ownerSignal, lifetime.signal, AbortSignal.timeout(50_000)])
  const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
  const open = (key: string) => {
    signal.throwIfAborted()
    const pending = storage.open(key, signal)
    void pending.then(
      (blob) => {
        if (signal.aborted && blob) void blob.body.cancel(signal.reason).catch(() => {})
      },
      () => {},
    )
    return owned(() => pending)
  }
  const read = async (key: string) => {
    const blob = await open(key)
    if (!blob) return null
    const verified = await owned(() =>
      readVerifiedCreationGzip(
        blob,
        { bytes: ticket.bytes },
        {
          compressedBytes: 40 * 1024 * 1024,
          jsonBytes: MAX_PINTA_LESSON_DOCUMENT_BYTES,
        },
        signal,
      ),
    )
    const document = await owned(() => readPintaLessonDocument(verified.text))
    if (!document.ok || document.root.name !== ticket.name || document.root.kind !== ticket.kind)
      throw new PintaLessonSealError()
    const fingerprint = await owned(() => pintaLessonDocumentFingerprint(document))
    if (!fingerprint || fingerprint !== ticket.contentFingerprint) throw new PintaLessonSealError()
    return verified
  }
  try {
    signal.throwIfAborted()
    const key = pintaLessonDraftSealedKey(
      ticket.userId,
      ticket.blockId,
      ticket.revision,
      ticket.audience,
    )
    // A retry can finish after the browser PUT has expired or its temporary object was cleaned.
    let winner = await read(key)
    if (!winner) {
      const staged = await read(
        creationStorageKey(
          ticket.userId,
          'lesson-pinta',
          ticket.blockId,
          ticket.revision,
          ticket.audience,
        ),
      )
      if (!staged) throw new PintaLessonSealError()
      const created = await owned(() =>
        storage.create({ key, body: staged.gzip, contentType: CREATION_BLOB_CONTENT_TYPE }, signal),
      )
      winner = created ? staged : await read(key)
      if (!winner) throw new PintaLessonSealError()
    }
    signal.throwIfAborted()
    return { ticket, sha256: winner.sha256 }
  } catch {
    if (ownerSignal.aborted) throw ownerSignal.reason
    throw new PintaLessonSealError()
  } finally {
    lifetime.abort()
  }
}
