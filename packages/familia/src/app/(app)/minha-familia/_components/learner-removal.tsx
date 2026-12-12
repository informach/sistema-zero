'use client'

import {
  type LearnerRemovalList,
  LearnerRemovalListSchema,
  learnerRemovalCancelable,
} from '@sistemazero/core/account-removal/learner-view'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { Button } from '@sistemazero/ui/button'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthAlert, LiveMessage } from '@/components/community/auth/auth-fields'
import { LearnerRemovalPanel } from '@/components/familia/removal/learner-removal-panel'
import {
  parentLearnerRemovalClient,
  removalFailure,
} from '@/components/familia/removal/removal-client'
import { removalDate, removalWarning } from '@/components/familia/removal/removal-copy'
import { apiGet } from '@/lib/api'
import { childHref } from '../parent-routes'

export { removalDate, removalWarning } from '@/components/familia/removal/removal-copy'
export function LearnerRemovalCard({
  profileId,
  name,
  canRequest = true,
}: {
  profileId: string
  name: string
  canRequest?: boolean
}) {
  const client = useMemo(() => parentLearnerRemovalClient(profileId), [profileId])
  return (
    <LearnerRemovalPanel
      key={profileId}
      scope={`parent-removal:${profileId}`}
      client={client}
      title={`Excluir o perfil de ${name}`}
      description={`Apaga os dados de ${name} na plataforma após a confirmação dos responsáveis afetados.`}
      warning={removalWarning(name, true)}
      canRequest={canRequest}
    />
  )
}

export function PendingRemovals() {
  const [items, setItems] = useState<LearnerRemovalList['removals'] | null>(null)
  const [error, setError] = useState<ReturnType<typeof removalFailure> | null>(null)
  const [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [changed, setChanged] = useState(false),
    [uncertain, setUncertain] = useState(false)
  const pending = useRef<AbortController | null>(null),
    ended = useRef(false)
  const capture = useLearningRequestInstance('parent-pending-removals', () => {
    ended.current = true
    pending.current?.abort()
    setItems(null)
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
    try {
      const page = LearnerRemovalListSchema.parse(
        await apiGet<unknown>('/api/familia/exclusoes', undefined, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
        }),
      )
      if (!current()) return
      setItems(page.removals)
      setUncertain(false)
    } catch (cause) {
      if (current() && !controller.signal.aborted) setError(removalFailure(cause))
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }, [capture])
  useEffect(() => {
    void load()
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [load])
  async function cancel(row: LearnerRemovalList['removals'][number]) {
    if (ended.current || pending.current || uncertain) return
    if (!learnerRemovalCancelable(row.removal, new Date())) {
      setError(removalFailure({ code: 'LEARNER_REMOVAL_CONFLICT' }))
      return
    }
    const controller = new AbortController(),
      current = capture()
    pending.current = controller
    setBusy(true)
    setError(null)
    setNotice('')
    try {
      await parentLearnerRemovalClient(row.removal.target.profileId).cancel(
        row.removal.operationId,
        AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
      )
      if (!current()) return
      setItems(
        (previous) =>
          previous?.filter((item) => item.removal.operationId !== row.removal.operationId) ?? null,
      )
      setNotice('Exclusão cancelada. O histórico do perfil foi preservado.')
    } catch (cause) {
      if (current() && !controller.signal.aborted) {
        setError(removalFailure(cause))
        setUncertain(true)
      }
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setBusy(false)
    }
  }
  if (changed)
    return (
      <p role="alert">
        A sessão mudou. Reabra esta página na sua própria conta para conferir as exclusões.
      </p>
    )
  if (items?.length === 0 && !notice && !error) return null
  return (
    <section
      aria-label="Exclusões marcadas"
      className="flex flex-col gap-3 rounded-2xl border p-5"
      aria-busy={busy}
    >
      <h2 className="sz-display font-extrabold text-lg">Exclusões marcadas</h2>
      <LiveMessage message={notice} />
      {error ? (
        <AuthAlert tone="error">
          {error.message}
          {error.reauthenticate ? (
            <a className="underline" href="/minha-familia/confirmar?next=%2Fminha-familia">
              {' '}
              Confirmar meu acesso
            </a>
          ) : null}
        </AuthAlert>
      ) : null}
      {items === null && busy ? <p role="status">Conferindo exclusões…</p> : null}
      <Button
        className="min-h-11 rounded-full px-4"
        variant="secondary"
        disabled={busy}
        onClick={() => void load()}
      >
        Conferir exclusões
      </Button>
      {items?.length ? (
        <ul className="flex flex-col gap-3">
          {items.map((row) => (
            <li
              key={row.removal.operationId}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <span>
                {row.name}:{' '}
                {row.removal.state === 'awaiting_consents'
                  ? 'aguardando a confirmação dos responsáveis afetados; o perfil continua disponível.'
                  : row.removal.state === 'scheduled'
                    ? `apagamento a partir de ${removalDate(row.removal.eraseAfter)}.`
                    : row.removal.state === 'review'
                      ? 'exclusão em conferência.'
                      : 'exclusão em andamento.'}
              </span>
              {row.removal.state === 'awaiting_consents' ? (
                <Link
                  href={childHref(row.removal.target.profileId, 'perfil')}
                  className="underline"
                >
                  Conferir pedido
                </Link>
              ) : null}
              {learnerRemovalCancelable(row.removal, new Date()) ? (
                <Button
                  className="min-h-11 rounded-full px-4"
                  variant="secondary"
                  disabled={busy || uncertain}
                  onClick={() => void cancel(row)}
                >
                  Desistir
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
