import { describe, expect, test } from 'bun:test'
import { weekDaysFrom, weekRange } from '../../src/application/gamification/streak-view'
import { InMemoryGamificationRepository } from '../fakes/in-memory'

describe('a semana dos dias seguidos', () => {
  test('a semana vai de segunda a domingo, inclusive quando hoje é domingo', () => {
    expect(weekRange('2026-12-11')).toMatchObject({ monday: '2026-12-07', sunday: '2026-12-13' })
    expect(weekRange('2026-12-13')).toMatchObject({ monday: '2026-12-07', sunday: '2026-12-13' })
    expect(weekRange('2026-12-07').days).toHaveLength(7)
    expect(weekRange('2026-12-31').sunday).toBe('2027-01-03')
  })

  test('marca só os dias desta semana que tiveram atividade', () => {
    expect(
      weekDaysFrom('2026-12-11', ['2026-12-06', '2026-12-07', '2026-12-09', '2026-12-11']),
    ).toEqual([true, false, true, false, true, false, false])
  })

  test('o repositório devolve os dias civis de São Paulo com XP, sem repetir', async () => {
    const repo = new InMemoryGamificationRepository()
    const base = { userId: 'u1', audience: 'kids' as const, sourceType: 'lesson_complete' as const }
    repo.events.push(
      // 01:30 UTC do dia 9 ainda é dia 8 em São Paulo.
      { ...base, sourceId: 'a', amount: 10, createdAt: new Date('2026-12-09T01:30:00Z') },
      { ...base, sourceId: 'b', amount: 10, createdAt: new Date('2026-12-09T15:00:00Z') },
      { ...base, sourceId: 'c', amount: 10, createdAt: new Date('2026-12-09T18:00:00Z') },
      { ...base, sourceId: 'd', amount: 0, createdAt: new Date('2026-12-10T15:00:00Z') },
      {
        ...base,
        userId: 'u2',
        sourceId: 'e',
        amount: 10,
        createdAt: new Date('2026-12-10T15:00:00Z'),
      },
    )
    expect(await repo.listActivityDates('u1', 'kids', '2026-12-07', '2026-12-13')).toEqual([
      '2026-12-08',
      '2026-12-09',
    ])
  })

  test('o XP de hoje soma só os eventos positivos do dia civil de São Paulo', async () => {
    const repo = new InMemoryGamificationRepository()
    const base = { userId: 'u1', audience: 'kids' as const, sourceType: 'lesson_complete' as const }
    repo.events.push(
      // 01:30 UTC do dia 9 ainda é dia 8 em São Paulo: não conta no dia 9.
      { ...base, sourceId: 'a', amount: 15, createdAt: new Date('2026-12-09T01:30:00Z') },
      { ...base, sourceId: 'b', amount: 10, createdAt: new Date('2026-12-09T15:00:00Z') },
      { ...base, sourceId: 'c', amount: 20, createdAt: new Date('2026-12-09T23:30:00Z') },
      { ...base, sourceId: 'd', amount: 0, createdAt: new Date('2026-12-09T16:00:00Z') },
      {
        ...base,
        audience: 'adult',
        sourceId: 'e',
        amount: 50,
        createdAt: new Date('2026-12-09T16:00:00Z'),
      },
      {
        ...base,
        userId: 'u2',
        sourceId: 'f',
        amount: 50,
        createdAt: new Date('2026-12-09T16:00:00Z'),
      },
    )
    expect(await repo.sumXpOnDate('u1', 'kids', '2026-12-09')).toBe(30)
    expect(await repo.sumXpOnDate('u1', 'kids', '2026-12-08')).toBe(15)
    expect(await repo.sumXpOnDate('u1', 'kids', '2026-12-10')).toBe(0)
  })
})

describe('Seu ritmo do adulto (Mesa da família, 15/12/2026)', () => {
  test('o adulto também recebe os dias da semana, sem o XP de hoje do Kids', async () => {
    const { GetGamificationService } = await import(
      '../../src/application/gamification/get-gamification.service'
    )
    const repo = new InMemoryGamificationRepository()
    const adult = '3e5a7c9b-1d2f-4a6b-8c0d-2e4f6a8b0c1d'
    const base = {
      userId: adult,
      audience: 'adult' as const,
      sourceType: 'lesson_complete' as const,
    }
    repo.events.push(
      { ...base, sourceId: 'a', amount: 10, createdAt: new Date('2026-12-14T15:00:00Z') },
      { ...base, sourceId: 'b', amount: 10, createdAt: new Date('2026-12-15T15:00:00Z') },
    )
    const service = new GetGamificationService(repo, () => new Date('2026-12-15T18:00:00Z'), {
      owners: async () => [],
    })
    const view = await service.execute(adult, adult, { audience: 'adult' })
    expect(view.streak.weekDays).toEqual([true, true, false, false, false, false, false])
    expect('xpToday' in view.streak).toBe(false)
  })
})
