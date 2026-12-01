import 'server-only'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { CREATION_BLOB_CONTENT_TYPE } from './creation-download'
import { readVerifiedCreationGzip } from './pinta-causal-content'
import type { PintaCausalStorage } from './pinta-causal-proof'

export interface PintaLessonFileExpectation {
  bytes: number
  name: string
  kind: string
  contentFingerprint: string
  rootId?: string
  sha256?: string
}

/** One gzip, UTF8, native closure and fingerprint admission for account drafts and didactic models. */
export async function readVerifiedPintaLessonGzip(
  blob: Parameters<typeof readVerifiedCreationGzip>[0],
  expected: PintaLessonFileExpectation,
  signal: AbortSignal,
) {
  const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
  const verified = await owned(() =>
    readVerifiedCreationGzip(
      blob,
      { bytes: expected.bytes },
      {
        compressedBytes: 40 * 1024 * 1024,
        jsonBytes: MAX_PINTA_LESSON_DOCUMENT_BYTES,
      },
      signal,
    ),
  )
  const document = await owned(() => readPintaLessonDocument(verified.text))
  if (
    !document.ok ||
    document.root.name !== expected.name ||
    document.root.kind !== expected.kind ||
    (expected.rootId !== undefined && document.root.id !== expected.rootId) ||
    (expected.sha256 !== undefined && verified.sha256 !== expected.sha256)
  )
    throw Error('Invalid complete lesson file')
  const fingerprint = await owned(() => pintaLessonDocumentFingerprint(document))
  if (!fingerprint || fingerprint !== expected.contentFingerprint)
    throw Error('Changed complete lesson file')
  return { ...verified, document, fingerprint }
}

/** Server-derived keys only. Conditional creation never overwrites an incompatible winner. */
export async function sealVerifiedPintaLessonFile(
  storage: PintaCausalStorage,
  keys: { staged: string; final: string },
  expected: PintaLessonFileExpectation,
  ownerSignal: AbortSignal,
) {
  const lifetime = new AbortController()
  const signal = AbortSignal.any([ownerSignal, lifetime.signal, AbortSignal.timeout(50_000)])
  const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
  const read = async (key: string) => {
    signal.throwIfAborted()
    const pending = storage.open(key, signal)
    void pending.then(
      (blob) => {
        if (signal.aborted && blob) void blob.body.cancel(signal.reason).catch(() => {})
      },
      () => {},
    )
    const blob = await owned(() => pending)
    return blob ? readVerifiedPintaLessonGzip(blob, expected, signal) : null
  }
  try {
    signal.throwIfAborted()
    let winner = await read(keys.final)
    if (!winner) {
      const staged = await read(keys.staged)
      if (!staged) throw Error('Missing complete lesson file')
      const created = await owned(() =>
        storage.create(
          { key: keys.final, body: staged.gzip, contentType: CREATION_BLOB_CONTENT_TYPE },
          signal,
        ),
      )
      winner = created ? staged : await read(keys.final)
      if (!winner) throw Error('Missing immutable lesson winner')
    }
    signal.throwIfAborted()
    return winner
  } finally {
    lifetime.abort()
  }
}
