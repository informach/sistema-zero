import { describe, expect, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { rankingShownFor } from '../src/lib/gamification-label'
import type { GamificationMeView } from '../src/lib/types'

/**
 * Trilhas por faixa (G1 e U1): a régua do item Ranking do menu e do "Meu perfil". A chave dos pais
 * vence; sem escolha, vale o padrão da faixa (desligado na Faísca).
 */
function gam(over: Partial<GamificationMeView>): GamificationMeView {
  return {
    xp: 0,
    streak: { current: 0, best: 0, activeToday: false },
    badges: [],
    level: null,
    parentControls: DEFAULT_PARENT_CONTROLS,
    ageBand: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
    ...over,
  }
}

describe('rankingShownFor', () => {
  test('o padrão da faixa: desligado na Faísca e ligado nas outras', () => {
    expect(rankingShownFor(gam({}))).toBe(true)
    expect(
      rankingShownFor(
        gam({ ageBand: { band: 'faisca', source: 'age', classEndsOn: null, stale: false } }),
      ),
    ).toBe(false)
  })

  test('a escolha dos pais vence o padrão da faixa, nos dois sentidos', () => {
    const faisca = {
      band: 'faisca' as const,
      source: 'age' as const,
      classEndsOn: null,
      stale: false,
    }
    expect(
      rankingShownFor(
        gam({ ageBand: faisca, parentControls: { ...DEFAULT_PARENT_CONTROLS, ranking: true } }),
      ),
    ).toBe(true)
    expect(
      rankingShownFor(gam({ parentControls: { ...DEFAULT_PARENT_CONTROLS, ranking: false } })),
    ).toBe(false)
  })

  test('fora do acesso da conta, desligado', () => {
    expect(rankingShownFor(gam({ rankingNotInPlan: true }))).toBe(false)
  })

  test('a leitura que falhou e a faixa que não respondeu não encolhem o menu', () => {
    expect(rankingShownFor(null)).toBe(true)
    expect(
      rankingShownFor(
        gam({ ageBand: { band: null, source: 'none', classEndsOn: null, stale: true } }),
      ),
    ).toBe(true)
  })
})
