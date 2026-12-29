import { describe, expect, test } from 'bun:test'
import { WorkshopDeliveryModeSchema } from '../src/learning-context'
import {
  isLiveDeliveryMode,
  LIVE_CAPACITY_LIMITS,
  LIVE_DELIVERY_MODES,
  liveCapacityIssue,
  liveDeliveryModeOf,
  liveDeliveryUsesMedia,
} from '../src/live'

describe('modalidade da turma ao vivo (proposta Família, Etapa 4)', () => {
  test('a régua é a da oficina e a turma antiga é online', () => {
    expect([...LIVE_DELIVERY_MODES]).toEqual([...WorkshopDeliveryModeSchema.options])
    expect(liveDeliveryModeOf({})).toBe('online_live')
    expect(liveDeliveryModeOf({ deliveryMode: 'onsite' })).toBe('onsite')
    expect(isLiveDeliveryMode('onsite')).toBe(true)
    expect(isLiveDeliveryMode('hybrid')).toBe(false)
    expect(isLiveDeliveryMode(undefined)).toBe(false)
  })

  test('só a online usa transmissão', () => {
    expect(liveDeliveryUsesMedia('online_live')).toBe(true)
    expect(liveDeliveryUsesMedia('onsite')).toBe(false)
  })

  test('a capacidade cabe no teto de cada modalidade', () => {
    expect(LIVE_CAPACITY_LIMITS).toEqual({ online_live: 8, onsite: 20 })
    expect(liveCapacityIssue('online_live', 8)).toBeNull()
    expect(liveCapacityIssue('online_live', 9)).toBe('Uma turma online tem de 1 a 8 participantes.')
    expect(liveCapacityIssue('onsite', 20)).toBeNull()
    expect(liveCapacityIssue('onsite', 21)).toBe(
      'Uma turma presencial tem de 1 a 20 participantes.',
    )
    for (const bad of [0, -1, 2.5, Number.NaN, '4', null])
      expect(liveCapacityIssue('onsite', bad)).not.toBeNull()
  })
})
