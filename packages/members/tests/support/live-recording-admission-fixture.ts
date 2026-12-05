import { LIVE_RECORDING_TERMS_VERSION } from '@sistemazero/core/live'
import { admitLiveRecording } from '../../src/domain/live/recording-admission'
import type { LiveRepository } from '../../src/domain/ports/live-repository.port'

/** Legacy recorder/replay tests declare accepted consent documents, then invoke the REAL
 * admission rule under the repository transaction. This does not qualify Auth or consent HTTP. */
export async function syntheticRecordingAdmission(
  repository: LiveRepository,
  occurrenceId: string,
  at: Date,
) {
  return repository.roomTransaction({ occurrenceId }, (aggregate) => {
    const policy = aggregate.cohort.recordingPolicy ?? {
      purpose: 'cohort_replay' as const,
      retentionDays: 30,
    }
    aggregate.cohort.recordingPolicy = policy
    for (const enrollment of aggregate.enrollments)
      if (enrollment.status === 'active')
        enrollment.recordingConsent = {
          granted: true,
          termsVersion: LIVE_RECORDING_TERMS_VERSION,
          policy,
          decidedAt: at.toISOString(),
          decidedBy: enrollment.accountId,
        }
    return admitLiveRecording(aggregate, occurrenceId, at)
  })
}
