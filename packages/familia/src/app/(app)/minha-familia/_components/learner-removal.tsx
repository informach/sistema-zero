'use client'

import {
  type LearnerRemovalList,
  LearnerRemovalListSchema,
  learnerRemovalCancelable,
} from '@sistemazero/core/account-removal/learner-view'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { Button } from '@sistemazero/ui/button'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthAlert, LiveMessage } from '@/components/community/auth/auth-fields'
import {
  ConfirmarLink,
  useConfirmarQueEVoce,
} from '@/components/familia/confirmar/confirmar-dialogo'
import { LearnerRemovalPanel } from '@/components/familia/removal/learner-removal-panel'
import {
  parentLearnerRemovalClient,
  removalFailure,
} from '@/components/familia/removal/removal-client'
import { apiGet } from '@/lib/api'
import { confirmarHref } from '@/lib/confirmar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { useInterativo } from '@/lib/use-interativo'

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'America/Sao_Paulo',
})
export function removalDate(iso: string) {
  return dateFormat.format(new Date(iso))
}
export function removalWarning(name: string) {
  return `A exclusão apaga o progresso, projetos, desenhos, jogos publicados, conquistas e o que ${name} fez no Arquipélago. O perfil deixa de entrar na confirmação. O apagamento só começa depois de 7 dias, e até lá você pode desistir. Depois que começar, não há volta. Histórico ligado à escola pode exigir conferência antes de continuar.`
}
export function LearnerRemovalCard({ profileId, name }: { profileId: string; name: string }) {
  const client = useMemo(() => parentLearnerRemovalClient(profileId), [profileId])
  return (
    <LearnerRemovalPanel
      key={profileId}
      scope={`parent-removal:${profileId}`}
      client={client}
      title={`Excluir o perfil de ${name}`}
      description={`Apaga os dados de ${name} na plataforma. Só o responsável principal pode pedir.`}
      warning={removalWarning(name)}
      name={name}
    />
  )
}

/**
 * `vazio` (Mesa da família, lote 3): o que aparece quando não há exclusão marcada. Sem ele, nada
 * aparece, como antes.
 */
export function PendingRemovals({ vazio = null }: { vazio?: ReactNode } = {}) {
  const pronto = useInterativo()
  const [items, setItems] = useState<LearnerRemovalList['removals'] | null>(null)
  const [error, setError] = useState<ReturnType<typeof removalFailure> | null>(null)
  const [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [changed, setChanged] = useState(false),
    [uncertain, setUncertain] = useState(false)
  const pending = useRef<AbortController | null>(null),
    ended = useRef(false)
  // Mesa da família, lote 7: "Confirmar que é você" abre o diálogo; confirmado, relê a lista (a
  // pessoa desiste de novo, nada se repete sozinho).
  const confirmar = useConfirmarQueEVoce()
  const [quem, setQuem] = useState<string | null>(null)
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
    setQuem(null)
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
    setQuem(row.name)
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
  if (error?.disabled && items === null && !uncertain) return null
  if (items?.length === 0 && !notice && !error) return vazio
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
            <>
              {' '}
              <ConfirmarLink
                className="underline"
                href={confirmarHref(FAMILIA_ROUTES.minhaFamilia, 'desistir-exclusao')}
                onAbrir={() =>
                  confirmar.pedir(
                    { tipo: quem === null ? null : 'desistir-exclusao', crianca: quem },
                    () => void load(),
                  )
                }
              />
            </>
          ) : null}
        </AuthAlert>
      ) : null}
      {items === null && busy ? <p role="status">Conferindo exclusões…</p> : null}
      <Button
        className="min-h-11 rounded-full px-4"
        variant="secondary"
        disabled={!pronto || busy}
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
                {row.removal.state === 'scheduled'
                  ? `apagamento a partir de ${removalDate(row.removal.eraseAfter)}.`
                  : row.removal.state === 'review'
                    ? 'exclusão em conferência.'
                    : 'exclusão em andamento.'}
              </span>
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
      {confirmar.dialogo}
    </section>
  )
}
