import { describe, expect, test } from 'bun:test'
import type { TrackRewardView } from '@sistemazero/core/age-bands'
import { parseSeen, pendingCelebrations, serializeSeen } from '../src/lib/track-celebrations'

const NOW = Date.parse('2026-12-07T12:00:00Z')
const at = (minutesAgo: number) => new Date(NOW - minutesAgo * 60_000).toISOString()
const reward = (over: Partial<TrackRewardView>): TrackRewardView => ({
  kind: 'track_complete',
  id: 't1',
  xp: 100,
  coins: 60,
  at: at(10),
  ...over,
})

describe('pendingCelebrations', () => {
  test('a faixa nova, a trilha completa e o desafio, nessa ordem, uma festa de cada tipo', () => {
    const pending = pendingCelebrations({
      bandCelebration: { band: 'construtor', source: 'age', coins: 100, at: at(5) },
      trackRewards: [
        reward({ kind: 'challenge', id: 'c1', at: at(3) }),
        reward({ id: 't1', at: at(20) }),
        reward({ id: 't2', at: at(2) }),
      ],
      seen: new Set(),
      now: NOW,
    })
    expect(pending.map((item) => item.kind)).toEqual(['band', 'track', 'challenge'])
    // Duas trilhas juntas: a festa é a da mais nova, e fechar marca as duas.
    const track = pending[1]
    expect(track?.kind === 'track' ? track.reward.id : null).toBe('t2')
    expect(track?.keys).toEqual(['track:t2', 'track:t1'])
  })

  test('o já visto e o que passou da janela ficam de fora', () => {
    expect(
      pendingCelebrations({
        bandCelebration: { band: 'construtor', source: 'age', coins: 100, at: at(15 * 24 * 60) },
        trackRewards: [reward({}), reward({ kind: 'challenge', id: 'c1' })],
        seen: new Set(['track:t1']),
        now: NOW,
      }).map((item) => item.kind),
    ).toEqual(['challenge'])
  })

  test('sem nada do servidor, nenhuma festa', () => {
    expect(
      pendingCelebrations({
        bandCelebration: null,
        trackRewards: undefined,
        seen: new Set(),
        now: NOW,
      }),
    ).toEqual([])
  })
})

describe('o que o aparelho guarda', () => {
  test('lixo ou formato antigo é nada visto', () => {
    expect(parseSeen(null).size).toBe(0)
    expect(parseSeen('{').size).toBe(0)
    expect(parseSeen('{"a":1}').size).toBe(0)
    expect([...parseSeen('["band:faisca", 3]')]).toEqual(['band:faisca'])
  })

  test('junta as novas e guarda só as mais novas', () => {
    const many = new Set(Array.from({ length: 250 }, (_, i) => `track:${i}`))
    const saved: string[] = JSON.parse(serializeSeen(many, ['band:inventor']))
    expect(saved).toHaveLength(200)
    expect(saved.at(-1)).toBe('band:inventor')
    expect(saved).not.toContain('track:0')
  })
})
