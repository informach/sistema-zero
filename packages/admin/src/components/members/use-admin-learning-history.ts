'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { AdminHistoryQuerySchema, adminHistoryPagePath } from '../../lib/admin-learning-history'
import { apiGet } from '../../lib/api'

interface HistoryPage<T> {
  subject:
    | { kind: 'adult_account'; accountId: string }
    | { kind: 'learner_profile'; profileId: string }
  records: T[]
  nextCursor: { at: string; id: string } | null
  legacyState: 'known' | 'classification_pending'
}
interface HistoryState<T> {
  key: string
  records: T[]
  nextCursor: HistoryPage<T>['nextCursor']
  legacyState: HistoryPage<T>['legacyState']
  loading: boolean
  error: string | null
}

/** Uma página tardia nunca entra no histórico de outro sujeito ou de outra consulta. */
export function useAdminLearningHistory<T>(
  path: string,
  subjectId: string,
  schema: z.ZodType<HistoryPage<T>, unknown>,
) {
  const [revision, setRevision] = useState(0)
  const key = `${path}:${revision}`
  const blank = useCallback(
    (): HistoryState<T> => ({
      key,
      records: [],
      nextCursor: null,
      legacyState: 'known',
      loading: true,
      error: null,
    }),
    [key],
  )
  const [state, setState] = useState<HistoryState<T>>(blank)
  const operation = useRef<{ key: string; controller: AbortController } | null>(null)
  const currentKey = useRef(key)
  currentKey.current = key

  const read = useCallback(
    async (cursor: HistoryPage<T>['nextCursor']) => {
      if (operation.current?.key === key) return
      operation.current?.controller.abort()
      const pending = { key, controller: new AbortController() }
      operation.current = pending
      setState((previous) => ({
        ...(previous.key === key ? previous : blank()),
        loading: true,
        error: null,
      }))
      try {
        const page = schema.parse(
          await apiGet<unknown>(adminHistoryPagePath(path, cursor), {
            signal: pending.controller.signal,
          }),
        )
        const query = AdminHistoryQuerySchema.parse(
          Object.fromEntries(new URL(path, 'https://admin.invalid').searchParams),
        )
        const actualId =
          page.subject.kind === 'learner_profile' ? page.subject.profileId : page.subject.accountId
        if (page.subject.kind !== query.subjectKind || actualId !== subjectId)
          throw new Error('O histórico recebido não corresponde à pessoa selecionada.')
        if (
          page.nextCursor &&
          cursor &&
          page.nextCursor.at === cursor.at &&
          page.nextCursor.id === cursor.id
        )
          throw new Error('Não foi possível avançar no histórico.')
        if (
          currentKey.current !== key ||
          operation.current !== pending ||
          pending.controller.signal.aborted
        )
          return
        setState((previous) => ({
          key,
          records:
            cursor && previous.key === key ? [...previous.records, ...page.records] : page.records,
          nextCursor: page.nextCursor,
          legacyState: page.legacyState,
          loading: false,
          error: null,
        }))
      } catch (error) {
        if (
          currentKey.current !== key ||
          operation.current !== pending ||
          pending.controller.signal.aborted
        )
          return
        setState((previous) => ({
          ...(previous.key === key ? previous : blank()),
          loading: false,
          error:
            error instanceof z.ZodError
              ? 'O histórico recebido é inválido.'
              : ((error as { message?: string }).message ??
                'Não conseguimos carregar o histórico.'),
        }))
      } finally {
        if (operation.current === pending) operation.current = null
      }
    },
    [key, path, schema, subjectId, blank],
  )

  useEffect(() => {
    void read(null)
    return () => {
      if (operation.current?.key === key) {
        operation.current.controller.abort()
        operation.current = null
      }
    }
  }, [key, read])

  const visible = state.key === key ? state : blank()
  return {
    ...visible,
    loadMore: () => {
      if (!visible.loading && visible.nextCursor) void read(visible.nextCursor)
    },
    reload: () => setRevision((value) => value + 1),
  }
}
