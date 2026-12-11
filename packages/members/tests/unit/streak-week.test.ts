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
