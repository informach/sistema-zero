import type { FetchLike } from './creations-cloud'
import { createStoredSyncedMarks, type SyncedMarks } from './creations-sync'
import type { LessonDraftChannel, LessonDraftRemote } from './lesson-draft-cloud'
import { createLessonDraftCloud, type KidsLessonDraftCloud } from './lesson-draft-transport'

function changed(): never {
  throw Object.assign(new Error('A sessão mudou. Abra esta aula novamente.'), {
    code: 'VIEWER_MISMATCH',
  })
}

/** Uma montagem, uma origem. Fechar é terminal, inclusive quando A volta depois de B. */
export function createAdultLessonDraftScope(options: {
  viewerId: string
  sessionId: string
  lessonId: string
  fetch?: FetchLike
  createCloud?: typeof createLessonDraftCloud
  marks?: Partial<Record<'studio' | 'pinta' | 'molda', SyncedMarks>>
}) {
  let active = true
  const assertCurrent = () => {
    if (!active) changed()
  }
  const marks = (tool: 'studio' | 'pinta' | 'molda'): SyncedMarks => {
    const source =
      options.marks?.[tool] ??
      createStoredSyncedMarks(`sz:creations-synced:lesson-${tool}:adult:${options.viewerId}`)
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
  const sourceFetch: FetchLike = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (!url.startsWith('/api/')) return (options.fetch ?? fetch)(input, init)
    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined),
    )
    headers.set('x-sz-viewer', options.viewerId)
    headers.set('x-sz-session', options.sessionId)
    return (options.fetch ?? fetch)(input, { ...init, headers })
  }
  const raw = (options.createCloud ?? createLessonDraftCloud)({
    viewerId: options.viewerId,
    audience: 'adult',
    fetch: sourceFetch,
    marks: { studio: marks('studio'), pinta: marks('pinta'), molda: marks('molda') },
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
