import { describe, expect, test } from 'bun:test'
import {
  CAMINHOS_LIVRES_JEITO,
  fraseNova,
  fraseOriginal,
  publicadaAcertar,
  publicadaBatida,
  publicadaEnter,
  publicar,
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
import { JEITO_CENAS } from './jeito'
import { SCENE_QUESTIONS } from './questions'
import { sceneReadout, sceneSituation } from './readout'
import { initialExperiment, packExperiment, readExperimentSession, stepExperiment } from './session'
import { isSceneState, type SceneState } from './state'
import { falasDaCena, VOZ_LIMITS } from './voz'

/**
 * A versão publicada (`jeito-versao-publicada`, Aula 8 de O Jogo do Meu Jeito reescrito,
 * 29/11/2026): publicar guarda uma cópia do jogo daquele instante, mudar o projeto não muda o
 * Mural, publicar de novo o atualiza, e a partida inteira mostra se tudo funciona junto. É o
 * comportamento real do Compartilhar (snapshot independente, republicar atualiza o mesmo post).
 */
export const BLOCO_DA_PUBLICADA: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-versao-publicada',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['snapshot', 'change-not-published', 'republish-updates', 'full-test-path'],
  },
}
const start = sceneStart(BLOCO_DA_PUBLICADA)
const jogar = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const fala = (actions: SceneAction[]) => discoveryGuidance(BLOCO_DA_PUBLICADA, jogar(actions)).id
const metas = (s: SceneState) => s.evidence.discoveries
const vezes = (n: number, a: SceneAction) => Array.from({ length: n }, () => a)
const terceira: SceneAction = { type: 'jeito-publicada-frase', frase: 'Rota livre, até a próxima!' }

const falas = new Map(
  discoverySpeechSteps('jeito-versao-publicada').map(({ id, text }) => [id, text] as const),
)

describe('a versão publicada: o motor', () => {
  test('abre com o Mural vazio e o projeto na tela de início', () => {
    expect(openScene(start).jeitoVersaoPublicada).toEqual({
      tela: 'inicio',
      acertos: 0,
      vidas: 3,
      frase: 'Boa viagem, comandante!',
      mural: null,
      versao: 0,
      last: null,
    })
  })

  test('o Mural guarda a cópia, não segue o projeto e só muda publicando de novo', () => {
    expect(jogar([publicar]).jeitoVersaoPublicada).toMatchObject({
      mural: 'Boa viagem, comandante!',
      versao: 1,
    })
    expect(jogar([publicar, fraseNova]).jeitoVersaoPublicada).toMatchObject({
      frase: 'Voei com a minha nave do meu jeito!',
      mural: 'Boa viagem, comandante!',
      versao: 1,
    })
    expect(jogar([publicar, fraseNova, publicar]).jeitoVersaoPublicada).toMatchObject({
      mural: 'Voei com a minha nave do meu jeito!',
      versao: 2,
    })
    // Publicar o jogo igual não muda nada (a plataforma avisa que é o mesmo jogo).
    const igual = jogar([publicar, publicar])
    expect(igual.jeitoVersaoPublicada).toMatchObject({ versao: 1, last: 'publicar-igual' })
    expect(igual.caption).toContain('nada mudou')
    expect(stepScene(start, igual, publicar)).toBe(igual)
  })

  test('a partida do projeto: o Enter na tela do resultado volta à abertura zerada', () => {
    const vitoria = jogar([publicadaEnter, ...vezes(20, publicadaAcertar)])
    expect(vitoria.jeitoVersaoPublicada).toMatchObject({ tela: 'vitoria', acertos: 20, vidas: 3 })
    const recomeco = stepScene(start, vitoria, publicadaEnter)
    expect(recomeco.jeitoVersaoPublicada).toMatchObject({ tela: 'inicio', acertos: 0, vidas: 3 })
    const fim = jogar([publicadaEnter, ...vezes(3, publicadaBatida)])
    expect(fim.jeitoVersaoPublicada).toMatchObject({ tela: 'derrota', vidas: 0 })
    const aberta = openScene(start)
    for (const gesto of [publicadaAcertar, publicadaBatida, fraseOriginal])
      expect(stepScene(start, aberta, gesto)).toBe(aberta)
  })

  test('⚠️ a meta só cai quando a criança VIU', () => {
    expect(metas(openScene(start))).toEqual([])
    expect(metas(jogar([publicar]))).toEqual(['snapshot'])
    // Mudar a frase sem nada publicado, ou voltar à frase do Mural, não compara nada.
    expect(metas(jogar([fraseNova]))).toEqual([])
    expect(metas(jogar([fraseNova, publicar, fraseOriginal]))).toContain('change-not-published')
    expect(metas(jogar([publicar, fraseNova, fraseOriginal]))).toEqual([
      'snapshot',
      'change-not-published',
    ])
    expect(metas(jogar([fraseNova, publicar]))).toEqual(['snapshot'])
    expect(metas(jogar([publicar, fraseNova]))).toEqual(['snapshot', 'change-not-published'])
    // Publicar o igual não é atualizar.
    expect(metas(jogar([publicar, publicar]))).toEqual(['snapshot'])
    expect(metas(jogar([publicar, fraseNova, fraseOriginal, publicar]))).not.toContain(
      'republish-updates',
    )
    expect(metas(jogar([publicar, fraseNova, publicar]))).toContain('republish-updates')
    // A partida: começar, jogar e chegar ao resultado não fecham; o recomeço fecha.
    expect(metas(jogar([publicadaEnter]))).toEqual([])
    expect(metas(jogar([publicadaEnter, ...vezes(3, publicadaBatida)]))).toEqual([])
    expect(metas(jogar([publicadaEnter, ...vezes(3, publicadaBatida), publicadaEnter]))).toEqual([
      'full-test-path',
    ])
  })

  test('as ações valem só nesta cena, e o caso não aceita nenhuma', () => {
    for (const a of [publicar, fraseNova, publicadaEnter, publicadaAcertar, publicadaBatida]) {
      expect(isSceneAction(a, 'jeito-versao-publicada')).toBe(true)
      expect(isSceneAction(a, 'jeito-aparencia-regra')).toBe(false)
      expect(
        isSceneSetup({ ...BLOCO_DA_PUBLICADA.setup, actions: [a] }, 'jeito-versao-publicada'),
      ).toBe(false)
    }
    expect(
      isSceneAction({ type: 'jeito-publicada-frase', frase: 'Oi' }, 'jeito-versao-publicada'),
    ).toBe(false)
    expect(isSceneSetup(BLOCO_DA_PUBLICADA.setup, 'jeito-versao-publicada')).toBe(true)
  })

  test('o retrato guardado volta igual, e o incoerente é recusado', () => {
    let sessao = initialExperiment(start)
    for (const a of [publicar, fraseNova, publicadaEnter, publicadaBatida])
      sessao = stepExperiment(start, sessao, a).session
    const lido = readExperimentSession(
      'jeito-versao-publicada',
      packExperiment('jeito-versao-publicada', sessao),
    )
    expect(lido?.state.jeitoVersaoPublicada).toEqual(sessao.state.jeitoVersaoPublicada)
    const s = sessao.state
    expect(isSceneState(JSON.parse(JSON.stringify(s)))).toBe(true)
    const com = (e: SceneState, v: Partial<SceneState['jeitoVersaoPublicada']>) =>
      isSceneState({ ...e, jeitoVersaoPublicada: { ...e.jeitoVersaoPublicada, ...v } })
    expect(com(s, { versao: 0 })).toBe(false)
    expect(com(s, { mural: null })).toBe(false)
    expect(com(s, { versao: 100 })).toBe(false)
    expect(com(s, { frase: 'Oi' as never })).toBe(false)
    expect(com(s, { last: 'publicar' })).toBe(false)
    expect(com(openScene(start), { tela: 'vitoria' })).toBe(false)
  })

  test('a faixa e a frase dizem os números e as frases, nunca a regra', () => {
    expect(
      sceneReadout('jeito-versao-publicada', openScene(start)).map((r) => `${r.label} ${r.value}`),
    ).toEqual(['acertos 0 de 20', 'vidas 3', 'versão no Mural nenhuma'])
    expect(sceneSituation('jeito-versao-publicada', openScene(start))).toBe(
      'A frase da vitória no projeto é "Boa viagem, comandante!". O Mural ainda não tem o jogo. O projeto está na tela de início.',
    )
    const depois = { ...jogar([publicar, fraseNova, publicadaEnter, publicadaBatida]), caption: '' }
    expect(sceneSituation('jeito-versao-publicada', depois)).toBe(
      'A frase da vitória no projeto é "Voei com a minha nave do meu jeito!". O Mural mostra a versão 1, com a frase "Boa viagem, comandante!". O projeto está na partida: 0 acertos, 2 vidas.',
    )
  })
})

describe('a versão publicada: o Zappy fala só da ideia', () => {
  test('as falas têm o prefixo da cena e cabem na voz do bloco', () => {
    for (const id of falas.keys()) expect(id.startsWith('jeito-versao-publicada-')).toBe(true)
    expect(falas.size).toBe(18)
    const q = SCENE_QUESTIONS['jeito-versao-publicada']
    const slots = falasDaCena({
      instructions: 'Compare o projeto com o Mural.',
      activity: BLOCO_DA_PUBLICADA,
      prediction: {
        context: q.prediction.context,
        prompt: q.prediction.prompt,
        choices: q.prediction.choices,
      },
      checkpoint: q.explain,
    })
    expect(slots.length).toBeLessThanOrEqual(VOZ_LIMITS.entradas)
  })
  test.each([...falas.keys()])('%s não fala de bloco, Se, então, variável nem código', (id) => {
    expect(falas.get(id)).not.toMatch(
      /\bbloco|\bregra|\bentão\b|\bsenão\b|\bSe\b|variável|constante|código|\baperte\b|\bele\b|\bela\b|\beles\b|\bdele\b|\bnele\b|sprite|frame|hitbox/,
    )
  })
  test('os botões citados são os da tela', () => {
    // "Enviar e compartilhar" (a regex para no primeiro " e ").
    const botoes = ['Enviar', 'Enter']
    let citados = 0
    for (const [id, texto] of falas)
      for (const citado of texto.matchAll(
        /(?:[Cc]lique em|depois em|ou em| e em) ([^.?,:]+?)(?: e |[.?,:]| ou | de novo)/g,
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
    ['jeito-versao-publicada-start', /igual|guardou|cópia/i],
    ['jeito-versao-publicada-ask-copia', /igual|guardou|cópia/i],
    ['jeito-versao-publicada-ask-muda', /continuou|antes/i],
    ['jeito-versao-publicada-ask-atualiza', /trocou|nova/i],
    ['jeito-versao-publicada-ask-teste', /zero|três vidas/i],
  ]
  test.each(ANTES)('%s não conta o resultado do próximo teste', (id, resultado) => {
    expect(falas.get(id)).toBeString()
    expect(falas.get(id)).not.toMatch(resultado)
  })
})

describe('a versão publicada: a fala e os caminhos', () => {
  test('a fala acompanha a ordem da aula', () => {
    expect(fala([])).toBe('jeito-versao-publicada-start')
    expect(fala([publicar])).toBe('jeito-versao-publicada-copia-then-muda')
    expect(fala([publicar, fraseNova])).toBe('jeito-versao-publicada-muda-then-atualiza')
    expect(fala([publicar, fraseNova, publicar])).toBe('jeito-versao-publicada-atualiza-then-teste')
    expect(fala([publicar, fraseNova, publicar, publicadaEnter])).toBe(
      'jeito-versao-publicada-ask-teste',
    )
    expect(fala([publicadaEnter, ...vezes(3, publicadaBatida), publicadaEnter])).toBe(
      'jeito-versao-publicada-teste-then-copia',
    )
    expect(fala([publicar, terceira, publicar, publicadaEnter])).toBe(
      'jeito-versao-publicada-ask-teste',
    )
  })
  test.each([
    ['o caminho de fábrica', scenePaths['jeito-versao-publicada']],
    ['o caminho livre', CAMINHOS_LIVRES_JEITO['jeito-versao-publicada'] ?? []],
  ])('%s completa as quatro metas e fecha com a fala do fim', (_nome, caminho) => {
    let sessao = initialExperiment(start)
    for (const a of caminho) sessao = stepExperiment(start, sessao, a).session
    for (const meta of sceneTargets(BLOCO_DA_PUBLICADA))
      expect(sessao.state.evidence.discoveries).toContain(meta)
    expect(discoveryGuidance(BLOCO_DA_PUBLICADA, sessao.state).id).toBe(
      'jeito-versao-publicada-complete',
    )
  })
  test('a ordem das metas é a do conteúdo do curso (o "Conferir")', () => {
    expect(JEITO_CENAS['jeito-versao-publicada'].modelo.goals.map((g) => g.id)).toEqual([
      'snapshot',
      'change-not-published',
      'republish-updates',
      'full-test-path',
    ])
  })
})
