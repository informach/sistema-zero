import { describe, expect, test } from 'bun:test'
import {
  aparenciaAcertar,
  aparenciaBatida,
  aparenciaCaixa,
  aparenciaEnter,
  aparenciaRecomecar,
  aparenciaSemCaixa,
  CAMINHOS_LIVRES_JEITO,
  cenarioNebulosa,
  meta5,
  meta10,
  meta20,
  naveArraia,
  naveCometa,
  naveFalcao,
  tituloOriginal,
  tituloRota,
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
import { JEITO_APARENCIA_NAVES, JEITO_CENAS, jeitoPartidaNaveCaixa } from './jeito'
import { SCENE_QUESTIONS } from './questions'
import { sceneReadout, sceneSituation } from './readout'
import { initialExperiment, packExperiment, readExperimentSession, stepExperiment } from './session'
import { cloneScene, isSceneState, type SceneState } from './state'
import { falasDaCena, VOZ_LIMITS } from './voz'

/**
 * A aparência e a regra (`jeito-aparencia-regra`, Aula 1 de O Jogo do Meu Jeito reescrito,
 * 29/11/2026): trocar a nave, o cenário e o título muda só a aparência; a caixa de colisão é a mesma
 * em todas as naves; o título aparece só na tela de início; mudar a meta muda o jogo.
 */
export const BLOCO_DA_APARENCIA: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-aparencia-regra',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['skin-keeps-rules', 'same-box', 'title-only-screen', 'rule-changes-game'],
  },
}
const start = sceneStart(BLOCO_DA_APARENCIA)
const jogar = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const fala = (actions: SceneAction[]) => discoveryGuidance(BLOCO_DA_APARENCIA, jogar(actions)).id
const metas = (s: SceneState) => s.evidence.discoveries
const vezes = (n: number, a: SceneAction) => Array.from({ length: n }, () => a)

const falas = new Map(
  discoverySpeechSteps('jeito-aparencia-regra').map(({ id, text }) => [id, text] as const),
)

describe('a aparência e a regra: o motor', () => {
  test('abre na tela de início do jogo base, com a Falcão Azul, sem caixa e sem memória', () => {
    expect(openScene(start).jeitoAparenciaRegra).toEqual({
      tela: 'inicio',
      acertos: 0,
      vidas: 3,
      nave: 'falcao',
      cenario: 'aurora',
      titulo: 'NAVE CONTRA ASTEROIDES',
      meta: 20,
      caixa: false,
      caixaVista: [],
      jogouCom: [],
      last: null,
    })
    expect(JEITO_APARENCIA_NAVES).toHaveLength(4)
    expect(jeitoPartidaNaveCaixa()).toEqual({ largura: 42, altura: 48 })
  })

  test('a partida: Enter começa, os acertos chegam à meta, as vidas acabam, Enter recomeça', () => {
    const vitoria = jogar([aparenciaEnter, ...vezes(20, aparenciaAcertar)]).jeitoAparenciaRegra
    expect(vitoria).toMatchObject({ tela: 'vitoria', acertos: 20, vidas: 3 })
    const fim = jogar([aparenciaEnter, ...vezes(3, aparenciaBatida)]).jeitoAparenciaRegra
    expect(fim).toMatchObject({ tela: 'derrota', vidas: 0 })
    const recomeco = jogar([aparenciaEnter, ...vezes(3, aparenciaBatida), aparenciaEnter])
    expect(recomeco.jeitoAparenciaRegra).toMatchObject({ tela: 'inicio', acertos: 0, vidas: 3 })
    expect(jogar([aparenciaEnter, aparenciaRecomecar]).jeitoAparenciaRegra.tela).toBe('inicio')
  })

  test('trocar a aparência no meio da partida não mexe nos números', () => {
    const antes = jogar([aparenciaEnter, aparenciaAcertar, aparenciaBatida]).jeitoAparenciaRegra
    const depois = jogar([
      aparenciaEnter,
      aparenciaAcertar,
      aparenciaBatida,
      naveArraia,
      cenarioNebulosa,
      tituloRota,
    ]).jeitoAparenciaRegra
    expect({ tela: depois.tela, acertos: depois.acertos, vidas: depois.vidas }).toEqual({
      tela: antes.tela,
      acertos: antes.acertos,
      vidas: antes.vidas,
    })
  })

  test('o gesto que não muda nada devolve o mesmo estado', () => {
    const aberta = openScene(start)
    for (const gesto of [
      naveFalcao,
      tituloOriginal,
      meta20,
      aparenciaAcertar,
      aparenciaBatida,
      aparenciaRecomecar,
      aparenciaSemCaixa,
    ])
      expect(stepScene(start, aberta, gesto)).toBe(aberta)
    const jogando = jogar([aparenciaEnter])
    expect(stepScene(start, jogando, aparenciaEnter)).toBe(jogando)
  })

  test('⚠️ a meta só cai quando a criança VIU', () => {
    expect(metas(openScene(start))).toEqual([])
    // Trocar a nave sem jogar, ou jogar com uma nave só, não compara nada.
    expect(metas(jogar([naveArraia, naveCometa]))).toEqual([])
    expect(metas(jogar([aparenciaEnter, aparenciaAcertar, aparenciaAcertar]))).toEqual([])
    expect(metas(jogar([naveArraia, aparenciaEnter, aparenciaAcertar]))).toEqual([])
    // Jogar com duas naves (acertando ou levando uma batida).
    expect(metas(jogar([aparenciaEnter, aparenciaAcertar, naveArraia, aparenciaBatida]))).toEqual([
      'skin-keeps-rules',
    ])
    // A caixa numa nave só, ou trocar de nave com a caixa escondida, não compara.
    expect(metas(jogar([aparenciaCaixa]))).toEqual([])
    expect(metas(jogar([aparenciaCaixa, aparenciaSemCaixa, naveArraia]))).toEqual([])
    expect(metas(jogar([aparenciaCaixa, naveArraia]))).toEqual(['same-box'])
    expect(metas(jogar([naveArraia, aparenciaCaixa, naveFalcao]))).toEqual(['same-box'])
    // O título: o Enter da abertura com o título original não conta; trocar no meio da partida
    // também não (o título novo nunca esteve à vista).
    expect(metas(jogar([aparenciaEnter]))).toEqual([])
    expect(metas(jogar([aparenciaEnter, tituloRota]))).toEqual([])
    expect(metas(jogar([tituloRota]))).toEqual([])
    expect(metas(jogar([tituloRota, aparenciaEnter]))).toEqual(['title-only-screen'])
    expect(metas(jogar([aparenciaEnter, tituloRota, aparenciaRecomecar, aparenciaEnter]))).toEqual([
      'title-only-screen',
    ])
    // A meta: a vitória com 20 não conta; mudar a meta sem jogar até o fim também não.
    expect(metas(jogar([aparenciaEnter, ...vezes(20, aparenciaAcertar)]))).toEqual([])
    expect(metas(jogar([meta5, aparenciaEnter, ...vezes(4, aparenciaAcertar)]))).toEqual([])
    expect(metas(jogar([meta5, aparenciaEnter, ...vezes(5, aparenciaAcertar)]))).toEqual([
      'rule-changes-game',
    ])
    // A meta nova que os acertos já alcançaram traz a vitória na hora (o jogo confere a cada quadro).
    const sete = [aparenciaEnter, ...vezes(7, aparenciaAcertar)]
    expect(jogar([...sete, meta5]).jeitoAparenciaRegra.tela).toBe('vitoria')
    expect(metas(jogar([...sete, meta5]))).toEqual(['rule-changes-game'])
    expect(metas(jogar([...sete, meta10]))).toEqual([])
    // Mudar a meta depois da vitória de 20 não é uma vitória nova.
    expect(metas(jogar([aparenciaEnter, ...vezes(20, aparenciaAcertar), meta5]))).toEqual([])
  })

  test('a legenda conta o gesto, sem dizer a regra', () => {
    expect(jogar([naveArraia]).caption).toContain('Arraia Lilás, do mesmo tamanho')
    expect(jogar([aparenciaCaixa]).caption).toContain('42 por 48')
    expect(jogar([aparenciaEnter, tituloRota]).caption).toContain('não mostra título')
    expect(jogar([meta5, aparenciaEnter, ...vezes(5, aparenciaAcertar)]).caption).toContain(
      'Vitória!',
    )
  })

  test('as ações valem só nesta cena, e o caso não aceita nenhuma', () => {
    for (const a of [aparenciaEnter, aparenciaAcertar, naveArraia, tituloRota, meta5]) {
      expect(isSceneAction(a, 'jeito-aparencia-regra')).toBe(true)
      expect(isSceneAction(a, 'jeito-folha-quadros')).toBe(false)
      expect(
        isSceneSetup({ ...BLOCO_DA_APARENCIA.setup, actions: [a] }, 'jeito-aparencia-regra'),
      ).toBe(false)
    }
    expect(
      isSceneAction({ type: 'jeito-aparencia-nave', nave: 'disco' }, 'jeito-aparencia-regra'),
    ).toBe(false)
    expect(isSceneAction({ type: 'jeito-aparencia-meta', meta: 15 }, 'jeito-aparencia-regra')).toBe(
      false,
    )
    expect(
      isSceneAction({ type: 'jeito-aparencia-titulo', titulo: 'OUTRO' }, 'jeito-aparencia-regra'),
    ).toBe(false)
    expect(isSceneAction({ type: 'reset' }, 'jeito-aparencia-regra')).toBe(true)
    expect(isSceneSetup(BLOCO_DA_APARENCIA.setup, 'jeito-aparencia-regra')).toBe(true)
  })

  test('o retrato guardado volta igual, e o incoerente é recusado', () => {
    let sessao = initialExperiment(start)
    for (const a of [aparenciaEnter, aparenciaAcertar, naveArraia, aparenciaCaixa, meta5])
      sessao = stepExperiment(start, sessao, a).session
    const lido = readExperimentSession(
      'jeito-aparencia-regra',
      packExperiment('jeito-aparencia-regra', sessao),
    )
    expect(lido?.state.jeitoAparenciaRegra).toEqual(sessao.state.jeitoAparenciaRegra)
    const s = sessao.state
    expect(isSceneState(JSON.parse(JSON.stringify(s)))).toBe(true)
    const com = (e: SceneState, a: Partial<SceneState['jeitoAparenciaRegra']>) =>
      isSceneState({ ...e, jeitoAparenciaRegra: { ...e.jeitoAparenciaRegra, ...a } })
    expect(com(s, { nave: 'disco' as never })).toBe(false)
    expect(com(s, { meta: 15 as never })).toBe(false)
    expect(com(s, { vidas: 4 })).toBe(false)
    expect(com(s, { acertos: 1.5 })).toBe(false)
    expect(com(s, { jogouCom: ['falcao', 'falcao'] })).toBe(false)
    // A caixa à vista sem a nave de agora na memória; a abertura com acertos; a partida na meta.
    expect(com(s, { caixaVista: ['falcao'] })).toBe(false)
    expect(com(openScene(start), { acertos: 2 })).toBe(false)
    expect(com(s, { tela: 'jogando', acertos: 5, meta: 5 })).toBe(false)
    expect(com(openScene(start), { last: 'acerto' })).toBe(false)
    const copia = cloneScene(s)
    copia.jeitoAparenciaRegra.jogouCom.push('cometa')
    copia.jeitoAparenciaRegra.caixaVista.push('cometa')
    expect(s.jeitoAparenciaRegra.jogouCom).not.toContain('cometa')
    expect(s.jeitoAparenciaRegra.caixaVista).not.toContain('cometa')
  })

  test('a faixa e a frase dizem os números, nunca a regra', () => {
    expect(
      sceneReadout('jeito-aparencia-regra', openScene(start)).map((r) => `${r.label} ${r.value}`),
    ).toEqual(['acertos 0 de 20', 'vidas 3', 'velocidade da nave 5'])
    expect(sceneSituation('jeito-aparencia-regra', openScene(start))).toBe(
      'O jogo está na tela de início, com o título NAVE CONTRA ASTEROIDES. A nave é a Falcão Azul, no cenário Aurora.',
    )
    const partida = { ...jogar([aparenciaEnter, aparenciaAcertar, naveArraia]), caption: '' }
    expect(sceneSituation('jeito-aparencia-regra', partida)).toBe(
      'A partida está em andamento. A nave é a Arraia Lilás, no cenário Aurora. 1 acerto de 20, 3 vidas.',
    )
  })
})

describe('a aparência e a regra: o Zappy fala só da ideia', () => {
  test('as falas têm o prefixo da cena e cabem na voz do bloco', () => {
    for (const id of falas.keys()) expect(id.startsWith('jeito-aparencia-regra-')).toBe(true)
    expect(falas.size).toBe(18)
    const q = SCENE_QUESTIONS['jeito-aparencia-regra']
    const slots = falasDaCena({
      instructions: 'Compare o jogo.',
      activity: BLOCO_DA_APARENCIA,
      prediction: {
        context: q.prediction.context,
        prompt: q.prediction.prompt,
        choices: q.prediction.choices,
      },
      checkpoint: q.explain,
    })
    expect(slots.length).toBeLessThanOrEqual(VOZ_LIMITS.entradas)
  })
  // ⚠️ A palavra "regra" é o assunto da Aula 1 (o vídeo a ensina): aqui ela pode.
  test.each([...falas.keys()])('%s não fala de bloco, Se, então, variável nem código', (id) => {
    expect(falas.get(id)).not.toMatch(
      /\bbloco|\bentão\b|\bsenão\b|\bSe\b|variável|constante|código|\baperte\b|\bele\b|\bela\b|\beles\b|\bdele\b|\bnele\b|sprite|frame|hitbox/,
    )
  })
  test('os botões citados são os da tela', () => {
    const botoes = ['Enter', 'Acertar uma pedra', 'Mostrar caixa', 'Meta 5', 'Meta 10']
    let citados = 0
    for (const [id, texto] of falas)
      for (const citado of texto.matchAll(
        /(?:[Cc]lique em|depois em|ou em| e em) ([^.?,:]+?)(?: e |[.?,:]| ou | para )/g,
      )) {
        citados++
        expect(
          botoes.some((b) => citado[1]?.startsWith(b)),
          `${id}: "${citado[1]}"`,
        ).toBe(true)
      }
    expect(citados).toBeGreaterThan(15)
  })
  const ANTES: [string, RegExp][] = [
    ['jeito-aparencia-regra-start', /mesm|continu/i],
    ['jeito-aparencia-regra-ask-nave', /continu|só a aparência/i],
    ['jeito-aparencia-regra-ask-caixa', /42|mesma caixa/i],
    ['jeito-aparencia-regra-ask-titulo', /sum|só na/i],
    ['jeito-aparencia-regra-ask-meta', /mudou o jogo|outro número/i],
  ]
  test.each(ANTES)('%s não conta o resultado do próximo teste', (id, resultado) => {
    expect(falas.get(id)).toBeString()
    expect(falas.get(id)).not.toMatch(resultado)
  })
})

describe('a aparência e a regra: a fala acompanha a ordem escolhida', () => {
  test('na ordem da aula', () => {
    expect(fala([])).toBe('jeito-aparencia-regra-start')
    expect(fala([aparenciaEnter, aparenciaAcertar])).toBe('jeito-aparencia-regra-ask-nave')
    const nave = [aparenciaEnter, aparenciaAcertar, naveArraia, aparenciaAcertar]
    expect(fala(nave)).toBe('jeito-aparencia-regra-nave-then-caixa')
    const caixa = [...nave, aparenciaCaixa, naveCometa]
    expect(fala(caixa)).toBe('jeito-aparencia-regra-caixa-then-titulo')
    const titulo = [...caixa, aparenciaRecomecar, tituloRota, aparenciaEnter]
    expect(fala(titulo)).toBe('jeito-aparencia-regra-titulo-then-meta')
    expect(fala([...titulo, meta5])).toBe('jeito-aparencia-regra-ask-meta')
    expect(fala([...titulo, meta5, ...vezes(5, aparenciaAcertar)])).toBe(
      'jeito-aparencia-regra-complete',
    )
  })
  test('começando por outro teste, a fala explica e volta ao primeiro que falta', () => {
    expect(fala([tituloRota, aparenciaEnter])).toBe('jeito-aparencia-regra-titulo-then-nave')
    expect(fala([aparenciaCaixa, naveArraia])).toBe('jeito-aparencia-regra-caixa-then-nave')
  })
})

describe('a aparência e a regra: os caminhos', () => {
  test.each([
    ['o caminho de fábrica', scenePaths['jeito-aparencia-regra']],
    ['o caminho livre', CAMINHOS_LIVRES_JEITO['jeito-aparencia-regra'] ?? []],
  ])('%s completa as quatro metas e fecha com a fala do fim', (_nome, caminho) => {
    let sessao = initialExperiment(start)
    for (const a of caminho) sessao = stepExperiment(start, sessao, a).session
    for (const meta of sceneTargets(BLOCO_DA_APARENCIA))
      expect(sessao.state.evidence.discoveries).toContain(meta)
    expect(discoveryGuidance(BLOCO_DA_APARENCIA, sessao.state).id).toBe(
      'jeito-aparencia-regra-complete',
    )
  })
  test('a ordem das metas é a do conteúdo do curso (o "Conferir")', () => {
    expect(JEITO_CENAS['jeito-aparencia-regra'].modelo.goals.map((g) => g.id)).toEqual([
      'skin-keeps-rules',
      'same-box',
      'title-only-screen',
      'rule-changes-game',
    ])
  })
})
