import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LIVE_RECORDING_TERMS_VERSION } from '@sistemazero/core/live'
import {
  LiveAccessError,
  LiveConflictError,
  LiveNotFoundError,
} from '../../src/domain/live/live.errors'
import { LiveOperationWindow } from '../../src/domain/live/live-operation-window'
import { admitLiveRecording } from '../../src/domain/live/recording-admission'
import { liveFixture } from '../fakes/live-fixture'
import { liveParentActor } from '../fakes/live-parent-authority'

const errorOf = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
test('remote Auth short lease is consumed from the original pre-RPC monotonic start, not the local wall-clock offset', () => {
  let wall = 0,
    mono = 0
  const window = new LiveOperationWindow(
    () => new Date(wall),
    new Date(10000).toISOString(),
    () => mono,
  )
  wall = 1050
  mono = 1050
  expect(() =>
    window.narrow({
      checkedAt: new Date(1000).toISOString(),
      validUntil: new Date(1100).toISOString(),
    }),
  ).toThrow()
})
test('an on-time remote lease retains its factual checkedAt and never rearms on a later observation', () => {
  let wall = 0,
    mono = 0
  const window = new LiveOperationWindow(
    () => new Date(wall),
    new Date(10000).toISOString(),
    () => mono,
  )
  wall = 50
  mono = 50
  window.narrow({
    checkedAt: new Date(0).toISOString(),
    validUntil: new Date(100).toISOString(),
  })
  expect(window.checkedAt).toBe(new Date(0).toISOString())
  expect(window.remainingMs).toBeLessThanOrEqual(50)
  wall = 60
  mono = 100
  expect(() => window.assertCurrent()).toThrow()
})
test('recording consent refuses a policy different from the exact policy the family read', async () => {
  const f = await liveFixture(),
    seen = { purpose: 'cohort_replay' as const, retentionDays: 1 }
  await f.live.updateCohort({ ...f.teacher, admin: true }, f.cohort.id, { recordingPolicy: seen })
  const decision = { granted: true, termsVersion: LIVE_RECORDING_TERMS_VERSION, policy: seen }
  await f.live.updateCohort({ ...f.teacher, admin: true }, f.cohort.id, {
    recordingPolicy: { ...seen, retentionDays: 90 },
  })
  const enrollment = (await f.repository.findCohort(f.cohort.id))!.enrollments[0]!
  const failure = await errorOf(f.live.decideRecordingConsent(f.parent, enrollment.id, decision))
  expect(failure).toBeInstanceOf(LiveConflictError)
})

test('current second guardian can list and decide without adopting the historical payer; former guardian cannot', async () => {
  const f = await liveFixture(),
    second = liveParentActor(randomUUID(), randomUUID(), f.clock())
  f.sessions.set(second.id, second.sessionId!)
  f.guardians.set(second.id, new Set([f.child.id]))
  f.guardians.delete(f.parent.id)
  await f.live.updateCohort({ ...f.teacher, admin: true }, f.cohort.id, { status: 'closed' })
  expect((await f.live.catalog(second, 'parents')).enrollments.map((item) => item.id)).toEqual([
    f.enrollment.id,
  ])
  expect((await f.live.catalog(f.parent, 'parents')).enrollments).toEqual([])
  const decision = {
    granted: false,
    termsVersion: LIVE_RECORDING_TERMS_VERSION,
    policy: { purpose: 'cohort_replay' as const, retentionDays: 30 },
  }
  expect(
    await errorOf(f.live.decideRecordingConsent(f.parent, f.enrollment.id, decision)),
  ).toBeInstanceOf(LiveNotFoundError)
  const result = await f.live.decideRecordingConsent(second, f.enrollment.id, decision)
  expect(result.accountId).toBe(f.parent.id)
  expect(result.recordingConsent?.decidedBy).toBe(second.id)
  f.sessions.delete(second.id)
  expect(
    await errorOf(f.live.decideRecordingConsent(second, f.enrollment.id, decision)),
  ).toBeInstanceOf(LiveAccessError)
})

test('a delayed recorder ACK cannot extend the policy frozen before capture, even after policy is disabled', async () => {
  const f = await liveFixture(),
    policy = { purpose: 'cohort_replay' as const, retentionDays: 1 }
  await f.live.updateCohort({ ...f.teacher, admin: true }, f.cohort.id, { recordingPolicy: policy })
  await f.live.decideRecordingConsent(f.parent, f.enrollment.id, {
    granted: true,
    termsVersion: LIVE_RECORDING_TERMS_VERSION,
    policy,
  })
  const snapshot = await f.repository.roomTransaction({ sessionId: f.session.id }, (aggregate) =>
    admitLiveRecording(aggregate, f.session.occurrenceId, f.clock()),
  )
  await f.live.updateCohort({ ...f.teacher, admin: true }, f.cohort.id, {
    recordingPolicy: { ...policy, retentionDays: 90 },
  })
  const first = await f.live.setRecordingState(f.session.occurrenceId, { state: 'recording' })
  expect(first.retainUntil).toBe(snapshot.retainUntil)
  await f.live.updateCohort({ ...f.teacher, admin: true }, f.cohort.id, { recordingPolicy: null })
  const acknowledged = await f.live.setRecordingState(f.session.occurrenceId, {
    state: 'review',
    storageKey: `live/recordings/${f.session.occurrenceId}/replay.mp4`,
  })
  expect(acknowledged.policySnapshot).toEqual(snapshot)
  expect(acknowledged.retainUntil).toBe(snapshot.retainUntil)
})
