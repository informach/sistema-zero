'use client'

import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useCallback, useEffect, useRef } from 'react'
import type { z } from 'zod'
import { apiSend } from '@/lib/api'

function adminDocumentFailure(cause: unknown) {
  return {
    code:
      cause && typeof cause === 'object' && 'code' in cause && typeof cause.code === 'string'
        ? cause.code
        : null,
    message:
      cause && typeof cause === 'object' && 'message' in cause && typeof cause.message === 'string'
        ? cause.message
        : 'Não conseguimos realizar esta conferência agora. Tente novamente.',
  }
}

/** Somente a instância da sessão que iniciou a chamada pode receber seus fatos ou recibo. */
export function useAdminDocumentOperation(documentSessionId: string, onSessionChange: () => void) {
  const controller = useRef<AbortController | null>(null)
  const capture = useLearningRequestInstance(
    documentSessionId,
    () => {
      controller.current?.abort()
      onSessionChange()
    },
    'sz:admin:session-change',
  )
  useEffect(() => () => controller.current?.abort(), [])
  return useCallback(
    async <T>(path: string, body: unknown, schema: z.ZodType<T>) => {
      controller.current?.abort()
      const current = new AbortController(),
        isCurrent = capture()
      controller.current = current
      const active = () => isCurrent() && controller.current === current && !current.signal.aborted
      try {
        const raw = await apiSend<unknown>(path, 'POST', body, {
          documentSessionId,
          signal: AbortSignal.any([current.signal, AbortSignal.timeout(10000)]),
        })
        if (!active()) return null
        const parsed = schema.safeParse(raw)
        if (!parsed.success)
          throw new Error('A resposta não corresponde à conferência. Tente novamente.')
        return { state: 'ready' as const, data: parsed.data }
      } catch (cause) {
        if (!active()) return null
        const error = adminDocumentFailure(cause)
        if (
          error.code === 'SESSION_CHANGED' ||
          error.code === 'UNAUTHENTICATED' ||
          error.code === 'UNAUTHORIZED'
        ) {
          current.abort()
          onSessionChange()
          return null
        }
        return { state: 'error' as const, ...error }
      }
    },
    [capture, documentSessionId, onSessionChange],
  )
}
