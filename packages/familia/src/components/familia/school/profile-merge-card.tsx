'use client'

import type { ProfileMergeCandidate, ProfileMergeView } from '@sistemazero/core/profile-merge'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useCallback, useEffect, useState } from 'react'
import { AuthAlert } from '@/components/community/auth/auth-fields'
import { firstName } from '@/lib/child-school'
import { ProfileMergeFlow } from './profile-merge-flow'

const LIVE = new Set(['preview', 'consented', 'running', 'reverting'])

/** A frase do cartão, pela coorte: o provisório ligado antes (a) ou os dois perfis na conta (b). */
export function mergeCandidateText(candidate: ProfileMergeCandidate): string {
  const child = firstName(candidate.target.name)
  const school = candidate.institutionName ? `a ${candidate.institutionName}` : 'a escola'
  return candidate.origin === 'linked_archived'
    ? `O perfil que ${school} criou para ${child} tem atividades feitas na escola. Junte os dois para ${child} continuar tudo no perfil ${candidate.target.name}.`
    : `${child} tem dois perfis: o da família e o que veio da escola. Junte os dois num só, sem perder nada.`
}

/**
 * Lote M do Sistema Zero Escola: o cartão "Juntar com o perfil da escola" na página do filho (as
 * coortes a e b), só para quem organiza as atividades. Sem par para juntar (ou com a junção
 * desligada), não aparece nada.
 */
export function ProfileMergeCard({
  profileId,
  confirmNext,
}: {
  profileId: string
  confirmNext: string
}) {
  const [candidates, setCandidates] = useState<ProfileMergeCandidate[]>([])
  const [view, setView] = useState<ProfileMergeView | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let stopped = false
    void (async () => {
      try {
        const res = await fetch(`/api/familia/children/${encodeURIComponent(profileId)}/juncao`)
        const body = (await res.json().catch(() => null)) as {
          candidates?: ProfileMergeCandidate[]
        } | null
        if (!stopped && res.ok && Array.isArray(body?.candidates)) setCandidates(body.candidates)
      } catch {
        // Sem a leitura, o cartão não aparece (nada se oferece no escuro).
      }
    })()
    return () => {
      stopped = true
    }
  }, [profileId])

  const open = useCallback(async (candidate: ProfileMergeCandidate) => {
    setError('')
    setBusy(true)
    try {
      const resume = candidate.runId && candidate.state && LIVE.has(candidate.state)
      const res = resume
        ? await fetch(`/api/familia/juncoes/${encodeURIComponent(candidate.runId ?? '')}`)
        : await fetch('/api/familia/juncoes', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              sourceProfileId: candidate.source.profileId,
              targetProfileId: candidate.target.profileId,
            }),
          })
      const body = (await res.json().catch(() => null)) as {
        merge?: ProfileMergeView
        error?: { message?: string }
      } | null
      if (!res.ok || !body?.merge) {
        setError(body?.error?.message ?? 'Não deu para preparar a prévia agora. Tente de novo.')
        return
      }
      setView(body.merge)
    } catch {
      setError('Não foi possível conectar. Confira a internet e tente de novo.')
    } finally {
      setBusy(false)
    }
  }, [])

  if (view)
    return (
      <ProfileMergeFlow
        key={view.runId}
        initial={view}
        confirmNext={confirmNext}
        onRestart={() => {
          const candidate = candidates.find(
            (entry) =>
              entry.source.profileId === view.source.profileId &&
              entry.target.profileId === view.target.profileId,
          )
          setView(null)
          if (candidate) void open({ ...candidate, runId: null, state: null })
        }}
      />
    )
  if (!candidates.length) return null
  return (
    <div className="flex flex-col gap-4">
      {candidates.map((candidate) => (
        <section
          key={`${candidate.source.profileId}-${candidate.target.profileId}`}
          className="sz-card flex flex-col items-start gap-3 p-5 sm:p-6"
        >
          <h2 className="sz-h3">Juntar com o perfil da escola</h2>
          <p className="text-muted-foreground text-sm">{mergeCandidateText(candidate)}</p>
          {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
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
        </section>
      ))}
    </div>
  )
}
