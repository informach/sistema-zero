import { describe, expect, test } from 'bun:test'
import { SCENE_IDS, type SceneAction } from './actions'

import { openScene, stepScene } from './engine'
import { evaluateExperimentation } from './evaluate'

import type { SceneState } from './state'

/**
 * Abertura das cenas mantidas e coerência entre a população visível e os contadores.
 */

const descobertas = (s: SceneState) => s.evidence.discoveries
const passo: SceneAction = { type: 'advance', seconds: 1 }

describe('⚠️⚠️ o caso do professor abre um mundo COERENTE', () => {
  test('os contadores dos cactos falam dos cactos que ficaram', () => {
    // Zerando só os números e deixando a população, `outside = born − removed − vivos` virava
    // NEGATIVO: a cena que existe para comparar "na tela" com "nos bastidores" abria com os dois
    // números se desmentindo ("−2 de 6 já saíram").
    const caso = openScene({
      scene: 'cleanup',
      setup: { actions: [{ type: 'advance', seconds: 3 }] },
    })
    expect(caso.crowd.born).toBe(caso.crowd.cacti.length)
    expect(caso.crowd.removed).toBe(0)
    const depois = [
      { type: 'connect' as const, port: 'cleanup' as const, enabled: true },
      passo,
      passo,
      passo,
      passo,
    ].reduce((e, a) => stepScene({ scene: 'cleanup' }, e, a), caso)
    expect(depois.crowd.removed).toBeGreaterThanOrEqual(0)
  })
})

describe('toda cena mantida abre sem antecipar descobertas', () => {
  for (const scene of SCENE_IDS)
    test(`${scene}: abre sem nenhuma meta fechada`, () => {
      // A outra metade — que existe caminho para fechar TODAS — é o que o `scenePaths` de
      // `tests/fixtures` garante, na varredura de `scene.test.ts`.
      const inicial = openScene({ scene })
      expect(descobertas(inicial)).toHaveLength(0)
      expect(evaluateExperimentation(scene, inicial).passed).toBe(false)
    })
})
