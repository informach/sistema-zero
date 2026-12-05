'use client'
import {
  LIVE_RECORDING_TERMS_VERSION,
  type LiveCatalogView,
  type LiveCohort,
  type LiveEnrollment,
  LiveRecordingConsentDecisionSchema,
  liveRecordingConsentText,
  liveRecordingConsentValid,
  liveRecordingPolicyOf,
} from '@sistemazero/core/live'
import { Button } from '@sistemazero/ui'
import { useLayoutEffect, useRef, useState } from 'react'
import { LiveRequestError, liveRequest } from '../../lib/live/client'
import { parentLiveEnrollmentPath } from '../../lib/live/parent-endpoints'

/** Os assentos ativos da família numa turma que grava (online, com política). */
export function recordingConsentItems(
  catalog: LiveCatalogView,
): { enrollment: LiveEnrollment; cohort: LiveCohort }[] {
  const items: { enrollment: LiveEnrollment; cohort: LiveCohort }[] = []
  for (const enrollment of catalog.enrollments) {
    if (enrollment.status !== 'active') continue
    const cohort = catalog.cohorts.find((item) => item.id === enrollment.cohortId)
    if (cohort && liveRecordingPolicyOf(cohort)) items.push({ enrollment, cohort })
  }
  return items
}

/**
 * A autorização da gravação, assento por assento (proposta Família, Etapa 4). A turma só grava
 * com a autorização de TODAS as famílias, na versão atual do texto e no prazo atual: quem decide
 * é o Members; a tela só mostra o texto e manda a decisão.
 */
export function LiveRecordingConsents({
  catalog,
  onDecided,
  cardClassName = 'kids-carta',
}: {
  catalog: LiveCatalogView
  onDecided(): void
  cardClassName?: string
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [conflict, setConflict] = useState<{
    enrollmentId: string
    granted: boolean
    catalog: LiveCatalogView
    refreshRequested: boolean
  } | null>(null)
  const lifetime = useRef({ catalog, mounted: true })
  if (lifetime.current.catalog !== catalog) {
    lifetime.current = { catalog, mounted: true }
    if (busy !== null) setBusy(null)
    if (error !== null) setError(null)
  }
  useLayoutEffect(() => {
    lifetime.current.mounted = true
    return () => {
      lifetime.current.mounted = false
    }
  }, [])
  const items = recordingConsentItems(catalog)
  if (!items.length) return null

  async function decide(enrollmentId: string, granted: boolean) {
    const selected = items.find((item) => item.enrollment.id === enrollmentId)
    const policy = selected && liveRecordingPolicyOf(selected.cohort)
    if (
      !policy ||
      busy !== null ||
      lifetime.current.catalog !== catalog ||
      !lifetime.current.mounted
    )
      return
    const scope = lifetime.current
    const current = () => lifetime.current === scope && scope.mounted
    const command = LiveRecordingConsentDecisionSchema.parse({
      granted,
      termsVersion: LIVE_RECORDING_TERMS_VERSION,
      policy: { purpose: policy.purpose, retentionDays: policy.retentionDays },
    })
    setBusy(enrollmentId)
    setError(null)
    try {
      await liveRequest(parentLiveEnrollmentPath(enrollmentId, 'recording-consent'), command)
      if (!current()) return
      setConflict(null)
      onDecided()
    } catch (cause) {
      if (!current()) return
      if (cause instanceof LiveRequestError && cause.status === 409)
        setConflict({ enrollmentId, granted, catalog, refreshRequested: false })
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a sua escolha.')
    } finally {
      if (current()) setBusy(null)
    }
  }

  return (
    <section className={`${cardClassName} space-y-3 p-6`} data-live-recording-consents>
      <h2 className="sz-display text-2xl">Gravação dos encontros</h2>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {items.map(({ enrollment, cohort }) => {
        const policy = liveRecordingPolicyOf(cohort)!
        const granted = liveRecordingConsentValid(enrollment.recordingConsent, policy)
        const pending = conflict?.enrollmentId === enrollment.id ? conflict : null
        const requested = pending?.granted ?? !granted
        const needsRefresh =
          pending !== null && (!pending.refreshRequested || pending.catalog === catalog)
        const who = enrollment.learnerId ? enrollment.learnerName : null
        return (
          <article
            key={enrollment.id}
            className="space-y-2 rounded-xl border p-4"
            data-live-recording-consent={granted ? 'granted' : 'pending'}
          >
            <h3 className="font-bold">
              {cohort.title}
              {who ? ` · ${who}` : ''}
            </h3>
            <p className="text-sm">{liveRecordingConsentText(policy)}</p>
            <p className="text-sm font-semibold">
              {granted
                ? 'Há autorização registrada para esta política.'
                : 'Esta política ainda precisa de autorização para este assento.'}
            </p>
            {pending ? (
              <div className="space-y-2 text-sm" role="status">
                <p>
                  Sua escolha de {pending.granted ? 'autorizar' : 'retirar a autorização'} ainda não
                  foi salva. Leia o texto atualizado antes de decidir novamente.
                </p>
                {needsRefresh ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setConflict({ ...pending, refreshRequested: true })
                      onDecided()
                    }}
                  >
                    Atualizar texto
                  </Button>
                ) : null}
              </div>
            ) : null}
            <Button
              variant={requested ? 'default' : 'outline'}
              className="min-h-11"
              disabled={busy !== null || needsRefresh}
              onClick={() => void decide(enrollment.id, requested)}
            >
              {busy === enrollment.id
                ? 'Salvando…'
                : requested
                  ? 'Autorizar a gravação'
                  : 'Retirar a autorização'}
            </Button>
          </article>
        )
      })}
    </section>
  )
}
