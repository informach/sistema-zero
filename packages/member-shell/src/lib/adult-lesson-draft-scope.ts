import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import { type CreationSource, createSubjectLessonDraftCloud } from './canonical-creations-cloud'
import type { FetchLike } from './creations-cloud'
import { createStoredSyncedMarks, type SyncedMarks } from './creations-sync'
import { creatorStorageNamespace } from './creator-storage-namespace'
import { LEARNING_PROFILE_QUERY } from './learning-profile-selection'
import type { LessonDraftChannel, LessonDraftRemote } from './lesson-draft-cloud'
import { createLessonDraftCloud, type KidsLessonDraftCloud } from './lesson-draft-transport'

function changed(): never {
  throw Object.assign(new Error('A sessão mudou. Abra esta aula novamente.'), {
    code: 'VIEWER_MISMATCH',
  })
}

/** Uma montagem, uma origem. Fechar é terminal, inclusive quando A volta depois de B. */
export function createAdultLessonDraftScope(input: {
  viewerId: string
  sessionId: string
  selectedProfileId?: string
  lessonId: string
  fetch?: FetchLike
  createCloud?: typeof createLessonDraftCloud
  marks?: Partial<Record<'studio' | 'pinta' | 'molda' | 'pensa', SyncedMarks>>
  /**
   * Virada, lote V6: a fonte que a leitura da aula disse (`lessonDraftSource`). `canonical`: o
   * transporte de todo sujeito; `migrating`: a nuvem da pausa; ausente: a nuvem V1 de sempre. As
   * marcas e a origem da montagem são as mesmas nos três.
   */
  source?: CreationSource
}) {
  const options = { ...input, marks: input.marks ? { ...input.marks } : undefined },
    namespace = creatorStorageNamespace(
      options.viewerId,
      'adult',
      options.selectedProfileId ?? null,
    )
  let active = true
  const assertCurrent = () => {
    if (!active) changed()
  }
  const marks = (tool: 'studio' | 'pinta' | 'molda' | 'pensa'): SyncedMarks => {
    const source =
      options.marks?.[tool] ??
      createStoredSyncedMarks(`sz:creations-synced:lesson-${tool}:${namespace}`)
    return {
      ...source,
      set: (...args) => {
        if (active) source.set(...args)
      },
      flush: () => {
        if (active) source.flush?.()
      },
    }
  }
  // O flush final continua com a origem antiga. Nunca consulta o meta da próxima montagem.
  const sourceFetch: FetchLike = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (!url.startsWith('/api/')) return (options.fetch ?? fetch)(input, init)
    const selected = new URL(url, 'https://document.invalid').searchParams.getAll(
      LEARNING_PROFILE_QUERY,
    )
    if (selected.length && (selected.length !== 1 || selected[0] !== options.selectedProfileId))
      changed()
    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined),
    )
    headers.set('x-sz-viewer', options.viewerId)
    headers.set('x-sz-session', options.sessionId)
    if (options.selectedProfileId)
      headers.set(OWNED_LEARNING_PROFILE_HEADER, options.selectedProfileId)
    else headers.delete(OWNED_LEARNING_PROFILE_HEADER)
    return (options.fetch ?? fetch)(input, { ...init, headers })
  }
  const scopedMarks = {
    studio: marks('studio'),
    pinta: marks('pinta'),
    molda: marks('molda'),
    pensa: marks('pensa'),
  }
  const subject = {
    lessonId: options.lessonId,
    viewerId: options.viewerId,
    selectedProfileId: options.selectedProfileId,
    audience: 'adult' as const,
    fetch: sourceFetch,
    marks: scopedMarks,
  }
  const raw: KidsLessonDraftCloud = options.createCloud
    ? options.createCloud({
        viewerId: options.viewerId,
        selectedProfileId: options.selectedProfileId,
        audience: 'adult',
        fetch: sourceFetch,
        marks: scopedMarks,
      })
    : options.source === 'canonical' || options.source === 'migrating'
      ? // Lote V6 (revisão): a nuvem que segue a fonte, nos dois sentidos.
        createSubjectLessonDraftCloud({ ...subject, source: options.source })
      : createLessonDraftCloud({
          viewerId: options.viewerId,
          selectedProfileId: options.selectedProfileId,
          audience: 'adult',
          fetch: sourceFetch,
          marks: scopedMarks,
        })
  const remote = (value: LessonDraftRemote): LessonDraftRemote => ({
    ...value,
    async load(assets) {
      assertCurrent()
      const result = await value.load(assets)
      assertCurrent()
      return result
    },
  })
  const channel = (source: LessonDraftChannel): LessonDraftChannel => ({
    ...source,
    mark: (id) => (active ? source.mark(id) : null),
    setMark(id, value) {
      assertCurrent()
      source.setMark(id, value)
    },
    async peek(id, opts) {
      assertCurrent()
      const value = await source.peek(id, opts)
      assertCurrent()
      return value ? remote(value) : null
    },
    enqueue(id, produce, onConflict) {
      if (!active) return
      source.enqueue(id, produce, async (value, context) => {
        assertCurrent()
        const result = await onConflict?.(remote(value), context)
        assertCurrent()
        return result
      })
    },
    async confirm(id, timeout) {
      assertCurrent()
      await source.confirm(id, timeout)
      assertCurrent()
    },
    getState(id) {
      return active
        ? source.getState(id)
        : { status: 'error', message: 'Abra esta aula novamente para conferir o salvamento.' }
    },
    subscribe(listener) {
      return source.subscribe(() => {
        if (active) listener()
      })
    },
  })
  let closing: Promise<void> | undefined
  const cloud: KidsLessonDraftCloud = {
    ...raw,
    studio: channel(raw.studio),
    pinta: channel(raw.pinta),
    molda: raw.molda ? channel(raw.molda) : undefined,
    pensa: raw.pensa ? channel(raw.pensa) : undefined,
    registerEditor(lessonId, tool, blockId, editor) {
      assertCurrent()
      if (lessonId !== options.lessonId) changed()
      return raw.registerEditor(lessonId, tool, blockId, editor)
    },
    async withSavedDrafts(lessonId, action, opts) {
      assertCurrent()
      if (lessonId !== options.lessonId) changed()
      return raw.withSavedDrafts(
        lessonId,
        async () => {
          assertCurrent()
          const result = await action()
          assertCurrent()
          return result
        },
        opts,
      )
    },
    dispose() {
      active = false
      closing ??= raw.dispose()
      return closing
    },
  }
  return { cloud, close: () => cloud.dispose(), assertCurrent }
}
