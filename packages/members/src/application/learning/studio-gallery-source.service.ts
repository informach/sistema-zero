import { ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  GALLERY_STUDIO_SOURCE_LIMITS,
  GalleryStudioSourceSchema,
  type GallerySubmissionItem,
  galleryStudioStorageBaseURL,
  materializeStudioGallerySnapshot,
} from '@sistemazero/core/learning'
import { refinePythonProjectDocument } from '@sistemazero/studio/python-project-validation'
import { GallerySourceUnavailableError } from '../../domain/learning/gallery-source.errors'
import { createBoundedPrivateSnapshotReader, privateSnapshotURL } from './private-snapshot-reader'

/** Downloads only exact keys from a freshly authorized delivery plan and a configured origin.
 * Presigned URLs arrive exclusively through the member-shell HMAC endpoint, never a public body. */
export class StudioGallerySourceService {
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

  async load(raw: unknown, item: GallerySubmissionItem, ownerSignal: AbortSignal) {
    ownerSignal.throwIfAborted()
    const itemId = item.itemId
    const base = this.base
    if (!base) throw new GallerySourceUnavailableError()
    const parsed = GalleryStudioSourceSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Referência inválida para a cópia do projeto.')
    const reference = parsed.data
    if (
      reference.itemId !== item.itemId ||
      reference.revision !== item.revision ||
      reference.source.storageKey !== item.storageKey ||
      reference.parts.length !== item.parts.length ||
      reference.parts.some(
        (part) =>
          !item.parts.some(
            (expected) => expected.hash === part.hash && expected.storageKey === part.storageKey,
          ),
      )
    )
      throw new ValidationError('A referência não corresponde ao projeto escolhido.')
    // Validate EVERY URL before any network operation, including currently unreferenced parts.
    const sourceURL = privateSnapshotURL(base, reference.source)
    const partURLs = new Map(
      reference.parts.map((part) => [part.hash, privateSnapshotURL(base, part)]),
    )
    const usedParts = new Set<string>()
    const lifetime = new AbortController()
    const signal = AbortSignal.any([ownerSignal, lifetime.signal])
    const read = createBoundedPrivateSnapshotReader(this.request, GALLERY_STUDIO_SOURCE_LIMITS)
    try {
      const document = await materializeStudioGallerySnapshot({
        signal,
        readMain: (readingSignal) => read(sourceURL, readingSignal),
        readPart: (hash, readingSignal) => {
          const url = partURLs.get(hash)
          if (!url) throw new ValidationError('A cópia está sem uma imagem do projeto.')
          usedParts.add(hash)
          return read(url, readingSignal)
        },
      })
      if (usedParts.size !== partURLs.size)
        throw new ValidationError('As partes da cópia não correspondem ao manifesto do projeto.')
      const project = await awaitWithSignal(() => refinePythonProjectDocument(document), signal)
      if (project.id !== itemId) throw new ValidationError('A cópia pertence a outro projeto.')
      return project
    } catch (error) {
      if (signal.aborted) throw signal.reason
      if (error instanceof ValidationError || error instanceof GallerySourceUnavailableError)
        throw error
      // Do not log or reflect native fetch errors containing private presigned query strings.
      throw new GallerySourceUnavailableError()
    } finally {
      lifetime.abort()
    }
  }
}
