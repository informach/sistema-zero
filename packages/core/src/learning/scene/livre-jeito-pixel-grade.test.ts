import { describe, expect, test } from 'bun:test'
import {
  abrirBuraco,
  baldeDeTinta,
  CAMINHOS_LIVRES_JEITO,
  espelhoDesligado,
  espelhoLigado,
  fecharBuraco,
  limparGrade,
  pintarAsa,
  tamanhoDoDesenho,
  tamanhoDoJogo,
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
import { JEITO_PIXEL, jeitoPixelBorda, jeitoPixelPintadas, jeitoPixelTinta } from './jeito'
import { SCENE_QUESTIONS } from './questions'
import { sceneReadout, sceneSituation } from './readout'
import { initialExperiment, packExperiment, readExperimentSession, stepExperiment } from './session'
import { cloneScene, isSceneState, type SceneState } from './state'
import { falasDaCena, VOZ_LIMITS } from './voz'

/**
 * A grade de pixels (`jeito-pixel-grade`, Aula 2 de O Jogo do Meu Jeito reescrito, 29/11/2026): o
 * Espelho lado a lado, o Balde de tinta na forma fechada e com buraco, e a nave de 32 × 32 no tamanho
 * do jogo. Só a ideia, em exploração livre com o Zappy. Os registros do core leem a cena pelo
 * `jeito/` (o último `describe` do `livre-jeito-folha-quadros.test.ts` confere todas).
 */
export const BLOCO_DA_GRADE: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'jeito-pixel-grade',
  cast: { hero: { name: 'nave', gender: 'f' }, obstacle: { name: 'asteroide', gender: 'm' } },
  cenario: 'nave',
  setup: {
    freeExploration: true,
    goals: ['mirror-repeats', 'fill-closed', 'fill-leaks', 'bigger-not-sharper'],
  },
}
const start = sceneStart(BLOCO_DA_GRADE)
const jogar = (actions: SceneAction[]) =>
  actions.reduce((s, a) => stepScene(start, s, a), openScene(start))
const fala = (actions: SceneAction[]) => discoveryGuidance(BLOCO_DA_GRADE, jogar(actions)).id
const metas = (s: SceneState) => s.evidence.discoveries

const falas = new Map(
  discoverySpeechSteps('jeito-pixel-grade').map(({ id, text }) => [id, text] as const),
)

describe('a grade de pixels: o motor', () => {
  test('abre com o espelho desligado, a grade vazia, a borda fechada e a nave do desenho', () => {
    expect(openScene(start).jeitoPixelGrade).toEqual({
      espelho: false,
      asa: { esquerda: false, direita: false },
      buraco: false,
      tinta: 'nenhuma',
      tamanho: 'desenho',
      last: null,
    })
  })

  test('as réguas: o espelho pelo meio, a borda com o buraco e o balde de quatro vizinhos', () => {
    expect(jeitoPixelPintadas({ esquerda: true, direita: true }).map((p) => p.casa)).toEqual([
      [2, 9],
      [3, 9],
      [4, 9],
      [13, 9],
      [12, 9],
      [11, 9],
    ])
    expect(jeitoPixelBorda(false)).toHaveLength(28)
    expect(jeitoPixelBorda(true)).toHaveLength(27)
    expect(jeitoPixelBorda(true)).not.toContainEqual([...JEITO_PIXEL.buraco])
    // Fechada: só os 6 × 6 de dentro. Com o buraco: tudo o que não é borda (100 − 27).
    expect(jeitoPixelTinta(false)).toHaveLength(36)
    expect(jeitoPixelTinta(true)).toHaveLength(73)
    expect(jeitoPixelTinta(false)).not.toContainEqual([0, 0])
    expect(jeitoPixelTinta(true)).toContainEqual([0, 0])
  })

  test('o mesmo gesto duas vezes não muda nada', () => {
    for (const gesto of [espelhoLigado, pintarAsa, abrirBuraco, baldeDeTinta, tamanhoDoJogo]) {
      const uma = jogar([gesto])
      expect(stepScene(start, uma, gesto)).toBe(uma)
    }
    const aberta = openScene(start)
    for (const gesto of [espelhoDesligado, limparGrade, fecharBuraco, tamanhoDoDesenho])
      expect(stepScene(start, aberta, gesto)).toBe(aberta)
    // Com as duas asas pintadas, pintar de novo não muda nada.
    const duas = jogar([espelhoLigado, pintarAsa])
    expect(stepScene(start, duas, pintarAsa)).toBe(duas)
  })

  test('⚠️ a meta só cai quando a criança VIU', () => {
    expect(metas(openScene(start))).toEqual([])
    // O espelho: ligar não pinta nada; pintar sem ele, só a esquerda.
    expect(metas(jogar([espelhoLigado]))).toEqual([])
    expect(metas(jogar([pintarAsa]))).toEqual([])
    expect(jogar([pintarAsa]).jeitoPixelGrade.asa).toEqual({ esquerda: true, direita: false })
    expect(metas(jogar([espelhoLigado, pintarAsa]))).toEqual(['mirror-repeats'])
    // A cópia aparecendo depois do traço sem o espelho também mostra.
    expect(metas(jogar([pintarAsa, espelhoLigado, pintarAsa]))).toEqual(['mirror-repeats'])
    // O espelho ligado DEPOIS do traço não copia nada sozinho.
    expect(metas(jogar([pintarAsa, espelhoLigado]))).toEqual([])
    // O balde: abrir o buraco não pinta; o balde decide pela borda de agora.
    expect(metas(jogar([abrirBuraco]))).toEqual([])
    expect(metas(jogar([baldeDeTinta]))).toEqual(['fill-closed'])
    expect(metas(jogar([abrirBuraco, baldeDeTinta]))).toEqual(['fill-leaks'])
    expect(metas(jogar([abrirBuraco, fecharBuraco, baldeDeTinta]))).toEqual(['fill-closed'])
    // O tamanho: só o do jogo mostra; voltar ao desenho não conta.
    expect(metas(jogar([tamanhoDoJogo]))).toEqual(['bigger-not-sharper'])
    expect(metas(jogar([tamanhoDoJogo, tamanhoDoDesenho]))).toEqual(['bigger-not-sharper'])
  })

  test('mudar a borda tira a tinta, e o balde pode ser usado de novo', () => {
    const vazou = jogar([abrirBuraco, baldeDeTinta])
    expect(vazou.jeitoPixelGrade.tinta).toBe('vazou')
    const fechou = stepScene(start, vazou, fecharBuraco)
    expect(fechou.jeitoPixelGrade.tinta).toBe('nenhuma')
    expect(fechou.caption).toContain('A tinta saiu')
    expect(stepScene(start, fechou, baldeDeTinta).jeitoPixelGrade.tinta).toBe('dentro')
    expect(jogar([baldeDeTinta]).caption).toContain('36 quadradinhos')
    expect(jogar([abrirBuraco, baldeDeTinta]).caption).toContain('73 quadradinhos')
    expect(jogar([tamanhoDoJogo]).caption).toContain('56 por 64')
  })

  test('as ações valem só nesta cena, e o caso não aceita nenhuma', () => {
    for (const a of [
      espelhoLigado,
      pintarAsa,
      limparGrade,
      abrirBuraco,
      baldeDeTinta,
      tamanhoDoJogo,
    ]) {
      expect(isSceneAction(a, 'jeito-pixel-grade')).toBe(true)
      expect(isSceneAction(a, 'jeito-folha-quadros')).toBe(false)
      expect(isSceneSetup({ ...BLOCO_DA_GRADE.setup, actions: [a] }, 'jeito-pixel-grade')).toBe(
        false,
      )
    }
    expect(isSceneAction({ type: 'jeito-folha-simples' }, 'jeito-pixel-grade')).toBe(false)
    expect(
      isSceneAction({ type: 'jeito-pixel-tamanho', tamanho: 'grande' }, 'jeito-pixel-grade'),
    ).toBe(false)
    expect(isSceneAction({ type: 'jeito-pixel-borda', buraco: 'sim' }, 'jeito-pixel-grade')).toBe(
      false,
    )
    expect(isSceneAction({ type: 'jeito-pixel-espelho' }, 'jeito-pixel-grade')).toBe(false)
    expect(isSceneAction({ type: 'reset' }, 'jeito-pixel-grade')).toBe(true)
    expect(isSceneSetup(BLOCO_DA_GRADE.setup, 'jeito-pixel-grade')).toBe(true)
  })

  test('o retrato guardado volta igual, e o incoerente é recusado', () => {
    let sessao = initialExperiment(start)
    for (const a of [pintarAsa, espelhoLigado, pintarAsa, abrirBuraco, baldeDeTinta, tamanhoDoJogo])
      sessao = stepExperiment(start, sessao, a).session
    const lido = readExperimentSession(
      'jeito-pixel-grade',
      packExperiment('jeito-pixel-grade', sessao),
    )
    expect(lido?.state.jeitoPixelGrade).toEqual(sessao.state.jeitoPixelGrade)
    const s = sessao.state
    expect(isSceneState(JSON.parse(JSON.stringify(s)))).toBe(true)
    const com = (e: SceneState, p: Partial<SceneState['jeitoPixelGrade']>) =>
      isSceneState({ ...e, jeitoPixelGrade: { ...e.jeitoPixelGrade, ...p } })
    expect(com(s, { tamanho: 'grande' as never })).toBe(false)
    expect(com(s, { tinta: 'muita' as never })).toBe(false)
    // A direita só se pinta pelo espelho, junto da esquerda.
    expect(com(s, { asa: { esquerda: false, direita: true } })).toBe(false)
    // A tinta que vazou pede o buraco, e a de dentro pede a borda fechada.
    expect(com(s, { buraco: false, tinta: 'vazou' })).toBe(false)
    expect(com(s, { buraco: true, tinta: 'dentro' })).toBe(false)
    expect(com(openScene(start), { espelho: true })).toBe(false)
    expect(com(s, { last: 'balde', tinta: 'nenhuma' })).toBe(false)
    // A cópia não compartilha a asa.
    const copia = cloneScene(s)
    copia.jeitoPixelGrade.asa.esquerda = false
    expect(s.jeitoPixelGrade.asa.esquerda).toBe(true)
  })

  test('a faixa e a frase dizem as escolhas e os números, nunca a regra', () => {
    expect(sceneReadout('jeito-pixel-grade', openScene(start)).map((r) => r.value)).toEqual([
      'desligado',
      'fechada',
      '32 por 32',
    ])
    expect(
      sceneReadout('jeito-pixel-grade', jogar([espelhoLigado, abrirBuraco, tamanhoDoJogo])).map(
        (r) => `${r.label} ${r.value}`,
      ),
    ).toEqual(['espelho ligado', 'borda com buraco', 'nave 56 por 64'])
    expect(sceneSituation('jeito-pixel-grade', openScene(start))).toBe(
      'O Espelho lado a lado está desligado. A grade do espelho está vazia. A borda da forma está fechada. A forma está sem tinta. A nave aparece em 32 por 32.',
    )
    for (const s of [openScene(start), jogar(scenePaths['jeito-pixel-grade'])]) {
      const dito = [
        sceneSituation('jeito-pixel-grade', { ...s, caption: '' }),
        ...sceneReadout('jeito-pixel-grade', s).map((r) => r.value),
      ].join(' ')
      expect(dito).not.toMatch(/escap|repete|mais lisa|degrau|bloquinho/)
    }
  })
})

describe('a grade de pixels: o Zappy fala só da ideia', () => {
  test('as falas têm o prefixo da cena e cabem na voz do bloco', () => {
    for (const id of falas.keys()) expect(id.startsWith('jeito-pixel-grade-')).toBe(true)
    expect(falas.size).toBe(18)
    const slots = falasDaCena({
      instructions: 'Teste a grade.',
      activity: BLOCO_DA_GRADE,
      prediction: {
        context: SCENE_QUESTIONS['jeito-pixel-grade'].prediction.context,
        prompt: SCENE_QUESTIONS['jeito-pixel-grade'].prediction.prompt,
        choices: SCENE_QUESTIONS['jeito-pixel-grade'].prediction.choices,
      },
      checkpoint: SCENE_QUESTIONS['jeito-pixel-grade'].explain,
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
    const botoes = ['Pintar a asa', 'Balde de tinta', 'Abrir um buraco na borda', 'Tamanho do jogo']
    let citados = 0
    for (const [id, texto] of falas)
      for (const citado of texto.matchAll(/(?:[Cc]lique em| e em) ([^.?,:]+?)(?: e |[.?,:])/g)) {
        citados++
        expect(
          botoes.some((b) => citado[1]?.startsWith(b)),
          `${id}: "${citado[1]}"`,
        ).toBe(true)
      }
    expect(citados).toBeGreaterThan(15)
    for (const texto of falas.values())
      if (texto.includes('Ligue')) expect(texto).toContain('Ligue o Espelho lado a lado')
  })
  // Antes de um teste, a fala não conta o que ele mostra.
  const ANTES: [string, RegExp][] = [
    ['jeito-pixel-grade-start', /apareceu|também na|repete/i],
    ['jeito-pixel-grade-ask-espelho', /apareceu|também na|repete/i],
    ['jeito-pixel-grade-ask-fechada', /só dentro|ficou lá|lado de dentro/i],
    ['jeito-pixel-grade-ask-vaza', /escap|lado de fora/i],
    ['jeito-pixel-grade-ask-ampliada', /bloquinho|degraus|maior|lisa/i],
  ]
  test.each(ANTES)('%s não conta o resultado do próximo teste', (id, resultado) => {
    expect(falas.get(id)).toBeString()
    expect(falas.get(id)).not.toMatch(resultado)
  })
})

describe('a grade de pixels: a fala acompanha a ordem escolhida', () => {
  test('na ordem da aula', () => {
    expect(fala([])).toBe('jeito-pixel-grade-start')
    expect(fala([espelhoLigado])).toBe('jeito-pixel-grade-ask-espelho')
    expect(fala([espelhoLigado, pintarAsa])).toBe('jeito-pixel-grade-espelho-then-fechada')
    expect(fala([espelhoLigado, pintarAsa, baldeDeTinta])).toBe(
      'jeito-pixel-grade-fechada-then-vaza',
    )
    expect(fala([espelhoLigado, pintarAsa, baldeDeTinta, abrirBuraco])).toBe(
      'jeito-pixel-grade-ask-vaza',
    )
    expect(fala([espelhoLigado, pintarAsa, baldeDeTinta, abrirBuraco, baldeDeTinta])).toBe(
      'jeito-pixel-grade-vaza-then-ampliada',
    )
    expect(fala(scenePaths['jeito-pixel-grade'])).toBe('jeito-pixel-grade-complete')
  })
  test('começando por outro botão, a fala explica e volta ao primeiro que falta', () => {
    expect(fala([tamanhoDoJogo])).toBe('jeito-pixel-grade-ampliada-then-espelho')
    expect(fala([abrirBuraco, baldeDeTinta])).toBe('jeito-pixel-grade-vaza-then-espelho')
    expect(fala([pintarAsa])).toBe('jeito-pixel-grade-ask-espelho')
  })
})

describe('a grade de pixels: o caminho livre', () => {
  test.each([
    ['o caminho de fábrica', scenePaths['jeito-pixel-grade']],
    ['o caminho livre', CAMINHOS_LIVRES_JEITO['jeito-pixel-grade'] ?? []],
  ])('%s completa as quatro metas e fecha com jeito-pixel-grade-complete', (_nome, caminho) => {
    let sessao = initialExperiment(start)
    for (const a of caminho) sessao = stepExperiment(start, sessao, a).session
    for (const meta of sceneTargets(BLOCO_DA_GRADE))
      expect(sessao.state.evidence.discoveries).toContain(meta)
    expect(discoveryGuidance(BLOCO_DA_GRADE, sessao.state).id).toBe('jeito-pixel-grade-complete')
  })
})
