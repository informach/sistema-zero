import { describe, expect, test } from 'bun:test'
import type { SceneAction, SceneId } from './actions'
import { isSceneAction } from './actions'
import { stepScene } from './engine'
import { evaluateExperimentation, sceneGoals } from './evaluate'

import { initialScene, type SceneState } from './state'

/**
 * As seis cenas do lote 4 da proposta (14/09/2026): as cinco de DESENHO, que O Jogo do Meu
 * Jeito pedia e não tinha (o curso inteiro não usava uma única cena nativa), e a das vidas,
 * do dia 4 do Desafio.
 *
 * O que a varredura de `scene.test.ts` já garante para todas as cenas — que o caminho de
 * sucesso fecha as metas, que o texto veste o elenco, que a faixa cabe em três leituras — não
 * se repete aqui. Este arquivo cobre o que é PRÓPRIO de cada uma: as regras que fazem a
 * descoberta valer alguma coisa, e que um refactor do motor quebraria em silêncio.
 */

function rodar(scene: SceneId, acoes: SceneAction[]): SceneState {
  return acoes.reduce((estado, acao) => stepScene({ scene }, estado, acao), initialScene({ scene }))
}
const descobertas = (state: SceneState) => state.evidence.discoveries

/*
 * ⚠️⚠️ `symmetry`, `pixel-vector` e `sheet-vs-sprite` foram REDESENHADAS no lote 5 do Raio-X
 * (16/09/2026): o espelho do Pinta no meio da grade, uma lupa para as duas pedras e a largura do
 * recorte na folha da nave. As regras novas estão em `atelie-lote5.test.ts`; aqui ficou o que
 * continua valendo delas.
 */

describe('lives: ponto e vida mudam por motivos diferentes', () => {
  test('sem o fio da vida, bater não custa nada', () => {
    const semFio = rodar('lives', [{ type: 'collide' }])
    expect(semFio.lifeline.lives).toBe(3)
    expect(semFio.lifeline.hits).toBe(1)
    expect(descobertas(semFio)).toEqual([])
  })

  test('⚠️ "os pontos ficaram" exige ponto para perder', () => {
    // Bater com o placar zerado não mostra independência nenhuma: zero continua zero.
    const semPlacar = rodar('lives', [
      { type: 'connect', port: 'life', enabled: true },
      { type: 'collide' },
    ])
    expect(descobertas(semPlacar)).toContain('life-lost')
    expect(descobertas(semPlacar)).not.toContain('points-stay')
    const comPlacar = rodar('lives', [
      { type: 'connect', port: 'condition', enabled: true },
      { type: 'advance', seconds: 2 },
      { type: 'connect', port: 'life', enabled: true },
      { type: 'collide' },
    ])
    expect(comPlacar.lifeline.points).toBe(2)
    expect(comPlacar.lifeline.lives).toBe(2)
    expect(descobertas(comPlacar)).toContain('points-stay')
  })

  test('sem vidas a partida acaba, e o placar para de subir', () => {
    const fim = rodar('lives', [
      { type: 'connect', port: 'condition', enabled: true },
      { type: 'connect', port: 'life', enabled: true },
      { type: 'advance', seconds: 3 },
      { type: 'collide' },
      { type: 'collide' },
      { type: 'collide' },
      { type: 'advance', seconds: 5 },
    ])
    expect(fim.lifeline.lives).toBe(0)
    // O placar guardou o que foi feito antes do fim, e não subiu depois dele.
    expect(fim.lifeline.points).toBe(3)
    expect(descobertas(fim)).toContain('over')
    expect(evaluateExperimentation('lives', fim).passed).toBe(true)
    expect(sceneGoals('lives', fim).every((g) => g.complete)).toBe(true)
  })

  test('⚠️ a porta `condition` significa outra coisa aqui, e não vaza para as outras cenas', () => {
    // Ela é o "só enquanto estiver jogando" em `score` e `game-state`, e o fio do ponto em
    // `lives`. Um `if` esquecido faria a cena das vidas mexer no relógio da partida.
    const vidas = rodar('lives', [{ type: 'connect', port: 'condition', enabled: true }])
    expect(vidas.lifeline.scoring).toBe(true)
    expect(vidas.match.guarded).toBe(false)
    const placar = rodar('score', [{ type: 'connect', port: 'condition', enabled: true }])
    expect(placar.match.guarded).toBe(true)
    expect(placar.lifeline.scoring).toBe(false)
  })
})

describe('a legalidade das ações novas é por CENA', () => {
  test('⚠️ o gesto de uma cena é no-op na outra, e o estado não se mexe', () => {
    // `isSceneAction` é a única fonte de legalidade, e o motor trata ilegal como no-op para
    // que um roteiro escrito para outra cena, ou um pacote adulterado, não derrube a aula no meio.
    const pares: [SceneId, SceneAction][] = [
      ['lives', { type: 'store', value: 20 }],
      ['world', { type: 'collide' }],
    ]
    for (const [scene, acao] of pares) {
      expect(isSceneAction(acao, scene)).toBe(false)
      const inicial = initialScene({ scene })
      expect(stepScene({ scene }, inicial, acao)).toEqual(inicial)
    }
  })
})
