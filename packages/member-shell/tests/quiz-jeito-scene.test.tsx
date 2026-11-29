import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { PredictionQuiz } from '../src/components/prediction-quiz'
import { jeitoFolhaQuizState } from '../src/components/quiz-jeito-folha-scene'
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
