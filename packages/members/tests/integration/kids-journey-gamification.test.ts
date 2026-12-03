import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp } from '../helpers'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

const profileId = randomUUID(),
  accountId = randomUUID()
const headers = {
  'x-auth-user-id': profileId,
  'x-auth-account-id': accountId,
  'x-auth-kids-context': 'student',
}

test('Kids gamification exposes the canonical earned floor and policy requirements without consulting the old engine', async () => {
  const ctx = buildApp()
  ctx.kidsJourneySnapshots.earned.set(profileId, {
    level: 'coder',
    capabilities: ['studio', 'pro'],
    courseAccess: { entry: ['avancado-3d'], expanded: [], reward: [] },
  })
  const policy = ctx.kidsJourneySnapshots.policy
  ctx.kidsJourneySnapshots.policy = {
    ...policy,
    steps: policy.steps.map((step) => ({ ...step, capabilities: [] })),
  }
  const response = await ctx.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids', { headers }),
  )
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body.level.slug).toBe('coder')
  expect(body.kidsJourney.earned).toMatchObject({ level: 'coder', capabilities: ['studio', 'pro'] })
  expect(body.kidsJourney.policyVersion).toBe(1)
  expect(body).not.toHaveProperty('kidsPreview')
  expect(ctx.gamification.qualifyingJourneySlotReads).toBe(0)
  expect(ctx.kidsJourneySnapshots.snapshotReads).toBe(1)
})

test('missing materialized membership is unavailable instead of a zero-rank child', async () => {
  const ctx = buildApp()
  ctx.kidsJourneySnapshots.unavailableProfiles.add(profileId)
  const response = await ctx.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids', { headers }),
  )
  expect(response.status).toBe(503)
  const body = await response.json()
  expect(body).not.toHaveProperty('level')
  expect(body).not.toHaveProperty('kidsJourney')
})

test('equipe regular na Kids conserva adulto factual; sessão parental e suporte não viram prévia', async () => {
  const ctx = buildApp({
    ownGamificationAuthority: {
      resolve: async (actor) => {
        if (actor.kind !== 'adult_account') throw new Error('Fixture espera conta regular.')
        return currentLearningActorFixture({
          kind: 'adult_account',
          accountId: actor.accountId,
          role: 'staff',
          deliveryActor: actor,
          clock: () => new Date('2026-06-02T12:00:00.000Z'),
          authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
        })
      },
    },
  })
  const own = {
    'x-auth-user-id': accountId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
  }
  const response = await ctx.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids&ranking=true', {
      headers: own,
    }),
  )
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body).not.toHaveProperty('kidsPreview')
  expect(body).not.toHaveProperty('kidsJourney')
  expect(body).not.toHaveProperty('ranking')
  expect(body.coins.unlimited).toBe(true)
  const forbiddenHeaders: Record<string, string>[] = [
    { 'x-auth-kids-context': 'parent' },
    { 'x-auth-impersonation-mode': 'write' },
    { 'x-auth-impersonator-id': randomUUID() },
  ]
  for (const extra of forbiddenHeaders)
    expect(
      (
        await ctx.app.handle(
          new Request('http://localhost/members/gamification/me?audience=kids', {
            headers: { ...own, ...extra },
          }),
        )
      ).status,
    ).toBe(403)
})

test('Admin inspection resolves a zero-XP profile owner from the registry and never fabricates accountId=profileId', async () => {
  const ctx = buildApp()
  ctx.kidsJourneySnapshots.owners.set(profileId, accountId)
  ctx.kidsJourneySnapshots.earned.set(profileId, {
    level: 'hacker',
    capabilities: ['ai', 'pensa'],
    courseAccess: { entry: [], expanded: [], reward: [] },
  })
  const admin = {
    'x-auth-user-id': randomUUID(),
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
  }
  const response = await ctx.app.handle(
    new Request(`http://localhost/members/admin/members/${profileId}/gamification?audience=kids`, {
      headers: admin,
    }),
  )
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body.xp).toBe(0)
  expect(body.level.slug).toBe('hacker')
  // Active seed grants studio/pinta at coder and ai/pensa at hacker; the earned hacker floor preserves both steps.
  expect(body.kidsJourney.earned.capabilities).toEqual(['studio', 'pinta', 'ai', 'pensa'])
  expect(body).not.toHaveProperty('ranking')
  const unknown = await ctx.app.handle(
    new Request(
      `http://localhost/members/admin/members/${randomUUID()}/gamification?audience=kids`,
      { headers: admin },
    ),
  )
  expect(unknown.status).toBe(503)
})
