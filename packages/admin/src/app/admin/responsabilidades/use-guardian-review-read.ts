'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { z } from 'zod'
import { apiGet } from '@/lib/api'

type Load<T> =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'error'; code: string | null; message: string }
  | { state: 'ready'; data: T }

export function guardianReviewFailure(cause: unknown) {
  return {
    code:
      cause && typeof cause === 'object' && 'code' in cause && typeof cause.code === 'string'
        ? cause.code
        : null,
    message:
      cause && typeof cause === 'object' && 'message' in cause && typeof cause.message === 'string'
        ? cause.message
        : 'Não conseguimos conferir os fatos agora. Tente novamente.',
  }
}

/** Só a última leitura pode publicar seu resultado; trocar caso, página ou sessão cancela a anterior. */
export function useGuardianReviewRead<T>(
  path: string | null,
  schema: z.ZodType<T>,
  documentSessionId: string,
) {
  const [load, setLoad] = useState<Load<T>>({ state: 'idle' }),
    active = useRef<AbortController | null>(null)
  const reload = useCallback(async () => {
    active.current?.abort()
    if (!path) {
      setLoad({ state: 'idle' })
      return
    }
    const controller = new AbortController()
    active.current = controller
    setLoad({ state: 'loading' })
    try {
      const data = schema.parse(
        await apiGet<unknown>(path, { documentSessionId, signal: controller.signal }),
      )
      if (active.current === controller && !controller.signal.aborted)
        setLoad({ state: 'ready', data })
    } catch (cause) {
      if (active.current === controller && !controller.signal.aborted)
        setLoad({ state: 'error', ...guardianReviewFailure(cause) })
    }
  }, [path, schema, documentSessionId])
  useEffect(() => {
    void reload()
    return () => active.current?.abort()
  }, [reload])
  return { load, reload, setLoad }
}
