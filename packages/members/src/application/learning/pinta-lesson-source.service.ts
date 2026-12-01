/** Reads the bytes of an already authorized immutable lesson copy; never a personal-gallery head. */
import { createHash } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  galleryStudioStorageBaseURL,
  pintaLessonDeliveryForOwner,
} from '@sistemazero/core/learning'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { z } from 'zod'
import { GallerySourceUnavailableError } from '../../domain/learning/gallery-source.errors'
import { createBoundedPrivateSnapshotReader, privateSnapshotURL } from './private-snapshot-reader'

const Location = z.strictObject({
  storageKey: z.string().min(1).max(512),
  url: z.string().min(1).max(8192),
})

export class PintaLessonSourceService {
  private readonly base?: URL
  private readonly request: typeof fetch
  constructor(
    options: { storageBaseURL?: string; allowLoopbackHttp?: boolean; request?: typeof fetch } = {},
  ) {
    this.base = options.storageBaseURL
      ? galleryStudioStorageBaseURL(options.storageBaseURL, options.allowLoopbackHttp)
      : undefined
    this.request = options.request ?? fetch
  }

  /** The delivery service owns the fresh account/profile/audience/block/revision checks. */
  async load(
    raw: unknown,
    snapshot: unknown,
    owner: { userId: string; blockId: string },
    ownerSignal: AbortSignal,
  ) {
    ownerSignal.throwIfAborted()
    if (!this.base) throw new GallerySourceUnavailableError()
    const delivery = pintaLessonDeliveryForOwner(snapshot, owner)
    const location = Location.safeParse(raw)
    if (!delivery || !location.success || location.data.storageKey !== delivery.source.storageKey)
      throw new ValidationError('A referência não corresponde à cópia do desenho desta aula.')
    const url = privateSnapshotURL(this.base, location.data)
    const lifetime = new AbortController()
    const signal = AbortSignal.any([ownerSignal, lifetime.signal])
    const read = createBoundedPrivateSnapshotReader(this.request, {
      compressedBytes: 40 * 1024 * 1024,
      jsonBytes: MAX_PINTA_LESSON_DOCUMENT_BYTES,
    })
    try {
      const bytes = await read(url, signal)
      let json: string
      try {
        json = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      } catch {
        throw new ValidationError('O arquivo do desenho contém texto inválido.')
      }
      const document = await awaitWithSignal(() => readPintaLessonDocument(json), signal)
      if (!document.ok)
        throw new ValidationError(
          'O desenho e todas as suas peças precisam estar completos e compatíveis.',
        )
      const fingerprint = await awaitWithSignal(
        () => pintaLessonDocumentFingerprint(document),
        signal,
      )
      if (!fingerprint) throw new GallerySourceUnavailableError()
      return {
        document,
        fingerprint,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        bytes: bytes.byteLength,
      }
    } catch (error) {
      if (signal.aborted) throw signal.reason
      if (error instanceof ValidationError || error instanceof GallerySourceUnavailableError)
        throw error
      // A native fetch error may contain the private URL and its signing query.
      throw new GallerySourceUnavailableError()
    } finally {
      lifetime.abort()
    }
  }
}
