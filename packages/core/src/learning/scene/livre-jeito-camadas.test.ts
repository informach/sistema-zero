import { describe, expect, test } from 'bun:test'
import {
  CAMINHOS_LIVRES_JEITO,
  escolherChama,
  escolherCrateras,
  escolherPedra,
  paraAFrente,
  paraOFundo,
  pararPreviaDaPedra,
  quadro2Detalhes,
  quadro2Inteira,
  quadro2Nada,
  reproduzir,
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
import { jeitoCamadasMexe } from './jeito'
import { SCENE_QUESTIONS } from './questions'
import { sceneReadout, sceneSituation } from './readout'
import { initialExperiment, packExperiment, readExperimentSession, stepExperiment } from './session'
import { cloneScene, isSceneState, type SceneState } from './state'
import { falasDaCena, VOZ_LIMITS } from './voz'

/**
 * As camadas e o quadro 2 da pedra (`jeito-camadas`, Aula 5 de O Jogo do Meu Jeito reescrito,
 * 29/11/2026): o alto da lista Camadas aparece na frente, a chama no fundo fica atrás da pedra, o
 * quadro 2 com só os detalhes dá vida e com a pedra inteira faz pular. Só a ideia, em exploração
 * livre com o Zappy. (O registro `jeito/` inteiro é conferido em `livre-jeito-folha-quadros.test.ts`.)
 */
export const BLOCO_DAS_CAMADAS: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-camadas',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['top-in-front', 'flame-behind', 'details-flicker', 'whole-jumps'],
  },
}
const start = sceneStart(BLOCO_DAS_CAMADAS)
const jogar = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const fala = (actions: SceneAction[]) => discoveryGuidance(BLOCO_DAS_CAMADAS, jogar(actions)).id
const metas = (s: SceneState) => s.evidence.discoveries

const falas = new Map(
  discoverySpeechSteps('jeito-camadas').map(({ id, text }) => [id, text] as const),
)

describe('as camadas: o motor', () => {
  test('abre com a chama no alto da lista, escolhida, o quadro 2 igual e a Prévia parada', () => {
    expect(openScene(start).jeitoCamadas).toEqual({
      ordem: ['chama', 'crateras', 'pedra'],
      escolhida: 'chama',
      quadro2: 'nada',
      previa: false,
      last: null,
    })
  })

  test('trazer para a frente e levar para o fundo mexem só na forma escolhida', () => {
    expect(jogar([escolherPedra, paraAFrente]).jeitoCamadas.ordem).toEqual([
      'pedra',
      'chama',
      'crateras',
    ])
    expect(jogar([paraOFundo]).jeitoCamadas.ordem).toEqual(['crateras', 'pedra', 'chama'])
    expect(jogar([escolherCrateras, paraOFundo]).jeitoCamadas.ordem).toEqual([
      'chama',
      'pedra',
      'crateras',
    ])
  })

  test('o mesmo gesto duas vezes não muda nada', () => {
    const aberta = openScene(start)
    // A chama já está no alto e já está escolhida; a Prévia já está parada; o quadro 2 já é igual.
    for (const gesto of [paraAFrente, escolherChama, pararPreviaDaPedra, quadro2Nada])
      expect(stepScene(start, aberta, gesto)).toBe(aberta)
    for (const gesto of [paraOFundo, reproduzir, quadro2Detalhes]) {
      const uma = jogar([gesto])
      expect(stepScene(start, uma, gesto)).toBe(uma)
    }
  })

  test('⚠️ a meta só cai quando a criança VIU', () => {
    expect(metas(openScene(start))).toEqual([])
    // Escolher não é mudar a ordem.
    expect(metas(jogar([escolherPedra]))).toEqual([])
    expect(metas(jogar([escolherPedra, paraAFrente]))).toEqual(['top-in-front'])
    expect(metas(jogar([escolherCrateras, paraAFrente]))).toEqual(['top-in-front'])
    // A chama no fundo, pelo botão do fundo ou trazendo as outras duas para a frente.
    expect(metas(jogar([paraOFundo]))).toEqual(['flame-behind'])
    expect(metas(jogar([escolherCrateras, paraAFrente, escolherPedra, paraAFrente]))).toEqual([
      'top-in-front',
      'flame-behind',
    ])
    // Levar outra forma para o fundo não é levar a chama.
    expect(metas(jogar([escolherPedra, paraOFundo]))).toEqual([])
    // A chama que já estava no fundo não cai de novo por outra troca.
    const noFundo = jogar([paraOFundo, escolherCrateras, paraAFrente])
    expect(noFundo.jeitoCamadas.ordem.at(-1)).toBe('chama')
    // A Prévia com os quadros iguais não mostra nada; mudar o quadro 2 parada também não.
    expect(metas(jogar([reproduzir]))).toEqual([])
    expect(metas(jogar([quadro2Detalhes]))).toEqual([])
    expect(metas(jogar([quadro2Inteira]))).toEqual([])
    // Ligando a Prévia com o quadro 2 mudado, ou mudando o quadro 2 com ela tocando.
    expect(metas(jogar([quadro2Detalhes, reproduzir]))).toEqual(['details-flicker'])
    expect(metas(jogar([reproduzir, quadro2Inteira]))).toEqual(['whole-jumps'])
    expect(metas(jogar([quadro2Inteira, reproduzir, pararPreviaDaPedra, quadro2Detalhes]))).toEqual(
      ['whole-jumps'],
    )
  })

  test('a legenda conta o gesto, sem a regra', () => {
    expect(jogar([escolherCrateras]).caption).toBe(
      'As crateras estão escolhidas no painel Camadas.',
    )
    expect(jogar([paraOFundo]).caption).toBe('A chama foi para o fim da lista Camadas.')
    expect(jogar([escolherCrateras, paraAFrente]).caption).toBe(
      'As crateras foram para o alto da lista Camadas.',
    )
    expect(jogar([reproduzir]).caption).toContain('nada troca')
    expect(jogar([quadro2Inteira, reproduzir]).caption).toContain('se revezam')
  })

  test('as ações valem só nesta cena, e o caso não aceita nenhuma', () => {
    for (const a of [escolherPedra, paraAFrente, paraOFundo, quadro2Inteira, reproduzir]) {
      expect(isSceneAction(a, 'jeito-camadas')).toBe(true)
      expect(isSceneAction(a, 'jeito-vetor-formas')).toBe(false)
      expect(isSceneSetup({ ...BLOCO_DAS_CAMADAS.setup, actions: [a] }, 'jeito-camadas')).toBe(
        false,
      )
    }
    for (const errada of [
      { type: 'jeito-camadas-escolher', forma: 'nave' },
      { type: 'jeito-camadas-quadro2', mudanca: 'tudo' },
      { type: 'jeito-camadas-previa', on: 1 },
      { type: 'jeito-camadas-inventada' },
    ])
      expect(isSceneAction(errada, 'jeito-camadas')).toBe(false)
    expect(isSceneSetup(BLOCO_DAS_CAMADAS.setup, 'jeito-camadas')).toBe(true)
  })

  test('o retrato guardado volta igual, e o incoerente é recusado', () => {
    let sessao = initialExperiment(start)
    for (const a of [escolherPedra, paraAFrente, quadro2Detalhes, reproduzir])
      sessao = stepExperiment(start, sessao, a).session
    const lido = readExperimentSession('jeito-camadas', packExperiment('jeito-camadas', sessao))
    expect(lido?.state.jeitoCamadas).toEqual(sessao.state.jeitoCamadas)
    const s = sessao.state
    expect(isSceneState(JSON.parse(JSON.stringify(s)))).toBe(true)
    const com = (e: SceneState, f: Partial<SceneState['jeitoCamadas']>) =>
      isSceneState({ ...e, jeitoCamadas: { ...e.jeitoCamadas, ...f } })
    expect(com(s, { ordem: ['pedra', 'pedra', 'chama'] })).toBe(false)
    expect(com(s, { ordem: ['pedra', 'chama'] })).toBe(false)
    expect(com(s, { quadro2: 'tudo' as never })).toBe(false)
    expect(com(s, { last: 'reproduzir', previa: false })).toBe(false)
    expect(com(s, { last: 'frente', escolhida: 'crateras' })).toBe(false)
    expect(com(openScene(start), { previa: true })).toBe(false)
    const copia = cloneScene(s)
    copia.jeitoCamadas.ordem.reverse()
    expect(s.jeitoCamadas.ordem).toEqual(['pedra', 'chama', 'crateras'])
  })

  test('a faixa e a frase dizem as escolhas, nunca a regra', () => {
    expect(
      sceneReadout('jeito-camadas', openScene(start)).map((r) => `${r.label} ${r.value}`),
    ).toEqual(['lista Camadas Chama, Crateras, Pedra', 'quadro 2 Nada', 'Prévia parada'])
    expect(sceneSituation('jeito-camadas', openScene(start))).toBe(
      'No alto da lista Camadas está a chama; no fim, a pedra. O quadro 2 é igual ao quadro 1. A Prévia está parada.',
    )
    expect(jeitoCamadasMexe(jogar([reproduzir]).jeitoCamadas)).toBe(false)
    expect(jeitoCamadasMexe(jogar([quadro2Detalhes, reproduzir]).jeitoCamadas)).toBe(true)
  })
})

describe('as camadas: o Zappy fala só da ideia', () => {
  test('as falas têm o prefixo da cena e cabem na voz do bloco', () => {
    for (const id of falas.keys()) expect(id.startsWith('jeito-camadas-')).toBe(true)
    expect(falas.size).toBe(18)
    const slots = falasDaCena({
      instructions: 'Teste as camadas.',
      activity: BLOCO_DAS_CAMADAS,
      prediction: {
        context: SCENE_QUESTIONS['jeito-camadas'].prediction.context,
        prompt: SCENE_QUESTIONS['jeito-camadas'].prediction.prompt,
        choices: SCENE_QUESTIONS['jeito-camadas'].prediction.choices,
      },
      checkpoint: SCENE_QUESTIONS['jeito-camadas'].explain,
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
    const botoes = ['Trazer bem para a frente', 'Levar bem para o fundo', 'Reproduzir']
    let citados = 0
    for (const [id, texto] of falas)
      for (const citado of texto.matchAll(
        /(?:[Cc]lique em|depois em|ou em| e em) ([^.?,:]+?)(?: e |[.?,:]| ou )/g,
      )) {
        citados++
        expect(
          botoes.some((b) => citado[1]?.startsWith(b)),
          `${id}: "${citado[1]}"`,
        ).toBe(true)
      }
    expect(citados).toBeGreaterThan(10)
  })
  const ANTES: [string, RegExp][] = [
    ['jeito-camadas-start', /cobrin|na frente,/i],
    ['jeito-camadas-ask-frente', /cobrin/i],
    ['jeito-camadas-ask-fundo', /atrás|cobr/i],
    ['jeito-camadas-ask-detalhes', /viva|no lugar/i],
    ['jeito-camadas-ask-inteira', /pul/i],
  ]
  test.each(ANTES)('%s não conta o resultado do próximo teste', (id, resultado) => {
    expect(falas.get(id)).toBeString()
    expect(falas.get(id)).not.toMatch(resultado)
  })
})

describe('as camadas: a fala acompanha a ordem escolhida', () => {
  test('na ordem da aula', () => {
    expect(fala([])).toBe('jeito-camadas-start')
    expect(fala([escolherPedra])).toBe('jeito-camadas-ask-frente')
    expect(fala([escolherPedra, paraAFrente])).toBe('jeito-camadas-frente-then-fundo')
    expect(fala([escolherPedra, paraAFrente, escolherChama, paraOFundo])).toBe(
      'jeito-camadas-fundo-then-detalhes',
    )
    expect(
      fala([escolherPedra, paraAFrente, escolherChama, paraOFundo, quadro2Detalhes, reproduzir]),
    ).toBe('jeito-camadas-detalhes-then-inteira')
    expect(fala(CAMINHOS_LIVRES_JEITO['jeito-camadas'] ?? [])).toBe('jeito-camadas-complete')
  })
  test('começando por outro controle, a fala explica e volta ao primeiro que falta', () => {
    expect(fala([paraOFundo])).toBe('jeito-camadas-fundo-then-frente')
    expect(fala([quadro2Inteira, reproduzir])).toBe('jeito-camadas-inteira-then-frente')
    // Trazer as outras duas para a frente mostra as duas coisas: vale a que caiu por último.
    expect(fala([escolherCrateras, paraAFrente, escolherPedra, paraAFrente])).toBe(
      'jeito-camadas-fundo-then-detalhes',
    )
  })
})

describe('as camadas: o caminho livre', () => {
  test.each([
    ['o caminho de fábrica', scenePaths['jeito-camadas']],
    ['o caminho livre', CAMINHOS_LIVRES_JEITO['jeito-camadas'] ?? []],
  ])('%s completa as quatro metas e fecha com jeito-camadas-complete', (_nome, caminho) => {
    let sessao = initialExperiment(start)
    for (const a of caminho) sessao = stepExperiment(start, sessao, a).session
    for (const meta of sceneTargets(BLOCO_DAS_CAMADAS))
      expect(sessao.state.evidence.discoveries).toContain(meta)
    expect(discoveryGuidance(BLOCO_DAS_CAMADAS, sessao.state).id).toBe('jeito-camadas-complete')
  })
})
