import { describe, expect, test } from 'bun:test'
import {
  RANKING_HIDDEN_BY_PARENT,
  RANKING_NOT_IN_PLAN,
  readScoreboard,
} from '../src/lib/scoreboard'

describe('leitura do ranking e da liga gerais (lote 12)', () => {
  test('conflito de classificação é diferente de indisponibilidade passageira', () => {
    expect(
      readScoreboard({
        status: 409,
        body: { error: { code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' } },
      }),
    ).toEqual({ state: 'classification-required' })
    expect(readScoreboard({ status: 409, body: { error: { code: 'SESSION_CHANGED' } } })).toEqual({
      state: 'unavailable',
    })
  })
  test('200 com corpo: o placar', () => {
    expect(readScoreboard<{ total: number }>({ status: 200, body: { total: 3 } })).toEqual({
      state: 'ok',
      data: { total: 3 },
    })
  })

  test('403 RANKING_NOT_IN_PLAN: fora do acesso, sem "tentar de novo"', () => {
    expect(
      readScoreboard({
        status: 403,
        body: { error: { code: RANKING_NOT_IN_PLAN, message: 'x' } },
      }),
    ).toEqual({ state: 'not-in-plan' })
  })

  test('403 RANKING_HIDDEN_BY_PARENT: a chave dos pais desligada, também sem tentar de novo', () => {
    expect(
      readScoreboard({
        status: 403,
        body: { error: { code: RANKING_HIDDEN_BY_PARENT, message: 'x' } },
      }),
    ).toEqual({ state: 'hidden-by-parent' })
    expect(
      readScoreboard({ status: 500, body: { error: { code: RANKING_HIDDEN_BY_PARENT } } }),
    ).toEqual({ state: 'unavailable' })
  })

  test('falha de rede, 5xx, sessão vencida e a recusa de sempre seguem indisponíveis', () => {
    expect(readScoreboard(null)).toEqual({ state: 'unavailable' })
    expect(readScoreboard({ status: 503, body: null })).toEqual({ state: 'unavailable' })
    expect(readScoreboard({ status: 401, body: {} })).toEqual({ state: 'unavailable' })
    expect(
      readScoreboard({ status: 403, body: { error: { code: 'ACCESS_DENIED', message: 'x' } } }),
    ).toEqual({ state: 'unavailable' })
    // O código certo com outro status não conta.
    expect(readScoreboard({ status: 500, body: { error: { code: RANKING_NOT_IN_PLAN } } })).toEqual(
      { state: 'unavailable' },
    )
  })
})
