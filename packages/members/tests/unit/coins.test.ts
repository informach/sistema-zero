import { describe, expect, test } from 'bun:test'
import {
  applyDailyCap,
  COIN_VALUES,
  DAILY_COIN_CAP,
  quizPassedCoins,
  streakMilestoneCoins,
} from '../../src/domain/gamification/coins'

describe('coins — quizPassedCoins', () => {
  test('base + bônus proporcional à nota (cap +5)', () => {
    expect(quizPassedCoins(0)).toBe(COIN_VALUES.QUIZ_PASSED_BASE)
    expect(quizPassedCoins(100)).toBe(
      COIN_VALUES.QUIZ_PASSED_BASE + COIN_VALUES.QUIZ_SCORE_BONUS_MAX,
    )
    expect(quizPassedCoins(50)).toBe(COIN_VALUES.QUIZ_PASSED_BASE + 3) // round(50/20)=3
    expect(quizPassedCoins(40)).toBe(COIN_VALUES.QUIZ_PASSED_BASE + 2) // round(40/20)=2
  })
})

describe('coins — streakMilestoneCoins', () => {
  test('só os marcos alcançados; acumulam em ordem', () => {
    expect(streakMilestoneCoins(6)).toEqual([])
    expect(streakMilestoneCoins(7)).toEqual([{ sourceId: 'streak:7', amount: 20 }])
    expect(streakMilestoneCoins(30).map((m) => m.sourceId)).toEqual(['streak:7', 'streak:30'])
    expect(streakMilestoneCoins(365).reduce((sum, m) => sum + m.amount, 0)).toBe(
      20 + 50 + 80 + 150 + 300,
    )
  })
})

describe('coins — applyDailyCap', () => {
  const moedas = (...valores: [string, number][]) =>
    valores.map(([sourceType, amount]) => ({ sourceType, amount }))

  test('abaixo do teto → concede integral', () => {
    const ganhos = moedas(['lesson_complete', 5], ['quiz_passed', 15])
    expect(applyDailyCap(ganhos, 0, DAILY_COIN_CAP)).toEqual({
      grants: ganhos,
      counted: 20,
      capped: false,
    })
  })

  test('corta no teto, descartando o excedente em ordem', () => {
    // Só 5 de espaço.
    const r = applyDailyCap(moedas(['lesson_complete', 5], ['quiz_passed', 15]), 95, 100)
    expect(r).toEqual({ grants: moedas(['lesson_complete', 5]), counted: 5, capped: true })
  })

  test('teto já atingido → nada entra', () => {
    const r = applyDailyCap(moedas(['lesson_complete', 5]), 100, 100)
    expect(r).toEqual({ grants: [], counted: 0, capped: true })
  })

  test('corte parcial de um único ganho', () => {
    const r = applyDailyCap(moedas(['quiz_passed', 15]), 90, 100)
    expect(r).toEqual({ grants: moedas(['quiz_passed', 10]), counted: 10, capped: true })
  })

  test('o baú entra inteiro com o teto cheio e não gasta o limite do dia', () => {
    const bau = moedas(['unit_complete', 15], ['track_chest', 300])
    expect(applyDailyCap(bau, 100, 100)).toEqual({ grants: bau, counted: 0, capped: false })
    const junto = applyDailyCap([...moedas(['track_chest', 300], ['lesson_complete', 5])], 95, 100)
    expect(junto.grants.map((ganho) => ganho.amount)).toEqual([300, 5])
    expect(junto).toMatchObject({ counted: 5, capped: false })
  })
})
