import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { projectWorkContinuity } from '../../src/application/access-rights/work-continuity.service'
import { FamilyDependencyUnavailableError } from '../../src/domain/access-rights/family-dependency.errors'
import { WorkContinuityAuthorization } from '../../src/domain/access-rights/work-continuity-authorization'
import type { ContinuityCandidate } from '../../src/domain/ports/access-rights-operations.port'

function fixture() {
  const at = Date.parse('2026-12-01T12:00:00Z')
  const window = createAuthorityWindow({
    clock: () => new Date(at),
    unavailable: () => new FamilyDependencyUnavailableError(),
  })
  const profileId = randomUUID()
  const resource = { kind: 'course' as const, courseId: randomUUID() }
  const candidate: ContinuityCandidate = {
    workStartId: randomUUID(),
    profileId,
    work: { kind: 'activity_attempt', attemptId: randomUUID() },
    licensedResource: resource,
    startedAtMs: at - 500,
    allowedActions: ['edit', 'read', 'export'],
    sourceKind: 'purchase',
    sourceId: randomUUID(),
    sourceState: 'confirmed',
    grant: {
      id: randomUUID(),
      resource,
      sourceVersion: 1,
      beneficiaryKind: 'profile',
      beneficiaryId: profileId,
      actions: ['start', 'edit', 'read', 'export'],
      startsAtMs: at - 1000,
      endsAtMs: at - 100,
      revokedAtMs: null,
      policyVersion: 'fixture',
      status: 'active',
    },
    allocation: null,
    ending: null,
    segmentStartMs: at - 1000,
    segmentEndMs: at - 100,
  }
  const authorization = new WorkContinuityAuthorization(window, undefined, candidate)
  return { at, window, authorization, issue: projectWorkContinuity(candidate, new Date(at)) }
}

test('continuity authorization binds the exact work, grant and coverage interval', () => {
  const { authorization, issue } = fixture()
  expect(() => authorization.assertIssue(issue)).not.toThrow()
  expect(() => authorization.assertIssue({ ...issue, grantId: randomUUID() })).toThrow(
    FamilyDependencyUnavailableError,
  )
  expect(() =>
    authorization.assertIssue({
      ...issue,
      coveredUntil: new Date(issue.coveredUntil.getTime() + 1),
    }),
  ).toThrow(FamilyDependencyUnavailableError)
  expect(Object.isFrozen(authorization)).toBe(true)
})

test('continuity issuance cannot restart a physical lease with a frozen civil clock', async () => {
  const { at, window, authorization, issue } = fixture()
  window.narrow(new Date(at + 60).toISOString())
  await Bun.sleep(80)
  expect(() => authorization.assertIssue(issue)).toThrow(FamilyDependencyUnavailableError)
})
