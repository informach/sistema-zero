import { randomUUID } from 'node:crypto'
import { WeeklyParentReportGamesRequestSchema } from '../../src/hub-subject-report/weekly-parent'

/** Dados sintéticos; não atesta Auth ou banco. B atual é distinto de A histórico. */
export function weeklyParentReportGamesFixture() {
  let now = Date.parse('2026-12-03T12:00:00.000Z')
  const creator = randomUUID(),
    guardian = randomUUID(),
    profileIds = [randomUUID(), randomUUID()].sort(),
    birth = '2026-01-01T00:00:00.123456Z',
    request = WeeklyParentReportGamesRequestSchema.parse({
      purpose: 'weekly_parent_report_games_v1',
      consumer: 'members',
      operationId: randomUUID(),
      scope: {
        guardian: { accountId: guardian, generationCreatedAt: birth },
        children: profileIds.map((profileId) => ({
          identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
          generationCreatedAt: birth,
          authorizationVersion: 3,
          basis: 'guardian',
        })),
        weekKey: 'w:2026-11-30',
        report: { from: '2026-11-30T03:00:00.000Z', observedAt: new Date(now).toISOString() },
      },
      window: {
        checkedAt: new Date(now).toISOString(),
        validUntil: new Date(now + 2000).toISOString(),
      },
      pages: profileIds.map((profileId) => ({ profileId, after: null, limit: 2 })),
    })
  return {
    request,
    creator,
    guardian,
    birth,
    profileIds,
    clock: () => new Date(now),
    setTime: (value: number) => {
      now = value
    },
  }
}
