'use client'

import {
  type ProfileMergeCandidate,
  ProfileMergeCandidatesReplySchema,
  type ProfileMergeView,
} from '@sistemazero/core/profile-merge/contracts'
import { apiGet, apiSend } from '@sistemazero/member-shell/lib/api'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AuthAlert } from '@/components/community/auth/auth-fields'
import { firstName } from '@/lib/child-school'
import { cn } from '@/lib/cn'
import { profileMergeFailure, readMergeReply } from '@/lib/profile-merge-response'
import { ProfileMergeFlow } from './profile-merge-flow'

const LIVE = new Set(['previewing', 'preview', 'consented', 'running', 'reverting', 'failed'])

export function mergeCandidateText(candidate: ProfileMergeCandidate): string {
  const child = firstName(candidate.target.name)
  const school = candidate.institutionName ? `a ${candidate.institutionName}` : 'a escola'
  return candidate.origin === 'linked_archived'
    ? `O perfil que ${school} criou para ${child} tem atividades feitas na escola. Junte os dois para ${child} continuar tudo no perfil ${candidate.target.name}.`
    : `${child} tem dois perfis: o da família e o que veio da escola. Junte os dois num só, sem perder nada.`
}

/** Pedidos sem permissão de leitura não expõem seu identificador. */
export function mergeStartedByOther(candidate: ProfileMergeCandidate): boolean {
  return candidate.runId === null && candidate.state !== null && LIVE.has(candidate.state)
}

type ProfileMergeCardProps = {
  profileId: string
  confirmNext: string
  className?: string
}

/** Cada perfil e sessão têm uma instância; respostas antigas nunca reabrem seus dados. */
export function ProfileMergeCard(props: ProfileMergeCardProps) {
  return <ScopedProfileMergeCard key={props.profileId} {...props} />
}

function ScopedProfileMergeCard({ profileId, confirmNext, className }: ProfileMergeCardProps) {
  const [candidates, setCandidates] = useState<ProfileMergeCandidate[]>([])
  const [view, setView] = useState<ProfileMergeView | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [stopped, setStopped] = useState('')
  const pending = useRef<AbortController | null>(null),
    ended = useRef(false)
  const endScope = useCallback((message: string) => {
    ended.current = true
    pending.current?.abort()
    setCandidates([])
    setView(null)
    setError('')
    setStopped(message)
  }, [])
  const capture = useLearningRequestInstance(`profile-merge-candidates:${profileId}`, () =>
    endScope('A sessão mudou. Reabra esta página na sua própria conta para continuar.'),
  )
  const showFailure = useCallback(
    (cause: unknown) => {
      const failure = profileMergeFailure(cause)
      if (failure.status === 401 || failure.code === 'SESSION_CHANGED') endScope(failure.message)
      else setError(failure.message)
    },
    [endScope],
  )

  const loadCandidates = useCallback(async () => {
    if (ended.current || pending.current) return
    const current = capture(),
      controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      const body = await apiGet<unknown>(
        `/api/familia/children/${encodeURIComponent(profileId)}/juncao`,
        undefined,
        { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) },
      )
      if (!current() || ended.current) return
      const parsed = ProfileMergeCandidatesReplySchema.safeParse(body)
      if (
        !parsed.success ||
        parsed.data.candidates.some(
          (entry) =>
            (entry.target.profileId !== profileId && entry.source.profileId !== profileId) ||
            entry.source.profileId === entry.target.profileId,
        )
      ) {
        setCandidates([])
        setError('A resposta da junção não confere. Confira o estado atual antes de continuar.')
        return
      }
      setCandidates(parsed.data.candidates)
    } catch (cause) {
      if (current() && !ended.current && !controller.signal.aborted) showFailure(cause)
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !ended.current) setBusy(false)
    }
  }, [capture, profileId, showFailure])

  useEffect(() => {
    void loadCandidates()
    return () => {
      pending.current?.abort()
    }
  }, [loadCandidates])

  async function open(candidate: ProfileMergeCandidate) {
    if (ended.current || pending.current) return
    const current = capture(),
      controller = new AbortController()
    pending.current = controller
    setError('')
    setBusy(true)
    try {
      const options = { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]) }
      const resumeId =
        candidate.runId && candidate.state && LIVE.has(candidate.state) ? candidate.runId : null
      if (!resumeId && candidate.origin === 'school_ticket') {
        setError('Para pedir uma nova junção, reabra o bilhete da escola.')
        return
      }
      const body = resumeId
        ? await apiGet<unknown>(
            `/api/familia/juncoes/${encodeURIComponent(resumeId)}`,
            undefined,
            options,
          )
        : await apiSend<unknown>(
            '/api/familia/juncoes',
            'POST',
            {
              sourceProfileId: candidate.source.profileId,
              targetProfileId: candidate.target.profileId,
            },
            undefined,
            options,
          )
      if (!current() || ended.current) return
      setView(
        readMergeReply(body, {
          source: candidate.source,
          target: candidate.target,
          ...(resumeId ? { runId: resumeId } : {}),
        }),
      )
    } catch (cause) {
      if (current() && !ended.current && !controller.signal.aborted) showFailure(cause)
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !ended.current) setBusy(false)
    }
  }

  if (stopped)
    return (
      <div className={className}>
        <AuthAlert tone="error">{stopped}</AuthAlert>
      </div>
    )

  if (view) {
    const candidate = candidates.find(
      (entry) =>
        entry.source.profileId === view.source.profileId &&
        entry.target.profileId === view.target.profileId,
    )
    const needsTicket = candidate?.origin === 'school_ticket'
    return (
      <div className={className}>
        <ProfileMergeFlow
          initial={view}
          confirmNext={confirmNext}
          onRestart={
            candidate && !needsTicket
              ? () => {
                  setView(null)
                  void open({ ...candidate, runId: null, state: null })
                }
              : undefined
          }
        />
      </div>
    )
  }

  if (!candidates.length && !error) return null
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {error ? (
        <div className="flex flex-col items-start gap-3">
          <AuthAlert tone="error">{error}</AuthAlert>
          {!candidates.length ? (
            <button
              type="button"
              className="sz-btn-outline min-h-11 px-5"
              disabled={busy}
              onClick={() => void loadCandidates()}
            >
              Tentar consultar de novo
            </button>
          ) : null}
        </div>
      ) : null}
      {candidates.map((candidate) => (
        <section
          key={`${candidate.source.profileId}-${candidate.target.profileId}`}
          className="sz-card flex flex-col items-start gap-3 p-5 sm:p-6"
        >
          <h2 className="sz-h3">Juntar com o perfil da escola</h2>
          <p className="text-muted-foreground text-sm">{mergeCandidateText(candidate)}</p>
          {mergeStartedByOther(candidate) ? (
            <AuthAlert tone="info" live={false}>
              Outro adulto da família já começou a juntar estes perfis. Acompanhe o pedido com os
              responsáveis afetados.
            </AuthAlert>
          ) : (
            <button
              type="button"
              className="sz-btn min-h-12 px-6"
              disabled={busy}
              aria-busy={busy || undefined}
              onClick={() => void open(candidate)}
            >
              {candidate.state && LIVE.has(candidate.state)
                ? 'Ver a junção'
                : 'Ver o que vem da escola'}
            </button>
          )}
        </section>
      ))}
    </div>
  )
}
