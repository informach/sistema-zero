import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp } from '../helpers'

test('G3 me usa A na Jornada/fatos quando Study atual é de B distinto, sem depender de compra de B', async () => {
  const profileId = randomUUID(), creator = randomUUID(), authorizer = randomUUID(),
    context = buildApp()
  context.kidsJourneySnapshots.owners.set(profileId, creator)
  await context.gamification.award({ userId: profileId, accountId: creator, audience: 'kids',
    events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount: 10 }],
    today: '2026-06-02', now: new Date('2026-06-02T12:00:00.000Z'), privileged: false })
  const response = await context.app.handle(new Request('http://localhost/members/gamification/me?audience=kids', {
    headers: { 'x-auth-user-id': profileId, 'x-auth-account-id': authorizer, 'x-auth-kids-context': 'student' },
  }))
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ xp: 10, kidsJourney: { earned: { level: 'noob' } } })
})
