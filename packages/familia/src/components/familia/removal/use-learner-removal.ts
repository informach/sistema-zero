'use client'

import {
  type LearnerRemovalView,
  learnerRemovalCancelable,
  type RequestLearnerRemoval,
} from '@sistemazero/core/account-removal/learner-view'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useCallback, useEffect, useRef, useState } from 'react'
import { type LearnerRemovalClient, removalFailure } from './removal-client'

type View =
  | { phase: 'loading' }
  | { phase: 'unavailable' }
  | { phase: 'ready'; removal: LearnerRemovalView | null }
export function useLearnerRemoval(scope: string, client: LearnerRemovalClient) {
  const [view, setView] = useState<View>({ phase: 'loading' })
  const [busy, setBusy] = useState(false),
    [changed, setChanged] = useState(false)
  const [error, setError] = useState<ReturnType<typeof removalFailure> | null>(null),
    [notice, setNotice] = useState('')
  const pending = useRef<AbortController | null>(null),
    ended = useRef(false)
  const command = useRef<RequestLearnerRemoval | null>(null)
  const capture = useLearningRequestInstance(scope, () => {
    ended.current = true
    pending.current?.abort()
    command.current = null
    setView({ phase: 'unavailable' })
    setError(null)
    setNotice('')
    setBusy(false)
    setChanged(true)
  })
  const load = useCallback(async () => {
    if (ended.current || pending.current) return
    const controller = new AbortController(),
      current = capture()
    pending.current = controller
    setBusy(true)
    setError(null)
    setView({ phase: 'loading' })
    try {
      const removal = await client.read(
        AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
      )
      if (!current()) return
      command.current = null
      setView({ phase: 'ready', removal })
    } catch (cause) {
      if (current() && !controller.signal.aborted) {
        setError(removalFailure(cause))
        setView({ phase: 'unavailable' })
      }
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }, [capture, client])
  useEffect(() => {
    void load()
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [load])

  async function write(kind: 'request' | 'cancel', operationId?: string) {
    if (ended.current || pending.current || view.phase !== 'ready') return false
    if (kind === 'cancel' && !operationId) return false
    if (
      kind === 'cancel' &&
      (!view.removal ||
        view.removal.operationId !== operationId ||
        !learnerRemovalCancelable(view.removal, new Date()))
    ) {
      setError(removalFailure({ code: 'LEARNER_REMOVAL_CONFLICT' }))
      return false
    }
    const controller = new AbortController(),
      current = capture()
    pending.current = controller
    setBusy(true)
    setError(null)
    setNotice('')
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)])
      if (kind === 'request' && !command.current)
        command.current = {
          operationId:
            view.removal?.state === 'awaiting_consents'
              ? view.removal.operationId
              : crypto.randomUUID(),
          acknowledged: true,
        }
      const removal =
        kind === 'request' && command.current
          ? await client.request(command.current, signal)
          : operationId
            ? await client.cancel(operationId, signal)
            : null
      if (!current() || !removal) return false
      command.current = null
      setView({ phase: 'ready', removal })
      setNotice(
        removal.state === 'cancelled'
          ? 'Exclusão cancelada. O histórico do perfil foi preservado.'
          : 'O estado da exclusão foi conferido.',
      )
      return true
    } catch (cause) {
      if (current() && !controller.signal.aborted) setError(removalFailure(cause))
      return false
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }
  return { view, busy, changed, error, notice, load, write }
}
