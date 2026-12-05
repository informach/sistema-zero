'use client'
import {
  LIVE_RECORDING_TERMS_VERSION,
  type LiveCatalogView,
  type LiveCohort,
  type LiveEnrollment,
  liveRecordingConsentText,
  liveRecordingConsentValid,
  liveRecordingPolicyOf,
} from '@sistemazero/core/live'
import { Button } from '@sistemazero/ui'
import { useState } from 'react'
import { liveRequest } from '../../lib/live/client'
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
  const items = recordingConsentItems(catalog)
  if (!items.length) return null

  async function decide(enrollmentId: string, granted: boolean) {
    setBusy(enrollmentId)
    setError(null)
    try {
      await liveRequest(parentLiveEnrollmentPath(enrollmentId, 'recording-consent'), {
        granted,
        termsVersion: LIVE_RECORDING_TERMS_VERSION,
      })
      onDecided()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a sua escolha.')
    } finally {
      setBusy(null)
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
                ? 'Você autorizou a gravação.'
                : 'Enquanto você não autorizar, os encontros desta turma não são gravados.'}
            </p>
            <Button
              variant={granted ? 'outline' : 'default'}
              className="min-h-11"
              disabled={busy !== null}
              onClick={() => void decide(enrollment.id, !granted)}
            >
              {busy === enrollment.id
                ? 'Salvando…'
                : granted
                  ? 'Retirar a autorização'
                  : 'Autorizar a gravação'}
            </Button>
          </article>
        )
      })}
    </section>
  )
}
