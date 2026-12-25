import { describe, expect, test } from 'bun:test'
import { turnCatchUpSteps } from '../../src/application/rooms/room-authority'

// MP-23: a vez em tempo real não para durante a queda. Depois da retomada, a rodada de turnos anda
// o tempo que ficou fora do ar (em ticks de 30 Hz), no máximo até o tick do fim da vez.

describe('quanto a vez anda depois da queda', () => {
  test('o tempo fora do ar, em ticks inteiros, quando a vez ainda não venceu', () => {
    expect(turnCatchUpSteps({ elapsedMs: 12_000, tick: 150, turnDeadlineTick: 900 })).toBe(360)
    expect(turnCatchUpSteps({ elapsedMs: 1_010, tick: 150, turnDeadlineTick: 900 })).toBe(30)
  })

  test('a vez venceu durante a queda: anda até o tick do fim (o quadro dele leva o fim da vez)', () => {
    expect(turnCatchUpSteps({ elapsedMs: 40_000, tick: 150, turnDeadlineTick: 900 })).toBe(750)
    expect(turnCatchUpSteps({ elapsedMs: 25_000, tick: 150, turnDeadlineTick: 900 })).toBe(750)
  })

  test('sem tempo fora do ar, ou relógio de outro processo atrasado, nada anda', () => {
    expect(turnCatchUpSteps({ elapsedMs: 0, tick: 150, turnDeadlineTick: 900 })).toBe(0)
    expect(turnCatchUpSteps({ elapsedMs: -5_000, tick: 150, turnDeadlineTick: 900 })).toBe(0)
    expect(turnCatchUpSteps({ elapsedMs: 20, tick: 150, turnDeadlineTick: 900 })).toBe(0)
  })

  test('o prazo já passou no estado retomado: nada anda (o próximo quadro leva o fim da vez)', () => {
    expect(turnCatchUpSteps({ elapsedMs: 9_000, tick: 900, turnDeadlineTick: 900 })).toBe(0)
    expect(turnCatchUpSteps({ elapsedMs: 9_000, tick: 950, turnDeadlineTick: 900 })).toBe(0)
  })
})
