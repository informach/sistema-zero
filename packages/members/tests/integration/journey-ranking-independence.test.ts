import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp } from '../helpers'

test('ranking pendente não derruba a Jornada real nem altera XP, moedas ou conquistas', async () => {
  const h = buildApp()
  const profileId = randomUUID()
  const creator = randomUUID()
  h.kidsJourneySnapshots.owners.set(profileId, creator)
  h.kidsJourneySnapshots.earned.set(profileId, {
    level: 'coder',
    capabilities: ['studio'],
    courseAccess: { entry: [], expanded: [], reward: [] },
  })
  const headers = {
    'x-auth-user-id': profileId,
    'x-auth-account-id': creator,
    'x-auth-kids-context': 'student',
  }
  const plain = await h.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids', { headers }),
  )
  expect(plain.status).toBe(200)
  const baseline = await plain.json()
  expect(baseline.kidsJourney.earned.level).toBe('coder')
  const eventsBefore = JSON.stringify(h.gamification.events)
  const requested = await h.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids&ranking=true', { headers }),
  )
  expect(requested.status).toBe(200)
  const body = await requested.json()
  expect(body.rankingUnavailable).toBe(true)
  expect(body).not.toHaveProperty('ranking')
  const { rankingUnavailable, ...actual } = body
  expect(rankingUnavailable).toBe(true)
  expect(actual).toEqual(baseline)
  expect(JSON.stringify(h.gamification.events)).toBe(eventsBefore)
})

test('ranking opcional não transforma uma identidade recusada em Jornada disponível', async () => {
  const h = buildApp({
    ownGamificationAuthority: {
      resolve: async () => {
        throw new Error('Fonte atual indisponível no ensaio.')
      },
    },
  })
  const response = await h.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids&ranking=true', {
      headers: {
        'x-auth-user-id': randomUUID(),
        'x-auth-account-id': randomUUID(),
        'x-auth-kids-context': 'student',
      },
    }),
  )
  expect(response.status).not.toBe(200)
  const body = await response.json()
  expect(body).not.toHaveProperty('kidsJourney')
  expect(body).not.toHaveProperty('rankingUnavailable')
})
