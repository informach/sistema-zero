import {
  LIVE_RECORDING_TERMS_VERSION,
  liveRecordingGate,
  liveRecordingPolicyOf,
  liveRecordingRetainUntil,
} from '@sistemazero/core/live'
import type { LiveCohortAggregate } from '../ports/live-repository.port'
import { LiveConflictError, LiveUnavailableError } from './live.errors'

/** Must run under the cohort lock, in the transaction that allocates the recorder command. */
export function admitLiveRecording(aggregate: LiveCohortAggregate, occurrenceId: string, at: Date) {
  const occurrence = aggregate.occurrences.find((item) => item.id === occurrenceId)
  if (!occurrence) throw new LiveUnavailableError()
  const gate = liveRecordingGate(aggregate.cohort, aggregate.enrollments)
  if (gate.status !== 'allowed')
    throw new LiveConflictError('A autorização atual não permite gravar este encontro.')
  const policy = liveRecordingPolicyOf(aggregate.cohort)
  if (!policy) throw new LiveConflictError('Esta turma não grava os encontros.')
  if (!occurrence.recording.policySnapshot) {
    // A prior capture without a snapshot is ambiguous; never assign it today's policy.
    if (occurrence.recording.state !== 'not_started')
      throw new LiveUnavailableError('A política original da gravação não está qualificada.')
    const retainUntil = liveRecordingRetainUntil(occurrence.endsAt, policy)
    occurrence.recording.policySnapshot = {
      ...policy,
      termsVersion: LIVE_RECORDING_TERMS_VERSION,
      acceptedAt: at.toISOString(),
      retainUntil,
    }
    occurrence.recording.retainUntil = retainUntil
  }
  const snapshot = occurrence.recording.policySnapshot
  if (
    !Number.isFinite(Date.parse(snapshot.retainUntil)) ||
    occurrence.recording.retainUntil !== snapshot.retainUntil ||
    Date.parse(snapshot.retainUntil) <= at.getTime()
  )
    throw new LiveUnavailableError('O prazo original da gravação não está qualificado.')
  return snapshot
}
