import { describe, expect, test } from 'bun:test'
import {
  createTrainingRoundTracker,
  readTrainingRound,
  TRAINING_ROUNDS_MAX,
} from '../src/lib/training-round'

const aviso = (change: Record<string, unknown> = {}) => ({
  type: 'sz:round-played',
  round: 1,
  total: 10,
  correct: true,
  firstTry: true,
  ...change,
})

describe('aviso de rodada do Jogo de Treino', () => {
  test('lê só o aviso bem formado', () => {
    expect(readTrainingRound(aviso())).toEqual({
      round: 1,
      total: 10,
      correct: true,
      firstTry: true,
    })
    expect(readTrainingRound(aviso({ correct: false, firstTry: false }))?.correct).toBe(false)
    expect(readTrainingRound(aviso({ round: 10 }))?.round).toBe(10)
    expect(readTrainingRound(aviso({ total: TRAINING_ROUNDS_MAX, round: 50 }))?.total).toBe(50)
  })

  test('recusa números tortos, fora da faixa e booleanos frouxos', () => {
    for (const torto of [
      null,
      'sz:round-played',
      aviso({ type: 'sz:game-interaction' }),
      aviso({ round: 0 }),
      aviso({ round: 1.5 }),
      aviso({ round: '1' }),
      aviso({ round: Number.NaN }),
      aviso({ round: Number.POSITIVE_INFINITY }),
      aviso({ round: 11 }),
      aviso({ total: 0 }),
      aviso({ total: TRAINING_ROUNDS_MAX + 1, round: 1 }),
      aviso({ correct: 1 }),
      aviso({ firstTry: 'true' }),
      aviso({ correct: false, firstTry: true }),
    ])
      expect(readTrainingRound(torto)).toBeNull()
  })

  test('conta cada rodada nova uma vez e descarta a execução anterior', () => {
    const accept = createTrainingRoundTracker()
    const r = (round: number, total = 10) => ({ round, total, correct: true, firstTry: false })
    expect(accept(r(2))).toBe(false) // sem execução começada
    expect(accept(r(1))).toBe(true)
    expect(accept(r(1))).toBe(false) // repetido
    expect(accept(r(2))).toBe(true)
    expect(accept(r(2))).toBe(false)
    expect(accept(r(3, 5))).toBe(false) // outro total: não é desta execução
    expect(accept(r(4))).toBe(true)
    expect(accept(r(3))).toBe(false) // atrasado
    expect(accept(r(1))).toBe(true) // o jogo recomeçou
    expect(accept(r(4))).toBe(true)
  })
})
