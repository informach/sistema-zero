import { describe, expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 } from './limits'
import {
  parseRoomReactionEvent,
  parseRoomReactionRequest,
  ROOM_REACTION_INTERVAL_MS,
  ROOM_REACTION_SHOW_MS,
  ROOM_REACTION_TEXT,
  ROOM_REACTIONS,
  reactionAllowedAt,
} from './reactions'

describe('reações prontas da sala (MP-45)', () => {
  test('são as seis aprovadas, na ordem da tela, com o texto exato', () => {
    expect(ROOM_REACTIONS.map((id) => ROOM_REACTION_TEXT[id])).toEqual([
      'Boa!',
      'Haha!',
      'Uau!',
      'Valeu!',
      'De novo?',
      'Espera!',
    ])
  })

  test('o intervalo é o do contrato de limites e a reação aparece por 3 segundos', () => {
    expect(ROOM_REACTION_INTERVAL_MS).toBe(MULTIPLAYER_LIMITS_V1.reactionIntervalMs)
    expect(ROOM_REACTION_INTERVAL_MS).toBe(2_000)
    expect(ROOM_REACTION_SHOW_MS).toBe(3_000)
  })

  test('o pedido só leva um id da lista: nada de texto livre nem campo a mais', () => {
    expect(parseRoomReactionRequest({ reaction: 'boa' })).toEqual({ reaction: 'boa' })
    for (const bad of [
      undefined,
      null,
      'boa',
      {},
      { reaction: 'Boa!' },
      { reaction: 'oi, me chama no zap' },
      { reaction: 'boa', text: 'oi' },
      { reaction: 'boa', slot: 2 },
      { reaction: ['boa'] },
      { reaction: '__proto__' },
      { reaction: 'toString' },
    ])
      expect(parseRoomReactionRequest(bad)).toBeNull()
  })

  test('o repasse diz só o lugar e a reação', () => {
    expect(parseRoomReactionEvent({ slot: 3, reaction: 'valeu' })).toEqual({
      slot: 3,
      reaction: 'valeu',
    })
    for (const bad of [
      { slot: 0, reaction: 'valeu' },
      { slot: 5, reaction: 'valeu' },
      { slot: 1.5, reaction: 'valeu' },
      { slot: 1, reaction: 'tchau' },
      { slot: 1, reaction: 'valeu', profileId: 'x' },
    ])
      expect(parseRoomReactionEvent(bad)).toBeNull()
  })

  test('uma reação a cada 2 segundos por pessoa', () => {
    expect(reactionAllowedAt(null, 1_000)).toBe(true)
    expect(reactionAllowedAt(1_000, 2_999)).toBe(false)
    expect(reactionAllowedAt(1_000, 3_000)).toBe(true)
    // Relógio que voltou não abre uma brecha.
    expect(reactionAllowedAt(5_000, 4_000)).toBe(false)
  })
})
