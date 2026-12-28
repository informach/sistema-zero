'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'
import { apiGet } from '../lib/api'
import { pageLessonApiBase, pageSessionId, sessionFetch } from '../lib/session-fetch'
import type { LessonDetailView } from '../lib/types'

type LibraryReading = {
  data: Promise<Response>
  history: Promise<Response>
  access?: Promise<Response>
}
type Lesson = { id: string; courseSlug: string }
type Sheet = { activityId: string; revisionId: string; libraryId: string; variantId: string | null }

export function readLesson(lesson: Lesson, viewerId: string, signal: AbortSignal) {
  return apiGet<LessonDetailView>(
    `/api/members/courses/${encodeURIComponent(lesson.courseSlug)}/lessons/${encodeURIComponent(lesson.id)}`,
    { 'x-sz-viewer': viewerId },
    { signal },
  ).then((current) => {
    if (
      current?.id !== lesson.id ||
      current.courseSlug !== lesson.courseSlug ||
      !Array.isArray(current.blocks)
    )
      throw new Error('A resposta não corresponde à aula.')
    return current
  })
}

export function readSheet({ activityId, revisionId, variantId }: Sheet, signal: AbortSignal) {
  const query = variantId ? `?variantId=${encodeURIComponent(variantId)}` : ''
  const options = { cache: 'no-store', signal } as const
  return Promise.all([
    sessionFetch(`/api/bibliotecas/fichas/${activityId}/${revisionId}${query}`, options),
    sessionFetch(`/api/bibliotecas/tentativas?activityId=${activityId}&history=true`, options),
  ])
}

const lessonKey = ({ courseSlug, id }: Lesson) => JSON.stringify(['lesson', courseSlug, id])
const sheetKey = ({ activityId, revisionId, libraryId, variantId }: Sheet) =>
  JSON.stringify(['sheet', activityId, revisionId, libraryId, variantId])
const libraryKey = (id: string) => JSON.stringify(['library', id])
const attemptKey = (id: string) => JSON.stringify(['attempt', id])
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

/** Uma entrada, consumida uma única vez. O pedido só começa ao navegar, nunca ao
 * exibir links. Sem armazenamento, cache de progresso ou antecipação de escritas. */
export function createLearningEntry(viewerId: string) {
  type Reading =
    | { kind: 'lesson'; data: ReturnType<typeof readLesson> }
    | { kind: 'sheet'; data: ReturnType<typeof readSheet> }
    | ({ kind: 'library' } & LibraryReading)
    | { kind: 'attempt'; data: Promise<ActivityPlayerView> }
  let current: {
    key: string
    session: string | null
    started: number
    controller: AbortController
    timer: ReturnType<typeof setTimeout>
    reading: Reading
  } | null = null

  function cancel() {
    if (!current) return
    clearTimeout(current.timer)
    current.controller.abort()
    current = null
  }

  function begin(key: string, request: (signal: AbortSignal) => Reading) {
    cancel()
    if (pageLessonApiBase()) return
    const controller = new AbortController()
    const reading = request(controller.signal)
    // Uma navegação que não chegou ao destino pode ficar sem consumidor.
    reading.data.catch(() => undefined)
    if (reading.kind === 'library') {
      reading.history.catch(() => undefined)
      reading.access?.catch(() => undefined)
    }
    current = {
      key,
      controller,
      reading,
      session: pageSessionId(),
      started: performance.now(),
      timer: setTimeout(cancel, 5000),
    }
  }

  function take(key: string, viewer: string | null, signal: AbortSignal) {
    const entry = current
    if (!entry) return
    if (
      entry.key !== key ||
      viewerId !== viewer ||
      pageSessionId() !== entry.session ||
      pageLessonApiBase() ||
      performance.now() - entry.started >= 5000 ||
      signal.aborted
    ) {
      cancel()
      return
    }
    clearTimeout(entry.timer)
    current = null
    signal.addEventListener('abort', () => entry.controller.abort(), { once: true })
    return entry.reading
  }

  function navigate(href: string) {
    cancel()
    const path = href.split(/[?#]/, 1)[0]
    if (!path) return
    const lesson = /^\/cursos\/([a-zA-Z0-9_-]+)\/aulas\/([a-f0-9-]+)$/i.exec(path)
    if (lesson?.[1] && lesson[2] && uuid.test(lesson[2])) {
      const target = { courseSlug: lesson[1], id: lesson[2] }
      begin(lessonKey(target), (signal) => ({
        kind: 'lesson',
        data: readLesson(target, viewerId, signal),
      }))
      return
    }
    const activityId = /^\/bibliotecas\/atividade\/([a-f0-9-]+)$/i.exec(path)?.[1]
    if (!activityId || !uuid.test(activityId)) return
    const query = new URLSearchParams(href.split('?', 2)[1]?.split('#', 1)[0])
    const libraryId = query.get('biblioteca')
    const revisionId = query.get('revisao')
    const variantId = query.get('variante')
    if (
      !libraryId ||
      !uuid.test(libraryId) ||
      !revisionId ||
      !uuid.test(revisionId) ||
      (variantId !== null && !uuid.test(variantId))
    )
      return
    const target = { activityId, libraryId, revisionId, variantId }
    begin(sheetKey(target), (signal) => ({ kind: 'sheet', data: readSheet(target, signal) }))
  }

  return {
    cancel,
    navigate,
    startLibrary(id: string, request: (signal: AbortSignal) => LibraryReading) {
      if (uuid.test(id))
        begin(libraryKey(id), (signal) => ({ kind: 'library', ...request(signal) }))
    },
    library(id: string, viewer: string, signal: AbortSignal) {
      const pending = take(libraryKey(id), viewer, signal)
      return pending?.kind === 'library' ? pending : undefined
    },
    startAttempt(id: string, request: (signal: AbortSignal) => Promise<ActivityPlayerView>) {
      if (uuid.test(id))
        begin(attemptKey(id), (signal) => ({ kind: 'attempt', data: request(signal) }))
    },
    lesson(target: Lesson, viewer: string, signal: AbortSignal) {
      const pending = take(lessonKey(target), viewer, signal)
      return pending?.kind === 'lesson' ? pending.data : undefined
    },
    sheet(target: Sheet, viewer: string, signal: AbortSignal) {
      const pending = take(sheetKey(target), viewer, signal)
      return pending?.kind === 'sheet' ? pending.data : undefined
    },
    attempt(id: string, viewer: string | null, signal: AbortSignal) {
      const pending = take(attemptKey(id), viewer, signal)
      return pending?.kind === 'attempt' ? pending.data : undefined
    },
  }
}

const Entry = createContext<ReturnType<typeof createLearningEntry> | null>(null)
export function useLearningEntry() {
  return useContext(Entry)
}

/** Só a moldura autenticada do Kids instala o provedor. A Escola e o Família
 * continuam consultando a própria sessão ao montar o player. */
export function LearningEntryProvider({
  viewerId,
  children,
}: {
  viewerId: string | null
  children: ReactNode
}) {
  const value = useMemo(() => (viewerId ? createLearningEntry(viewerId) : null), [viewerId])
  useEffect(() => {
    if (!value) return
    const { cancel } = value
    const changed = (event: StorageEvent) => {
      if (!event.key || event.key === 'sz:kids:session-change') cancel()
    }
    window.addEventListener('storage', changed)
    window.addEventListener('sz:session-changed', cancel)
    window.addEventListener('pagehide', cancel)
    window.addEventListener('popstate', cancel)
    return () => {
      cancel()
      window.removeEventListener('storage', changed)
      window.removeEventListener('sz:session-changed', cancel)
      window.removeEventListener('pagehide', cancel)
      window.removeEventListener('popstate', cancel)
    }
  }, [value])
  return <Entry.Provider value={value}>{children}</Entry.Provider>
}
