import { describe, expect, test } from 'bun:test'
import {
  animar,
  CAMINHOS_LIVRES_JEITO,
  esconderCaixa,
  imagemSimples,
  mostrarCaixa,
  pararAnimacao,
  quadro16,
  quadro32,
  quadro64,
} from '../../../tests/fixtures/caminhos-livres/jeito'
import { scenePaths } from '../../../tests/fixtures/exploration-paths'
import { isSceneAction, SCENE_IDS, type SceneAction } from './actions'
import { actorFigure, SCENE_FIXED_CENARIOS, SCENE_ROLES, sceneNativeCast } from './cast'
import { sceneModel } from './catalog'
import { openScene, stepScene } from './engine'
import { GUIAS_LIVRES } from './guia-livre'
import {
  discoveryGuidance,
  discoverySpeechSteps,
  type ExperimentationActivity,
  isSceneSetup,
  sceneStart,
  sceneTargets,
} from './index'
import {
  isJeitoSceneId,
  JEITO_CENAS,
  JEITO_FOLHA_QUADROS,
  JEITO_SCENE_IDS,
  jeitoFolhaCaixa,
  jeitoFolhaRecortes,
} from './jeito'
import { PISTA_DA_META } from './pistas'
import { SCENE_QUESTIONS } from './questions'
import { sceneReadout, sceneSituation } from './readout'
import { initialExperiment, packExperiment, readExperimentSession, stepExperiment } from './session'
import { cloneScene, isSceneState, type SceneState } from './state'
import { falasDaCena, VOZ_LIMITS } from './voz'

/**
 * A folha de quadros da nave (`jeito-folha-quadros`, Aula 6 de O Jogo do Meu Jeito reescrito,
 * 29/11/2026): imagem simples ou folha de quadros, o tamanho do quadro, a animação e a caixa de
 * colisão que fica em 75%. Só a ideia, em exploração livre com o Zappy. É também a primeira cena do
 * registro `jeito/`: o último `describe` confere que os registros antigos do core leem dele.
 */
export const BLOCO_DA_FOLHA: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-folha-quadros',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['squashed-sheet', 'right-frame-size', 'wrong-size-cuts', 'animate-plays', 'box-stays'],
  },
}
const start = sceneStart(BLOCO_DA_FOLHA)
const jogar = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const fala = (actions: SceneAction[]) => discoveryGuidance(BLOCO_DA_FOLHA, jogar(actions)).id
const metas = (s: SceneState) => s.evidence.discoveries

const falas = new Map(
  discoverySpeechSteps('jeito-folha-quadros').map(({ id, text }) => [id, text] as const),
)

describe('a folha de quadros: o motor', () => {
  test('abre com a imagem de antes, o quadro de 32 guardado, parada e sem caixa', () => {
    expect(openScene(start).jeitoFolhaQuadros).toEqual({
      imagem: 'antiga',
      quadro: 32,
      animando: false,
      qps: 8,
      caixa: false,
      caixaVista: [],
      last: null,
    })
  })

  test('o corte segue a régua do Estúdio: 16 dá 8 quadros, 32 dá 2 e 64 dá 1', () => {
    expect(jeitoFolhaRecortes(16)).toHaveLength(8)
    expect(jeitoFolhaRecortes(16)[4]).toEqual({ x: 0, y: 16, lado: 16 })
    expect(jeitoFolhaRecortes(32)).toEqual([
      { x: 0, y: 0, lado: 32 },
      { x: 32, y: 0, lado: 32 },
    ])
    expect(jeitoFolhaRecortes(64)).toEqual([{ x: 0, y: 0, lado: 64 }])
    expect(jeitoFolhaCaixa()).toEqual({ largura: 42, altura: 48 })
  })

  test('o mesmo gesto duas vezes não muda nada', () => {
    for (const gesto of [imagemSimples, quadro32, animar, mostrarCaixa]) {
      const uma = jogar([gesto])
      expect(stepScene(start, uma, gesto)).toBe(uma)
    }
    const aberta = openScene(start)
    for (const gesto of [
      pararAnimacao,
      esconderCaixa,
      { type: 'jeito-folha-qps', qps: 8 } as const,
    ])
      expect(stepScene(start, aberta, gesto)).toBe(aberta)
  })

  test('⚠️ a meta só cai quando a criança VIU', () => {
    expect(metas(openScene(start))).toEqual([])
    expect(metas(jogar([imagemSimples]))).toEqual(['squashed-sheet'])
    expect(metas(jogar([quadro32]))).toEqual(['right-frame-size'])
    expect(metas(jogar([quadro16]))).toEqual(['wrong-size-cuts'])
    expect(metas(jogar([quadro64]))).toEqual(['wrong-size-cuts'])
    // Animar a imagem simples, a de antes ou o corte errado não mostra o fogo pulsando.
    expect(metas(jogar([animar]))).toEqual([])
    expect(metas(jogar([imagemSimples, animar]))).toEqual(['squashed-sheet'])
    expect(metas(jogar([quadro16, animar]))).toEqual(['wrong-size-cuts'])
    // Animar o 32, ou carregar o 32 com a animação ligada.
    expect(metas(jogar([quadro32, animar]))).toContain('animate-plays')
    expect(metas(jogar([animar, quadro32]))).toContain('animate-plays')
    // Mudar a velocidade não é ver a animação.
    expect(metas(jogar([{ type: 'jeito-folha-qps', qps: 12 }]))).toEqual([])
    // A caixa num desenho só não compara nada; esconder e trocar de desenho também não.
    expect(metas(jogar([mostrarCaixa]))).toEqual([])
    expect(metas(jogar([mostrarCaixa, esconderCaixa, imagemSimples]))).toEqual(['squashed-sheet'])
    expect(metas(jogar([mostrarCaixa, imagemSimples]))).toEqual(['squashed-sheet', 'box-stays'])
    expect(metas(jogar([mostrarCaixa, esconderCaixa, quadro32, mostrarCaixa]))).toEqual([
      'right-frame-size',
      'box-stays',
    ])
  })

  test('a legenda conta o corte depois do gesto', () => {
    expect(jogar([quadro32]).caption).toContain('2 quadros, cada um com uma nave inteira')
    expect(jogar([quadro16]).caption).toContain('8 quadros, cada um com um pedaço da nave')
    expect(jogar([quadro64]).caption).toContain('1 quadro, maior que a imagem')
    expect(jogar([imagemSimples, animar]).caption).toContain('um quadro só')
    expect(jogar([mostrarCaixa]).caption).toContain('42 por 48')
  })

  test('as ações valem só nesta cena, e o caso não aceita nenhuma', () => {
    for (const a of [imagemSimples, quadro16, quadro32, quadro64, animar, mostrarCaixa]) {
      expect(isSceneAction(a, 'jeito-folha-quadros')).toBe(true)
      expect(isSceneAction(a, 'weapon-swap')).toBe(false)
      expect(isSceneSetup({ ...BLOCO_DA_FOLHA.setup, actions: [a] }, 'jeito-folha-quadros')).toBe(
        false,
      )
    }
    expect(isSceneAction({ type: 'weapon-fire' }, 'jeito-folha-quadros')).toBe(false)
    expect(isSceneAction({ type: 'jeito-folha-carregar', quadro: 48 }, 'jeito-folha-quadros')).toBe(
      false,
    )
    expect(isSceneAction({ type: 'jeito-folha-qps', qps: 30 }, 'jeito-folha-quadros')).toBe(false)
    expect(isSceneAction({ type: 'jeito-folha-animar', on: 'sim' }, 'jeito-folha-quadros')).toBe(
      false,
    )
    expect(isSceneAction({ type: 'reset' }, 'jeito-folha-quadros')).toBe(true)
    expect(isSceneSetup(BLOCO_DA_FOLHA.setup, 'jeito-folha-quadros')).toBe(true)
  })

  test('o retrato guardado volta igual, e o incoerente é recusado', () => {
    let sessao = initialExperiment(start)
    for (const a of [quadro16, animar, quadro32, mostrarCaixa, imagemSimples])
      sessao = stepExperiment(start, sessao, a).session
    const lido = readExperimentSession(
      'jeito-folha-quadros',
      packExperiment('jeito-folha-quadros', sessao),
    )
    expect(lido?.state.jeitoFolhaQuadros).toEqual(sessao.state.jeitoFolhaQuadros)
    const s = sessao.state
    expect(isSceneState(JSON.parse(JSON.stringify(s)))).toBe(true)
    const com = (e: SceneState, f: Partial<SceneState['jeitoFolhaQuadros']>) =>
      isSceneState({ ...e, jeitoFolhaQuadros: { ...e.jeitoFolhaQuadros, ...f } })
    expect(com(s, { quadro: 48 as never })).toBe(false)
    expect(com(s, { qps: 30 as never })).toBe(false)
    expect(com(s, { caixaVista: ['simples', 'simples'] })).toBe(false)
    // A caixa à vista sem o desenho de agora na memória é um retrato que nenhum gesto faz.
    expect(com(s, { caixaVista: ['folha-32'] })).toBe(false)
    expect(com(s, { last: 'folha' })).toBe(false)
    expect(com(openScene(start), { imagem: 'folha' })).toBe(false)
    // A cópia não compartilha a memória da caixa.
    const copia = cloneScene(s)
    copia.jeitoFolhaQuadros.caixaVista.push('folha-64')
    expect(s.jeitoFolhaQuadros.caixaVista).not.toContain('folha-64')
  })

  test('a faixa e a frase dizem as escolhas e os números, nunca a regra', () => {
    expect(sceneReadout('jeito-folha-quadros', openScene(start)).map((r) => r.value)).toEqual([
      'a de antes',
      '—',
      'escondida',
    ])
    expect(
      sceneReadout('jeito-folha-quadros', jogar([quadro16, mostrarCaixa])).map(
        (r) => `${r.label} ${r.value}`,
      ),
    ).toEqual([
      'imagem folha de quadros',
      'quadro 16 por 16 · 8 quadros',
      'caixa de colisão 42 por 48',
    ])
    expect(sceneSituation('jeito-folha-quadros', openScene(start))).toBe(
      'A nave usa a imagem de antes. A animação está parada.',
    )
    const animada = { ...jogar([quadro32, animar]), caption: '' }
    expect(sceneSituation('jeito-folha-quadros', animada)).toBe(
      'A folha está cortada em quadros de 32 por 32: 2 quadros. A animação está ligada, com 8 quadros por segundo.',
    )
  })
})

describe('a folha de quadros: o Zappy fala só da ideia', () => {
  test('as falas têm o prefixo da cena e cabem na voz do bloco', () => {
    for (const id of falas.keys()) expect(id.startsWith('jeito-folha-quadros-')).toBe(true)
    expect(falas.size).toBe(27)
    const slots = falasDaCena({
      instructions: 'Teste a folha.',
      activity: BLOCO_DA_FOLHA,
      prediction: {
        context: SCENE_QUESTIONS['jeito-folha-quadros'].prediction.context,
        prompt: SCENE_QUESTIONS['jeito-folha-quadros'].prediction.prompt,
        choices: SCENE_QUESTIONS['jeito-folha-quadros'].prediction.choices,
      },
      checkpoint: SCENE_QUESTIONS['jeito-folha-quadros'].explain,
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
    const botoes = [
      'Imagem simples',
      'Quadro 16',
      'Quadro 32',
      'Quadro 64',
      'Animar',
      'Mostrar caixa',
    ]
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
    expect(citados).toBeGreaterThan(20)
  })
  // Antes de um teste, a fala não conta o que ele mostra.
  const ANTES: [string, RegExp][] = [
    ['jeito-folha-quadros-start', /espremid|juntas|inteira/i],
    ['jeito-folha-quadros-ask-simples', /espremid|juntas|inteira/i],
    ['jeito-folha-quadros-ask-certo', /inteira|dois quadros/i],
    ['jeito-folha-quadros-ask-errado', /pedaço|cortes|bateram/i],
    ['jeito-folha-quadros-ask-anima', /pulsa|trocou/i],
    ['jeito-folha-quadros-ask-caixa', /mesmo tamanho|75/i],
  ]
  test.each(ANTES)('%s não conta o resultado do próximo teste', (id, resultado) => {
    expect(falas.get(id)).toBeString()
    expect(falas.get(id)).not.toMatch(resultado)
  })
})

describe('a folha de quadros: a fala acompanha a ordem escolhida', () => {
  test('na ordem da aula', () => {
    expect(fala([])).toBe('jeito-folha-quadros-start')
    expect(fala([imagemSimples])).toBe('jeito-folha-quadros-simples-then-certo')
    expect(fala([imagemSimples, quadro32])).toBe('jeito-folha-quadros-certo-then-errado')
    expect(fala([imagemSimples, quadro32, quadro16])).toBe('jeito-folha-quadros-errado-then-anima')
    // Animar o corte errado não é o teste: a fala volta a pedir o teste que falta.
    expect(fala([imagemSimples, quadro32, quadro16, animar])).toBe('jeito-folha-quadros-ask-anima')
    // O 32 com a animação ligada mostra os dois; a fala explica o que caiu agora (a animação).
    expect(fala([imagemSimples, quadro32, quadro16, animar, quadro32])).toBe(
      'jeito-folha-quadros-anima-then-caixa',
    )
    expect(fala(CAMINHOS_LIVRES_JEITO['jeito-folha-quadros'] ?? [])).toBe(
      'jeito-folha-quadros-complete',
    )
  })
  test('começando por outro botão, a fala explica e volta ao primeiro que falta', () => {
    expect(fala([quadro16])).toBe('jeito-folha-quadros-errado-then-simples')
    expect(fala([mostrarCaixa])).toBe('jeito-folha-quadros-start')
    expect(fala([mostrarCaixa, imagemSimples])).toBe('jeito-folha-quadros-caixa-then-certo')
  })
})

describe('a folha de quadros: o caminho livre', () => {
  test.each([
    ['o caminho de fábrica', scenePaths['jeito-folha-quadros']],
    ['o caminho livre', CAMINHOS_LIVRES_JEITO['jeito-folha-quadros'] ?? []],
  ])('%s completa as cinco metas e fecha com jeito-folha-quadros-complete', (_nome, caminho) => {
    let sessao = initialExperiment(start)
    for (const a of caminho) sessao = stepExperiment(start, sessao, a).session
    for (const meta of sceneTargets(BLOCO_DA_FOLHA))
      expect(sessao.state.evidence.discoveries).toContain(meta)
    expect(discoveryGuidance(BLOCO_DA_FOLHA, sessao.state).id).toBe('jeito-folha-quadros-complete')
  })
})

describe('o registro das cenas jeito-*: os registros antigos do core leem dele', () => {
  test('toda cena jeito-* está em SCENE_IDS, no fim, com o prefixo e a entrada do registro', () => {
    expect(SCENE_IDS.slice(-JEITO_SCENE_IDS.length)).toEqual([...JEITO_SCENE_IDS])
    for (const id of JEITO_SCENE_IDS) {
      expect(id.startsWith('jeito-')).toBe(true)
      expect(isJeitoSceneId(id)).toBe(true)
      expect(JEITO_CENAS[id].id).toBe(id)
    }
    expect(isJeitoSceneId('weapon-swap')).toBe(false)
  })
  test.each([
    ...JEITO_SCENE_IDS,
  ])('%s: modelo, perguntas, pistas, papéis, cenário, falas e botões', (id) => {
    const cena = JEITO_CENAS[id]
    expect(sceneModel(id)).toMatchObject(cena.modelo)
    expect(SCENE_QUESTIONS[id].prediction.prompt).toBe(cena.perguntas.prediction.prompt)
    expect(SCENE_QUESTIONS[id].prediction.context).toEqual(cena.contexto)
    expect(PISTA_DA_META[id]).toBe(cena.pistas)
    expect(SCENE_ROLES[id]).toBe(cena.papeis)
    expect(SCENE_FIXED_CENARIOS[id]).toBe('nave')
    expect(GUIAS_LIVRES[id]).toBe(cena.guia)
    expect(actorFigure(sceneNativeCast(id), 'hero')).toBe('nave')
    expect(actorFigure(sceneNativeCast(id), 'obstacle')).toBe('asteroide')
    // A previsão é respondida por uma meta da cena, e cada botão é uma ação legal dela.
    const metasDaCena = cena.modelo.goals.map((g) => g.id)
    expect(metasDaCena).toContain(cena.perguntas.prediction.revealOn ?? '')
    for (const b of cena.botoes) expect(isSceneAction(b.value, id)).toBe(true)
    // O grupo do estado entra no estado de fábrica e no retrato.
    expect(openScene({ scene: id })[cena.grupo]).toEqual(cena.padrao)
    expect(cena.valida(cena.padrao)).toBe(true)
  })
  test('o botão de cada valor tem um rótulo próprio (o editor do admin distingue pelo campo)', () => {
    for (const id of JEITO_SCENE_IDS) {
      const cena = JEITO_CENAS[id]
      const identidade = (a: Record<string, unknown>) =>
        [
          a.type,
          ...((cena.distingue as Record<string, readonly string[]>)[String(a.type)] ?? []).map(
            (c) => String(a[c]),
          ),
        ].join(':')
      const ids = cena.botoes.map((b) => identidade(b.value as unknown as Record<string, unknown>))
      expect(new Set(ids).size).toBe(ids.length)
      expect(new Set(cena.botoes.map((b) => b.label)).size).toBe(cena.botoes.length)
    }
    expect(JEITO_FOLHA_QUADROS).toEqual([16, 32, 64])
  })
})
