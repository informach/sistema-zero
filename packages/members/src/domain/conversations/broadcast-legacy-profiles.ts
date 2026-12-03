import type {
  ConversationDeliveryLifecycleRecord,
  LearningEventDeliveryLifecycle,
} from '@sistemazero/core/learning-identity'
import { LearningEventDeliveryLifecycleRequestSchema } from '@sistemazero/core/learning-identity'
import {
  captureLearningEventLifecycle,
  LearningEventDeliveryLifecycleUnavailableError,
} from '../learning/learning-event-lifecycle'
import { canonicalJson } from '../shared/stable-json'

/** Null custody is not proof of private registration. These facts never grant study or replace the sealed cohort. */
export function broadcastLegacyProfileRequests(
  operationId: string,
  records: readonly ConversationDeliveryLifecycleRecord[],
) {
  const ids = records
      .filter(
        (row) =>
          row.profile?.custody === null &&
          row.profile.status === 'active' &&
          row.profile.admissionState === 'ready',
      )
      .map((row) => row.profileId),
    requests = []
  for (let offset = 0; offset < ids.length; offset += 50)
    requests.push(
      LearningEventDeliveryLifecycleRequestSchema.parse({
        purpose: 'learning_event_delivery_lifecycle',
        operationId,
        subjects: ids
          .slice(offset, offset + 50)
          .map((profileId) => ({ kind: 'learner_profile', profileId })),
      }),
    )
  return requests
}

/** Revalidate the original source and exact v1/directory images in SQL consumers, not a boolean from the caller. */
export function captureBroadcastLegacyProfiles(
  input: readonly LearningEventDeliveryLifecycle[] | undefined,
  operationId: string,
  records: readonly ConversationDeliveryLifecycleRecord[],
  clock: () => Date,
) {
  const requests = broadcastLegacyProfileRequests(operationId, records),
    allowed = new Set<string>(),
    windows: ReturnType<typeof captureLearningEventLifecycle>[] = []
  if ((input?.length ?? 0) !== requests.length)
    throw new LearningEventDeliveryLifecycleUnavailableError()
  for (const [index, request] of requests.entries()) {
    const source = input?.[index]
    if (!source) throw new LearningEventDeliveryLifecycleUnavailableError()
    const current = captureLearningEventLifecycle(source, request, clock)
    for (const record of current.facts.records) {
      if (record.kind !== 'learner_profile')
        throw new LearningEventDeliveryLifecycleUnavailableError()
      const profile = records.find((row) => row.profileId === record.profileId)?.profile
      if (!profile || !record.profile) throw new LearningEventDeliveryLifecycleUnavailableError()
      const { registrationKind, ...actual } = record.profile
      const expected = {
        profileId: profile.profileId,
        creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
        status: profile.status,
        admissionState: profile.admissionState,
        detailsVersion: profile.detailsVersion,
        createdAt: profile.createdAt,
        custody: profile.custody,
      }
      if (canonicalJson(expected) !== canonicalJson(actual))
        throw new LearningEventDeliveryLifecycleUnavailableError()
      if (registrationKind === 'legacy_private') allowed.add(record.profileId)
    }
    windows.push(current)
  }
  const assertCurrent = () => {
    for (const window of windows) window.assertCurrent()
  }
  assertCurrent()
  return {
    allowed,
    assertCurrent,
    deadline: Math.min(Infinity, ...windows.map((window) => Date.parse(window.facts.validUntil))),
  }
}
