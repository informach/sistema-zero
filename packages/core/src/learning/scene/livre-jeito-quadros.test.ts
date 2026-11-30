import { describe, expect, test } from 'bun:test'
import {
  CAMINHOS_LIVRES_JEITO,
  fps4,
  fps8,
  fps16,
  mudarANaveInteira,
  mudarSoOFogo,
  pararPrevia,
  quadrosIguais,
  tocarPrevia,
} from '../../../tests/fixtures/caminhos-livres/jeito'
import { scenePaths } from '../../../tests/fixtures/exploration-paths'
import { isSceneAction, type SceneAction } from './actions'
import { openScene, stepScene } from './engine'
import {
  discoveryGuidance,
  discoverySpeechSteps,
  type ExperimentationActivity,
  isSceneSetup,
  sceneStart,
  sceneTargets,
} from './index'
import { JEITO_QUADROS_FPS, jeitoQuadrosDuracao, jeitoQuadrosMexe } from './jeito'
import { SCENE_QUESTIONS } from './questions'
import { sceneReadout, sceneSituation } from './readout'
import { initialExperiment, packExperiment, readExperimentSession, stepExperiment } from './session'
import { cloneScene, isSceneState, type SceneState } from './state'
import { falasDaCena, VOZ_LIMITS } from './voz'

/**
 * Os quadros da animação (`jeito-quadros`, Aula 3 de O Jogo do Meu Jeito reescrito, 29/11/2026): os
 * dois quadros iguais, só o fogo mudando, a nave inteira mudando de lugar e a velocidade da Prévia.
 * Só a ideia, em exploração livre com o Zappy.
 */
export const BLOCO_DOS_QUADROS: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-quadros',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['same-frames-still', 'small-change-pulses', 'body-moved-shakes', 'fps-speed'],
  },
}
const start = sceneStart(BLOCO_DOS_QUADROS)
const jogar = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const fala = (actions: SceneAction[]) => discoveryGuidance(BLOCO_DOS_QUADROS, jogar(actions)).id
const metas = (s: SceneState) => s.evidence.discoveries

const falas = new Map(
  discoverySpeechSteps('jeito-quadros').map(({ id, text }) => [id, text] as const),
)

describe('os quadros da animação: o motor', () => {
  test('abre com os quadros iguais, a Prévia parada e 8 quadros por segundo', () => {
    expect(openScene(start).jeitoQuadros).toEqual({
      quadro2: 'igual',
      tocando: false,
      fps: 8,
      ritmosVistos: [],
      last: null,
    })
    expect(JEITO_QUADROS_FPS).toEqual([4, 8, 16])
    expect(jeitoQuadrosDuracao(8)).toBe(125)
    expect(jeitoQuadrosDuracao(16)).toBe(62.5)
    expect(jeitoQuadrosMexe(jogar([tocarPrevia]).jeitoQuadros)).toBe(false)
    expect(jeitoQuadrosMexe(jogar([mudarSoOFogo, tocarPrevia]).jeitoQuadros)).toBe(true)
  })

  test('o mesmo gesto duas vezes não muda nada', () => {
    for (const gesto of [mudarSoOFogo, mudarANaveInteira, tocarPrevia, fps16]) {
      const uma = jogar([gesto])
      expect(stepScene(start, uma, gesto)).toBe(uma)
    }
    const aberta = openScene(start)
    for (const gesto of [quadrosIguais, pararPrevia, fps8])
      expect(stepScene(start, aberta, gesto)).toBe(aberta)
  })

  test('⚠️ a meta só cai quando a criança VIU', () => {
    // A cena abre com os quadros iguais e a Prévia parada: abrir não é ver.
    expect(metas(openScene(start))).toEqual([])
    expect(metas(jogar([tocarPrevia]))).toEqual(['same-frames-still'])
    // Trocar o quadro 2 com a Prévia parada não mostra nada.
    expect(metas(jogar([mudarSoOFogo]))).toEqual([])
    expect(metas(jogar([mudarANaveInteira]))).toEqual([])
    expect(metas(jogar([mudarSoOFogo, tocarPrevia]))).toEqual(['small-change-pulses'])
    expect(metas(jogar([mudarANaveInteira, tocarPrevia]))).toEqual(['body-moved-shakes'])
    // Trocar o quadro 2 com a Prévia tocando também mostra.
    expect(metas(jogar([tocarPrevia, mudarSoOFogo]))).toEqual([
      'same-frames-still',
      'small-change-pulses',
    ])
    expect(metas(jogar([mudarSoOFogo, tocarPrevia, quadrosIguais]))).toEqual([
      'small-change-pulses',
      'same-frames-still',
    ])
    // A velocidade: trocar parada, ou com os quadros iguais, não é ver a velocidade.
    expect(metas(jogar([fps16]))).toEqual([])
    expect(metas(jogar([fps16, mudarSoOFogo]))).toEqual([])
    expect(metas(jogar([tocarPrevia, fps16]))).toEqual(['same-frames-still'])
    expect(metas(jogar([mudarSoOFogo, fps16, tocarPrevia]))).toEqual(['small-change-pulses'])
    // Uma velocidade parada e outra tocando: só uma foi vista mexendo.
    expect(metas(jogar([mudarSoOFogo, tocarPrevia, pararPrevia, fps16]))).toEqual([
      'small-change-pulses',
    ])
    expect(metas(jogar([mudarSoOFogo, tocarPrevia, fps16]))).toEqual([
      'small-change-pulses',
      'fps-speed',
    ])
    // Duas velocidades vistas em momentos diferentes também comparam.
    expect(metas(jogar([mudarSoOFogo, tocarPrevia, pararPrevia, fps4, tocarPrevia]))).toEqual([
      'small-change-pulses',
      'fps-speed',
    ])
    expect(metas(jogar([mudarANaveInteira, tocarPrevia, fps16]))).toContain('fps-speed')
    // C18: a comparação só vale com o MESMO quadro 2 (o fogo em 8 contra a nave inteira em 16 não
    // compara velocidade nenhuma).
    expect(metas(jogar([mudarSoOFogo, tocarPrevia, fps16, mudarANaveInteira]))).toContain(
      'fps-speed',
    )
    expect(
      metas(jogar([mudarSoOFogo, tocarPrevia, pararPrevia, fps16, mudarANaveInteira, tocarPrevia])),
    ).not.toContain('fps-speed')
    expect(jogar([mudarSoOFogo, tocarPrevia, mudarANaveInteira]).jeitoQuadros.ritmosVistos).toEqual(
      [8],
    )
  })

  test('a legenda conta o gesto, não o que a Prévia mostra', () => {
    expect(jogar([tocarPrevia]).caption).toContain('8 quadros por segundo')
    expect(jogar([mudarANaveInteira]).caption).toContain('2 quadradinhos')
    expect(jogar([mudarSoOFogo, tocarPrevia, fps16]).caption).toContain('16 quadros por segundo')
    for (const s of [jogar([tocarPrevia]), jogar([mudarSoOFogo, tocarPrevia])])
      expect(s.caption).not.toMatch(/parad|puls|trem/)
  })

  test('as ações valem só nesta cena, e o caso não aceita nenhuma', () => {
    for (const a of [quadrosIguais, mudarSoOFogo, mudarANaveInteira, tocarPrevia, fps4]) {
      expect(isSceneAction(a, 'jeito-quadros')).toBe(true)
      expect(isSceneAction(a, 'jeito-folha-quadros')).toBe(false)
      expect(isSceneSetup({ ...BLOCO_DOS_QUADROS.setup, actions: [a] }, 'jeito-quadros')).toBe(
        false,
      )
    }
    expect(isSceneAction({ type: 'jeito-folha-animar', on: true }, 'jeito-quadros')).toBe(false)
    expect(isSceneAction({ type: 'jeito-quadros-fps', fps: 12 }, 'jeito-quadros')).toBe(false)
    expect(isSceneAction({ type: 'jeito-quadros-quadro2', quadro2: 'meio' }, 'jeito-quadros')).toBe(
      false,
    )
    expect(isSceneAction({ type: 'jeito-quadros-tocar', on: 1 }, 'jeito-quadros')).toBe(false)
    expect(isSceneAction({ type: 'reset' }, 'jeito-quadros')).toBe(true)
    expect(isSceneSetup(BLOCO_DOS_QUADROS.setup, 'jeito-quadros')).toBe(true)
  })

  test('o retrato guardado volta igual, e o incoerente é recusado', () => {
    let sessao = initialExperiment(start)
    for (const a of [tocarPrevia, mudarANaveInteira, mudarSoOFogo, fps16])
      sessao = stepExperiment(start, sessao, a).session
    const lido = readExperimentSession('jeito-quadros', packExperiment('jeito-quadros', sessao))
    expect(lido?.state.jeitoQuadros).toEqual(sessao.state.jeitoQuadros)
    const s = sessao.state
    expect(s.jeitoQuadros.ritmosVistos).toEqual([8, 16])
    expect(isSceneState(JSON.parse(JSON.stringify(s)))).toBe(true)
    const com = (e: SceneState, q: Partial<SceneState['jeitoQuadros']>) =>
      isSceneState({ ...e, jeitoQuadros: { ...e.jeitoQuadros, ...q } })
    expect(com(s, { fps: 12 as never })).toBe(false)
    expect(com(s, { quadro2: 'meio' as never })).toBe(false)
    expect(com(s, { ritmosVistos: [8, 8] })).toBe(false)
    // A Prévia mexendo sem a velocidade de agora na memória é um retrato que nenhum gesto faz.
    expect(com(s, { ritmosVistos: [8] })).toBe(false)
    expect(com(s, { last: 'parar' })).toBe(false)
    expect(com(openScene(start), { tocando: true })).toBe(false)
    // A cópia não compartilha a memória das velocidades.
    const copia = cloneScene(s)
    copia.jeitoQuadros.ritmosVistos.push(4)
    expect(s.jeitoQuadros.ritmosVistos).toEqual([8, 16])
  })

  test('a faixa e a frase dizem as escolhas e os números, nunca a regra', () => {
    expect(sceneReadout('jeito-quadros', openScene(start)).map((r) => r.value)).toEqual([
      'igual ao 1',
      'parada',
      '8 quadros por segundo',
    ])
    expect(
      sceneReadout('jeito-quadros', jogar([mudarSoOFogo, tocarPrevia, fps16])).map(
        (r) => `${r.label} ${r.value}`,
      ),
    ).toEqual(['quadro 2 só o fogo muda', 'Prévia tocando', 'velocidade 16 quadros por segundo'])
    expect(sceneSituation('jeito-quadros', openScene(start))).toBe(
      'Os dois quadros estão iguais. A Prévia está parada, com a velocidade em 8 quadros por segundo.',
    )
    for (const s of [jogar([tocarPrevia]), jogar(scenePaths['jeito-quadros'])]) {
      const dito = [
        sceneSituation('jeito-quadros', { ...s, caption: '' }),
        ...sceneReadout('jeito-quadros', s).map((r) => r.value),
      ].join(' ')
      expect(dito).not.toMatch(/puls|trem|nada se mexe|mais rápid/)
    }
  })
})

describe('os quadros da animação: o Zappy fala só da ideia', () => {
  test('as falas têm o prefixo da cena e cabem na voz do bloco', () => {
    for (const id of falas.keys()) expect(id.startsWith('jeito-quadros-')).toBe(true)
    expect(falas.size).toBe(18)
    const slots = falasDaCena({
      instructions: 'Teste os quadros.',
      activity: BLOCO_DOS_QUADROS,
      prediction: {
        context: SCENE_QUESTIONS['jeito-quadros'].prediction.context,
        prompt: SCENE_QUESTIONS['jeito-quadros'].prediction.prompt,
        choices: SCENE_QUESTIONS['jeito-quadros'].prediction.choices,
      },
      checkpoint: SCENE_QUESTIONS['jeito-quadros'].explain,
    })
    expect(slots.length).toBeLessThanOrEqual(VOZ_LIMITS.entradas)
  })
  test.each([
    ...falas.keys(),
  ])('%s não fala de bloco, Se, então, senão, variável nem código', (id) => {
    expect(falas.get(id)).not.toMatch(
      /\bbloco|\bregra|\bentão\b|\bsenão\b|\bSe\b|variável|constante|código|\baperte\b|\bele\b|\bela\b|\beles\b|\bdele\b|\bnele\b|sprite|frame|hitbox/,
    )
  })
  test('os botões citados são os da tela', () => {
    const botoes = ['Quadros iguais', 'Mudar só o fogo', 'Mudar a nave inteira', 'Tocar a Prévia']
    let citados = 0
    for (const [id, texto] of falas)
      for (const citado of texto.matchAll(/(?:[Cc]lique em| e em) ([^.?,:]+?)(?: e |[.?,:])/g)) {
        citados++
        expect(
          botoes.some((b) => citado[1]?.startsWith(b)),
          `${id}: "${citado[1]}"`,
        ).toBe(true)
      }
    expect(citados).toBeGreaterThan(10)
  })
  // Antes de um teste, a fala não conta o que ele mostra.
  const ANTES: [string, RegExp][] = [
    ['jeito-quadros-start', /parad|nada se mex/i],
    ['jeito-quadros-ask-iguais', /parad|nada se mex/i],
    ['jeito-quadros-ask-fogo', /pulsou|no lugar/i],
    ['jeito-quadros-ask-corpo', /trem|pulou/i],
    ['jeito-quadros-ask-ritmo', /mais rápido|devagar/i],
  ]
  test.each(ANTES)('%s não conta o resultado do próximo teste', (id, resultado) => {
    expect(falas.get(id)).toBeString()
    expect(falas.get(id)).not.toMatch(resultado)
  })
})

describe('os quadros da animação: a fala acompanha a ordem escolhida', () => {
  test('na ordem da aula', () => {
    expect(fala([])).toBe('jeito-quadros-start')
    expect(fala([tocarPrevia])).toBe('jeito-quadros-iguais-then-fogo')
    expect(fala([tocarPrevia, mudarSoOFogo])).toBe('jeito-quadros-fogo-then-corpo')
    expect(fala([tocarPrevia, mudarSoOFogo, mudarANaveInteira])).toBe(
      'jeito-quadros-corpo-then-ritmo',
    )
    // Parar a Prévia não é teste: a fala pede o que falta.
    expect(fala([tocarPrevia, mudarSoOFogo, mudarANaveInteira, pararPrevia])).toBe(
      'jeito-quadros-ask-ritmo',
    )
    expect(fala(scenePaths['jeito-quadros'])).toBe('jeito-quadros-complete')
  })
  test('começando por outro botão, a fala explica e volta ao primeiro que falta', () => {
    expect(fala([mudarANaveInteira, tocarPrevia])).toBe('jeito-quadros-corpo-then-iguais')
    expect(fala([mudarSoOFogo])).toBe('jeito-quadros-ask-iguais')
    // Tocar com a segunda velocidade já escolhida mostra o pulsar e a velocidade: vale a última.
    expect(fala([mudarSoOFogo, tocarPrevia, pararPrevia, fps16, tocarPrevia])).toBe(
      'jeito-quadros-ritmo-then-iguais',
    )
  })
})

describe('os quadros da animação: o caminho livre', () => {
  test.each([
    ['o caminho de fábrica', scenePaths['jeito-quadros']],
    ['o caminho livre', CAMINHOS_LIVRES_JEITO['jeito-quadros'] ?? []],
  ])('%s completa as quatro metas e fecha com jeito-quadros-complete', (_nome, caminho) => {
    let sessao = initialExperiment(start)
    for (const a of caminho) sessao = stepExperiment(start, sessao, a).session
    for (const meta of sceneTargets(BLOCO_DOS_QUADROS))
      expect(sessao.state.evidence.discoveries).toContain(meta)
    expect(discoveryGuidance(BLOCO_DOS_QUADROS, sessao.state).id).toBe('jeito-quadros-complete')
  })
})
