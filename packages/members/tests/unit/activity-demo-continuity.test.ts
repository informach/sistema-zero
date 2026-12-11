import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { WorkContinuityService } from '../../src/application/access-rights/work-continuity.service'
import { GrantEvidenceSchema } from '../../src/domain/access-rights/access-facts'
import { OriginalWorkStart, RecordWorkStartSchema } from '../../src/domain/access-rights/work-start'
import { demoRetentionEnd } from '../../src/infrastructure/persistence/drizzle/activity-demo-continuity'

function fixture() {
  const profileId = randomUUID(),
    accountId = randomUUID(),
    libraryId = randomUUID()
  const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
  const resource = {
    kind: 'activity_library' as const,
    libraryId,
    catalogAudience: 'family' as const,
  }
  const command = RecordWorkStartSchema.parse({
    profileId,
    owner: { kind: 'adult_account', accountId },
    work: { kind: 'activity_demo', demoId: randomUUID(), accountId },
    licensedResource: resource,
  })
  const evidence = GrantEvidenceSchema.parse({
    source: { ...source, state: 'confirmed' },
    allocation: null,
    familyDependency: null,
    grant: {
      id: randomUUID(),
      source,
      resource,
      beneficiary: { kind: 'profile', profileId },
      actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
      startsAt: '2026-12-01T00:00:00Z',
      endsAt: '2027-01-01T00:00:00Z',
      policyVersion: 'fixture',
      status: 'active',
    },
  })
  return { command, evidence, at: new Date('2026-12-05T00:00:00Z') }
}
test('original demo start records adult owner separately from the real licensed child', () => {
  const f = fixture(),
    original = OriginalWorkStart.prepare(f.command, [f.evidence], f.at)
  expect(original.rows[0]?.owner).toEqual(f.command.owner)
  expect(original.rows[0]?.profileId).toBe(f.command.profileId)
  expect(original.rows[0]?.profileId).not.toBe(f.command.owner?.accountId)
  expect(() =>
    OriginalWorkStart.prepare(
      { ...f.command, owner: { kind: 'adult_account', accountId: randomUUID() } },
      [f.evidence],
      f.at,
    ),
  ).toThrow()
  expect(() =>
    OriginalWorkStart.prepare(
      { ...f.command, licensedResource: { kind: 'course', courseId: randomUUID() } },
      [f.evidence],
      f.at,
    ),
  ).toThrow()
})
test('generic recordStart cannot accept an adult demo receipt from any caller', async () => {
  let touched = 0
  const service = new WorkContinuityService({
    rights: {
      evidence: async () => {
        touched++
        return []
      },
    },
    operations: {
      insertWorkStarts: async () => {
        touched++
        return []
      },
      continuityCandidates: async () => [],
      issueContinuity: async () => {},
    },
    ownership: { owns: async () => true },
    clock: () => new Date(),
    logger: createLogger({ level: 'error' }),
  })
  const f = fixture()
  await expect(service.recordStart(f.command)).rejects.toThrow()
  expect(touched).toBe(0)
})
test('retention is twelve calendar months from the real end, including leap-day clamping', () => {
  expect(demoRetentionEnd(Date.parse('2028-02-29T12:00:00Z'))).toBe('2029-02-28T12:00:00.000Z')
  expect(demoRetentionEnd(Date.parse('2026-12-31T12:00:00Z'), 11)).toBe('2027-11-30T12:00:00.000Z')
})
