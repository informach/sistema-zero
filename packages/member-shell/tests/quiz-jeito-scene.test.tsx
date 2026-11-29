import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { PredictionQuiz } from '../src/components/prediction-quiz'
import { jeitoFolhaQuizState } from '../src/components/quiz-jeito-folha-scene'
import { jeitoPixelQuizState } from '../src/components/quiz-jeito-pixel-scene'
import { jeitoQuadrosQuizState } from '../src/components/quiz-jeito-quadros-scene'
import { JeitoQuizScene } from '../src/components/quiz-jeito-scene'
import type { QuizBlock } from '../src/lib/types'

/**
 * As cenas de previsão da Aula 6 de O Jogo do Meu Jeito reescrito (29/11/2026): as três rodam no
 * motor da experiência `jeito-folha-quadros`, antes e depois do teste.
 */
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const render = (scene: string, result: boolean) =>
  renderToStaticMarkup(<JeitoQuizScene scene={scene} result={result} />)
const contar = (html: string, marca: string) => html.split(marca).length - 1
const CENAS = ['jeito-folha-espremida', 'jeito-quadro-errado', 'jeito-caixa-da-nave']

describe('jeitoFolhaQuizState', () => {
  test('jeito-folha-espremida: antes, a imagem de antes; depois, a imagem simples', () => {
    expect(jeitoFolhaQuizState('jeito-folha-espremida', false).jeitoFolhaQuadros.imagem).toBe(
      'antiga',
    )
    const depois = jeitoFolhaQuizState('jeito-folha-espremida', true)
    expect(depois.jeitoFolhaQuadros.imagem).toBe('simples')
    expect(depois.evidence.discoveries).toContain('squashed-sheet')
  })
  test('jeito-quadro-errado: antes, o Quadro 32; depois, o 16', () => {
    expect(jeitoFolhaQuizState('jeito-quadro-errado', false).jeitoFolhaQuadros).toMatchObject({
      imagem: 'folha',
      quadro: 32,
    })
    expect(jeitoFolhaQuizState('jeito-quadro-errado', true).jeitoFolhaQuadros).toMatchObject({
      imagem: 'folha',
      quadro: 16,
    })
  })
  test('jeito-caixa-da-nave: a caixa à vista nos dois, com o desenho trocado depois', () => {
    expect(jeitoFolhaQuizState('jeito-caixa-da-nave', false).jeitoFolhaQuadros).toMatchObject({
      imagem: 'antiga',
      caixa: true,
    })
    const depois = jeitoFolhaQuizState('jeito-caixa-da-nave', true)
    expect(depois.jeitoFolhaQuadros).toMatchObject({ imagem: 'folha', quadro: 32, caixa: true })
    expect(depois.evidence.discoveries).toContain('box-stays')
  })
})

describe('JeitoQuizScene', () => {
  test('desenha o palco da folha de quadros com o motor', () => {
    expect(render('jeito-folha-espremida', false)).toContain('data-figure="nave"')
    expect(render('jeito-folha-espremida', true)).toContain('data-nave-espremida')
    expect(contar(render('jeito-quadro-errado', false), 'data-corte=')).toBe(2)
    expect(contar(render('jeito-quadro-errado', true), 'data-corte=')).toBe(8)
    for (const result of [false, true])
      expect(render('jeito-caixa-da-nave', result)).toContain('data-caixa="42x48"')
    expect(render('jeito-caixa-da-nave', true)).toContain('data-nave-do-quadro="1"')
  })

  test('cada cena tem a descrição para quem não vê o desenho, antes e depois do teste', () => {
    for (const scene of CENAS)
      for (const result of [false, true]) {
        const html = render(scene, result)
        expect(html).toContain(`data-jeito-quiz="${scene}"`)
        expect(html).toContain('aria-live="polite"')
        expect(html).toContain('role="img"')
        expect(html).toContain(result ? 'O que aconteceu' : 'Antes do teste')
        expect(texto(html)).not.toMatch(/\bIA\b|sprite|frame|hitbox/)
      }
    expect(texto(render('jeito-folha-espremida', true))).toContain('espremidas no tamanho de uma')
    expect(texto(render('jeito-quadro-errado', true))).toContain('só um pedaço da nave')
    expect(texto(render('jeito-caixa-da-nave', true))).toContain('continuou com 42 por 48')
    // Antes do teste, a descrição não conta o que vai acontecer.
    expect(texto(render('jeito-folha-espremida', false))).not.toMatch(/espremid/)
    expect(texto(render('jeito-quadro-errado', false))).not.toMatch(/pedaço/)
    expect(texto(render('jeito-caixa-da-nave', false))).not.toMatch(/continuou/)
  })

  test('cena desconhecida não desenha nada', () => {
    expect(render('jeito-inventada', true)).toBe('')
  })

  test('o quiz de previsão monta a cena do Meu Jeito pelo prefixo', () => {
    const content: QuizBlock = {
      kind: 'quiz',
      passingScore: 100,
      questions: [
        {
          id: 'espremida',
          predictionScene: 'jeito-folha-espremida',
          prompt: 'O que aparece no jogo?',
          choices: [
            { id: 'a', label: 'Uma nave só' },
            { id: 'b', label: 'As duas naves espremidas' },
          ],
        },
      ],
    }
    const html = renderToStaticMarkup(
      <PredictionQuiz blockId="quiz" content={content} quizState={null} />,
    )
    expect(html).toContain('data-jeito-quiz="jeito-folha-espremida"')
  })
})

/**
 * As cenas de previsão das Aulas 2 e 3 (29/11/2026): as da Aula 2 rodam no motor `jeito-pixel-grade`,
 * e as da Aula 3, no `jeito-quadros`.
 */
const CENAS_DA_ARTE = [
  'jeito-espelho',
  'jeito-balde-vaza',
  'jeito-ampliada',
  'jeito-quadros-iguais',
  'jeito-corpo-mexeu',
  'jeito-fps-dobro',
]

describe('jeitoPixelQuizState (Aula 2)', () => {
  test('jeito-espelho: antes, o espelho ligado e a grade vazia; depois, as duas asas', () => {
    expect(jeitoPixelQuizState('jeito-espelho', false).jeitoPixelGrade).toMatchObject({
      espelho: true,
      asa: { esquerda: false, direita: false },
    })
    const depois = jeitoPixelQuizState('jeito-espelho', true)
    expect(depois.jeitoPixelGrade.asa).toEqual({ esquerda: true, direita: true })
    expect(depois.evidence.discoveries).toContain('mirror-repeats')
  })
  test('jeito-balde-vaza: antes, o buraco sem tinta; depois, a tinta escapada', () => {
    expect(jeitoPixelQuizState('jeito-balde-vaza', false).jeitoPixelGrade).toMatchObject({
      buraco: true,
      tinta: 'nenhuma',
    })
    const depois = jeitoPixelQuizState('jeito-balde-vaza', true)
    expect(depois.jeitoPixelGrade.tinta).toBe('vazou')
    expect(depois.evidence.discoveries).toContain('fill-leaks')
  })
  test('jeito-ampliada: antes, o tamanho do desenho; depois, o do jogo', () => {
    expect(jeitoPixelQuizState('jeito-ampliada', false).jeitoPixelGrade.tamanho).toBe('desenho')
    const depois = jeitoPixelQuizState('jeito-ampliada', true)
    expect(depois.jeitoPixelGrade.tamanho).toBe('jogo')
    expect(depois.evidence.discoveries).toContain('bigger-not-sharper')
  })
})

describe('jeitoQuadrosQuizState (Aula 3)', () => {
  test('jeito-quadros-iguais: antes, parada; depois, tocando com os quadros iguais', () => {
    expect(jeitoQuadrosQuizState('jeito-quadros-iguais', false).jeitoQuadros).toMatchObject({
      quadro2: 'igual',
      tocando: false,
    })
    const depois = jeitoQuadrosQuizState('jeito-quadros-iguais', true)
    expect(depois.jeitoQuadros).toMatchObject({ quadro2: 'igual', tocando: true })
    expect(depois.evidence.discoveries).toContain('same-frames-still')
  })
  test('jeito-corpo-mexeu: a nave inteira para o lado, parada e depois tocando', () => {
    expect(jeitoQuadrosQuizState('jeito-corpo-mexeu', false).jeitoQuadros).toMatchObject({
      quadro2: 'corpo',
      tocando: false,
    })
    const depois = jeitoQuadrosQuizState('jeito-corpo-mexeu', true)
    expect(depois.jeitoQuadros.tocando).toBe(true)
    expect(depois.evidence.discoveries).toContain('body-moved-shakes')
  })
  test('jeito-fps-dobro: o fogo tocando a 8 e depois a 16', () => {
    expect(jeitoQuadrosQuizState('jeito-fps-dobro', false).jeitoQuadros).toMatchObject({
      quadro2: 'fogo',
      tocando: true,
      fps: 8,
    })
    const depois = jeitoQuadrosQuizState('jeito-fps-dobro', true)
    expect(depois.jeitoQuadros.fps).toBe(16)
    expect(depois.evidence.discoveries).toContain('fps-speed')
  })
})

describe('JeitoQuizScene das Aulas 2 e 3', () => {
  test('desenha o palco de cada aula com o motor', () => {
    expect(contar(render('jeito-espelho', false), 'data-casa-pintada=')).toBe(0)
    expect(contar(render('jeito-espelho', true), 'data-lado="direita"')).toBe(3)
    expect(render('jeito-balde-vaza', false)).toContain('data-casas-com-tinta="0"')
    expect(render('jeito-balde-vaza', true)).toContain('data-casas-com-tinta="73"')
    expect(render('jeito-ampliada', false)).toContain('data-nave-no-tamanho="32x32"')
    expect(render('jeito-ampliada', true)).toContain('data-nave-no-tamanho="56x64"')
    expect(render('jeito-quadros-iguais', false)).toContain('data-previa="parada"')
    expect(render('jeito-quadros-iguais', true)).toContain('data-previa="tocando"')
    expect(render('jeito-corpo-mexeu', true)).toContain('data-deslize="2"')
    expect(render('jeito-fps-dobro', false)).toContain('data-fps="8"')
    expect(render('jeito-fps-dobro', true)).toContain('data-fps="16"')
  })

  test('cada cena tem a descrição para quem não vê o desenho, antes e depois do teste', () => {
    for (const scene of CENAS_DA_ARTE)
      for (const result of [false, true]) {
        const html = render(scene, result)
        expect(html).toContain(`data-jeito-quiz="${scene}"`)
        expect(html).toContain('aria-live="polite"')
        expect(html).toContain('role="img"')
        expect(html).toContain(result ? 'O que aconteceu' : 'Antes do teste')
        expect(texto(html)).not.toMatch(/\bIA\b|sprite|frame|hitbox/)
      }
    expect(texto(render('jeito-espelho', true))).toContain('também na asa direita')
    expect(texto(render('jeito-balde-vaza', true))).toContain('escapou pelo buraco')
    expect(texto(render('jeito-ampliada', true))).toContain('sem ficar mais lisa')
    expect(texto(render('jeito-quadros-iguais', true))).toContain('a nave ficou parada')
    expect(texto(render('jeito-corpo-mexeu', true))).toContain('pareceu tremer')
    expect(texto(render('jeito-fps-dobro', true))).toContain('duas vezes mais rápido')
    // Antes do teste, a descrição não conta o que vai acontecer.
    expect(texto(render('jeito-espelho', false))).not.toMatch(/direita/)
    expect(texto(render('jeito-balde-vaza', false))).not.toMatch(/escap|lado de fora/)
    expect(texto(render('jeito-ampliada', false))).not.toMatch(/bloquinho|degraus|lisa/)
    expect(texto(render('jeito-quadros-iguais', false))).not.toMatch(/ficou parada|movimento/)
    expect(texto(render('jeito-corpo-mexeu', false))).not.toMatch(/trem|pulou/)
    expect(texto(render('jeito-fps-dobro', false))).not.toMatch(/mais rápido/)
  })
})
