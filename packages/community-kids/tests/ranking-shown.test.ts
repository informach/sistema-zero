import { describe, expect, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { rankingShownFor } from '../src/lib/gamification-label'
import type { GamificationMeView } from '../src/lib/types'

/**
 * Trilhas por faixa (G1 e U1): a régua do item Ranking do menu e do "Meu perfil". A chave dos pais
 * vence; sem escolha, vale o padrão que o members manda pronto, pela faixa da IDADE (desligado na
 * Faísca e sem idade conhecida; decisão de 07/12/2026).
 */
function gam(over: Partial<GamificationMeView>): GamificationMeView {
  return {
    xp: 0,
    streak: { current: 0, best: 0, activeToday: false },
    badges: [],
    parentControls: DEFAULT_PARENT_CONTROLS,
    ageBand: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
    rankingDefault: true,
    ...over,
  }
}

describe('rankingShownFor', () => {
  test('o padrão pela idade, pronto do members: desligado na Faísca e ligado nas outras', () => {
    expect(rankingShownFor(gam({}))).toBe(true)
    expect(
      rankingShownFor(
        gam({
          ageBand: { band: 'faisca', source: 'age', classEndsOn: null, stale: false },
          rankingDefault: false,
        }),
      ),
    ).toBe(false)
  })

  test('a Faísca de 5 anos numa turma Explorador fica fora sem a escolha dos pais', () => {
    const turma = {
      band: 'explorador' as const,
      source: 'class' as const,
      classEndsOn: '2027-12-15',
      stale: false,
    }
    expect(rankingShownFor(gam({ ageBand: turma, rankingDefault: false }))).toBe(false)
    // O members antigo, sem o padrão pronto: fora (nunca deduzido da faixa da turma).
    expect(rankingShownFor(gam({ ageBand: turma, rankingDefault: undefined }))).toBe(false)
    expect(
      rankingShownFor(
        gam({
          ageBand: turma,
          rankingDefault: false,
          parentControls: { ...DEFAULT_PARENT_CONTROLS, ranking: true },
        }),
      ),
    ).toBe(true)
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
        gam({
          ageBand: faisca,
          rankingDefault: false,
          parentControls: { ...DEFAULT_PARENT_CONTROLS, ranking: true },
        }),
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
