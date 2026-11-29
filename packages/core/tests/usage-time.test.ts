import { describe, expect, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '../src/parent-controls'
import {
  advanceUsageClock,
  childUsageView,
  formatUsageDuration,
  isUsageTabId,
  lastUsageDays,
  STOPPED_USAGE_CLOCK,
  splitUsageSeconds,
  USAGE_GRANT_MS,
  type UsageClock,
  usageStatus,
} from '../src/usage-time'

// Famílias e Escolas, lote 4: o relógio do tempo de uso (um por perfil, nunca em dobro).

const at = (iso: string) => new Date(iso)

describe('relógio do tempo de uso', () => {
  const clock = (iso: string, tab = 'aba-a') => ({ lastBeatAt: at(iso), lastTabId: tab })

  test('o primeiro batimento só liga o relógio', () => {
    const now = at('2026-11-28T15:00:00.000Z')
    expect(advanceUsageClock(null, now, 'beat', 'aba-a')).toEqual({
      parcels: [],
      next: { lastBeatAt: now, lastTabId: 'aba-a' },
    })
    expect(advanceUsageClock(null, now, 'pause', 'aba-a')).toEqual({
      parcels: [],
      next: STOPPED_USAGE_CLOCK,
    })
  })

  test('conta o intervalo em segundos inteiros e guarda a fração para o próximo', () => {
    const result = advanceUsageClock(
      clock('2026-11-28T15:00:00.000Z'),
      at('2026-11-28T15:00:15.700Z'),
      'beat',
      'aba-a',
    )
    expect(result.parcels).toEqual([{ day: '2026-11-28', seconds: 15 }])
    expect(result.next.lastBeatAt?.toISOString()).toBe('2026-11-28T15:00:15.000Z')
  })

  test('depois da concessão conta só a concessão e recomeça agora (aba fechada não conta horas)', () => {
    const now = at('2026-11-28T16:00:00.000Z')
    const result = advanceUsageClock(clock('2026-11-28T15:00:00.000Z'), now, 'beat', 'aba-a')
    expect(result.parcels).toEqual([{ day: '2026-11-28', seconds: USAGE_GRANT_MS / 1000 }])
    expect(result.next.lastBeatAt).toEqual(now)
  })

  test('duas abas batendo intercaladas somam o tempo do relógio, não o dobro', () => {
    let state: UsageClock | null = null
    let total = 0
    const start = at('2026-11-28T15:00:00.000Z').getTime()
    // Aba A a cada 15 s, aba B a cada 15 s deslocada 7 s, durante 2 minutos.
    const beats = [
      ...Array.from({ length: 9 }, (_, i) => ({ t: start + i * 15_000, tab: 'aba-a' })),
      ...Array.from({ length: 8 }, (_, i) => ({ t: start + 7_000 + i * 15_000, tab: 'aba-b' })),
    ].sort((a, b) => a.t - b.t)
    for (const { t, tab } of beats) {
      const result = advanceUsageClock(state, new Date(t), 'beat', tab)
      total += result.parcels.reduce((sum, p) => sum + p.seconds, 0)
      state = result.next
    }
    expect(total).toBe(120)
  })

  test('a pausa da aba que bateu por último conta o que faltava e para o relógio', () => {
    const result = advanceUsageClock(
      clock('2026-11-28T15:00:00.000Z'),
      at('2026-11-28T15:00:09.000Z'),
      'pause',
      'aba-a',
    )
    expect(result.parcels).toEqual([{ day: '2026-11-28', seconds: 9 }])
    expect(result.next).toEqual(STOPPED_USAGE_CLOCK)
  })

  test('a pausa de uma aba escondida não para a aba que está em uso', () => {
    // A aba B (em uso) bateu às 15:00:00; a aba A, escondida, manda a pausa 5 s depois.
    const paused = advanceUsageClock(
      clock('2026-11-28T15:00:00.000Z', 'aba-b'),
      at('2026-11-28T15:00:05.000Z'),
      'pause',
      'aba-a',
    )
    expect(paused.parcels).toEqual([{ day: '2026-11-28', seconds: 5 }])
    expect(paused.next).toEqual({ lastBeatAt: at('2026-11-28T15:00:05.000Z'), lastTabId: 'aba-b' })
    // O batimento seguinte da aba B conta o resto, sem perder nada.
    const next = advanceUsageClock(paused.next, at('2026-11-28T15:00:15.000Z'), 'beat', 'aba-b')
    expect(next.parcels).toEqual([{ day: '2026-11-28', seconds: 10 }])
  })

  test('com a outra aba sumida (passou da concessão), a pausa para o relógio', () => {
    const result = advanceUsageClock(
      clock('2026-11-28T15:00:00.000Z', 'aba-b'),
      at('2026-11-28T15:05:00.000Z'),
      'pause',
      'aba-a',
    )
    expect(result.next).toEqual(STOPPED_USAGE_CLOCK)
  })

  test('batimento com hora anterior ao relógio não conta nada', () => {
    const result = advanceUsageClock(
      clock('2026-11-28T15:00:10.000Z'),
      at('2026-11-28T15:00:05.000Z'),
      'beat',
      'aba-a',
    )
    expect(result.parcels).toEqual([])
    expect(result.next.lastBeatAt?.toISOString()).toBe('2026-11-28T15:00:10.000Z')
  })

  test('o id da aba tem formato curto e seguro', () => {
    expect(isUsageTabId('1f0d4a52-9a6a-3f2b')).toBe(true)
    for (const ruim of ['', 'a'.repeat(65), 'aba a', 'aba/1', 1, null])
      expect(isUsageTabId(ruim)).toBe(false)
  })

  test('o intervalo que cruza a meia-noite de São Paulo é dividido entre os dois dias', () => {
    // 02:59:50 UTC = 23:59:50 em São Paulo (UTC-3).
    expect(splitUsageSeconds(at('2026-11-29T02:59:50.000Z'), 15)).toEqual([
      { day: '2026-11-28', seconds: 10 },
      { day: '2026-11-29', seconds: 5 },
    ])
  })
})

describe('limite por dia', () => {
  const comLimite = { ...DEFAULT_PARENT_CONTROLS, dailyLimitMinutes: 60 }

  test('sem limite, nada fecha', () => {
    expect(usageStatus(5000, DEFAULT_PARENT_CONTROLS, true)).toMatchObject({
      limitMinutes: null,
      remainingSeconds: null,
      warn: false,
      blocked: false,
    })
  })

  test('avisa nos últimos 5 minutos e fecha quando acaba', () => {
    expect(usageStatus(54 * 60, comLimite, true)).toMatchObject({ warn: false, blocked: false })
    expect(usageStatus(55 * 60, comLimite, true)).toMatchObject({
      remainingSeconds: 300,
      warn: true,
      blocked: false,
    })
    expect(usageStatus(60 * 60, comLimite, true)).toMatchObject({
      remainingSeconds: 0,
      warn: false,
      blocked: true,
    })
    expect(usageStatus(70 * 60, comLimite, true).blocked).toBe(true)
  })

  test('sem o aviso pedido pelos pais, fecha sem avisar', () => {
    const semAviso = { ...comLimite, limitWarning: false }
    expect(usageStatus(58 * 60, semAviso, true).warn).toBe(false)
  })

  test('quem não conta (equipe, suporte) nunca fecha', () => {
    expect(usageStatus(90 * 60, comLimite, false)).toMatchObject({
      limitMinutes: null,
      blocked: false,
      counted: false,
    })
  })
})

describe('leitura para os pais', () => {
  test('os últimos 7 dias terminam hoje, em São Paulo', () => {
    // 02:00 UTC do dia 29 ainda é dia 28 em São Paulo.
    expect(lastUsageDays(at('2026-11-29T02:00:00.000Z'), 7)).toEqual([
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
    ])
    expect(lastUsageDays(at('2026-03-02T15:00:00.000Z'), 3)).toEqual([
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ])
  })

  test('soma a semana e conta os dias com pelo menos 1 minuto', () => {
    const view = childUsageView(at('2026-11-28T15:00:00.000Z'), [
      { day: '2026-11-28', seconds: 1800 },
      { day: '2026-11-27', seconds: 30 },
      { day: '2026-11-25', seconds: 13200 },
      { day: '2026-11-10', seconds: 9999 },
    ])
    expect(view.todaySeconds).toBe(1800)
    expect(view.weekSeconds).toBe(15030)
    expect(view.activeDays).toBe(2)
    expect(view.days).toHaveLength(7)
  })

  test('o tempo como a família fala', () => {
    expect(formatUsageDuration(0)).toBe('menos de 1 min')
    expect(formatUsageDuration(59)).toBe('menos de 1 min')
    expect(formatUsageDuration(35 * 60 + 20)).toBe('35 min')
    expect(formatUsageDuration(3600)).toBe('1 h')
    expect(formatUsageDuration(4 * 3600 + 10 * 60 + 59)).toBe('4 h 10 min')
  })
})
