/** Bytes are read only after the authoring service has freshly authorized the staff/lesson. */
import { ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import { readVerifiedCreationGzip } from '@sistemazero/core/http/gzip-file'
import { galleryStudioStorageBaseURL } from '@sistemazero/core/learning'
import {
  type PintaLessonModel,
  PintaLessonModelSchema,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { GallerySourceUnavailableError } from '../../domain/learning/gallery-source.errors'
import { privateSnapshotURL } from './private-snapshot-reader'

export class PintaLessonModelSourceService {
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
  /** Returns only the canonical small reference; the complete document never enters a draft JSON command. */
  async load(raw: unknown, signedURL: string, ownerSignal: AbortSignal): Promise<PintaLessonModel> {
    ownerSignal.throwIfAborted()
    if (!this.base) throw new GallerySourceUnavailableError()
    const parsed = PintaLessonModelSchema.safeParse(raw)
    if (!parsed.success || typeof signedURL !== 'string' || signedURL.length > 8192)
      throw new ValidationError('A referência do modelo didático não confere.')
    const model = parsed.data
    const url = privateSnapshotURL(this.base, {
      storageKey: pintaLessonModelKey(model.sha256),
      url: signedURL,
    })
    const lifetime = new AbortController()
    const signal = AbortSignal.any([ownerSignal, lifetime.signal, AbortSignal.timeout(50_000)])
    const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
    let response: Response | undefined
    try {
      response = await awaitWithSignal(
        () =>
          this.request(url, { signal, redirect: 'error', credentials: 'omit', cache: 'no-store' }),
        signal,
        (late) => {
          void late.body?.cancel().catch(() => {})
        },
      )
      if (!response.ok || !response.body || (response.url && response.url !== url))
        throw new GallerySourceUnavailableError()
      const length = response.headers.get('content-length')
      const blob = {
        body: response.body,
        contentLength: length === null ? null : Number(length),
        contentType: response.headers.get('content-type'),
      }
      const file = await owned(() =>
        readVerifiedCreationGzip(
          blob,
          { bytes: model.bytes, sha256: model.sha256 },
          { compressedBytes: 40 * 1024 * 1024, jsonBytes: MAX_PINTA_LESSON_DOCUMENT_BYTES },
          signal,
        ),
      )
      const document = await owned(() => readPintaLessonDocument(file.text))
      if (
        !document.ok ||
        document.root.id !== model.root.id ||
        document.root.name !== model.root.name ||
        document.root.kind !== model.root.kind
      )
        throw new ValidationError(
          'O modelo e todas as suas peças precisam estar completos e compatíveis.',
        )
      const fingerprint = await owned(() => pintaLessonDocumentFingerprint(document))
      if (!fingerprint || fingerprint !== model.contentFingerprint)
        throw new ValidationError('O modelo recebido difere do desenho confirmado.')
      signal.throwIfAborted()
      return model
    } catch (error) {
      if (ownerSignal.aborted) throw ownerSignal.reason
      if (error instanceof ValidationError || error instanceof GallerySourceUnavailableError)
        throw error
      throw new GallerySourceUnavailableError()
    } finally {
      lifetime.abort()
      if (response?.body && !response.body.locked) void response.body.cancel().catch(() => {})
    }
  }
}
