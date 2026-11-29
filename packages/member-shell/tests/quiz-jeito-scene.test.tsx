import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { PredictionQuiz } from '../src/components/prediction-quiz'
import { jeitoFolhaQuizState } from '../src/components/quiz-jeito-folha-scene'
import { jeitoPedraQuizState } from '../src/components/quiz-jeito-pedra-scene'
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
 * As cenas de previsão das Aulas 4 e 5 (a pedra de vetor e as camadas da pedra), rodadas nos motores
 * `jeito-vetor-formas` e `jeito-camadas`.
 */
const CENAS_DA_PEDRA = [
  'jeito-caminho-aberto',
  'jeito-sem-contorno',
  'jeito-vetor-ampliado',
  'jeito-chama-na-frente',
  'jeito-so-pontas',
  'jeito-pedra-pula',
] as const
/** O texto depois do rótulo "Antes do teste" (a descrição, sem o palco). */
const antesDoTeste = (scene: string) => texto(render(scene, false)).split('Antes do teste')[1] ?? ''

describe('jeitoPedraQuizState', () => {
  test('a pedra de vetor: o caminho aberto, o Sem cor e a pedra ampliada', () => {
    expect(jeitoPedraQuizState('jeito-caminho-aberto', false).jeitoVetorFormas.aberto).toBe(false)
    const aberta = jeitoPedraQuizState('jeito-caminho-aberto', true)
    expect(aberta.jeitoVetorFormas).toMatchObject({ aberto: true, preenchimento: 'cinza' })
    expect(aberta.evidence.discoveries).toContain('open-no-fill')
    expect(jeitoPedraQuizState('jeito-sem-contorno', false).jeitoVetorFormas.contorno).toBe(
      'escuro',
    )
    expect(jeitoPedraQuizState('jeito-sem-contorno', true).jeitoVetorFormas).toMatchObject({
      contorno: 'sem-cor',
      preenchimento: 'cinza',
    })
    expect(jeitoPedraQuizState('jeito-vetor-ampliado', false).jeitoVetorFormas.tamanho).toBe(64)
    const grande = jeitoPedraQuizState('jeito-vetor-ampliado', true)
    expect(grande.jeitoVetorFormas.tamanho).toBe(192)
    expect(grande.evidence.discoveries).toContain('vector-scales-smooth')
  })
  test('as camadas: a chama na frente e o quadro 2 com os detalhes ou a pedra inteira', () => {
    expect(jeitoPedraQuizState('jeito-chama-na-frente', false).jeitoCamadas.ordem.at(-1)).toBe(
      'chama',
    )
    expect(jeitoPedraQuizState('jeito-chama-na-frente', true).jeitoCamadas.ordem[0]).toBe('chama')
    for (const [scene, mudanca, meta] of [
      ['jeito-so-pontas', 'detalhes', 'details-flicker'],
      ['jeito-pedra-pula', 'inteira', 'whole-jumps'],
    ] as const) {
      const antes = jeitoPedraQuizState(scene, false).jeitoCamadas
      expect(antes).toMatchObject({ quadro2: mudanca, previa: false })
      expect(antes.ordem.at(-1)).toBe('chama')
      const depois = jeitoPedraQuizState(scene, true)
      expect(depois.jeitoCamadas).toMatchObject({ quadro2: mudanca, previa: true })
      expect(depois.evidence.discoveries).toContain(meta)
    }
  })
})

describe('JeitoQuizScene das Aulas 4 e 5', () => {
  test('desenha o palco da pedra de vetor ou o das camadas com o motor', () => {
    expect(render('jeito-caminho-aberto', false)).toContain('data-caminho="fechado"')
    expect(render('jeito-caminho-aberto', true)).toContain('data-caminho="aberto"')
    expect(render('jeito-sem-contorno', true)).toContain('data-contorno="sem-cor"')
    expect(render('jeito-vetor-ampliado', true)).toContain('data-tamanho="192"')
    expect(render('jeito-chama-na-frente', false)).toContain(
      'data-camadas-ordem="crateras,pedra,chama"',
    )
    expect(render('jeito-chama-na-frente', true)).toContain(
      'data-camadas-ordem="chama,crateras,pedra"',
    )
    expect(render('jeito-so-pontas', false)).toContain('data-previa="parada"')
    expect(render('jeito-so-pontas', true)).toContain('data-previa="tocando"')
    expect(render('jeito-pedra-pula', true)).toContain('data-quadro2="inteira"')
  })

  test('cada cena tem a descrição para quem não vê o desenho, antes e depois do teste', () => {
    for (const scene of CENAS_DA_PEDRA)
      for (const result of [false, true]) {
        const html = render(scene, result)
        expect(html).toContain(`data-jeito-quiz="${scene}"`)
        expect(html).toContain('aria-live="polite"')
        expect(html).toContain('role="img"')
        expect(html).toContain(result ? 'O que aconteceu' : 'Antes do teste')
        expect(texto(html)).not.toMatch(/\bIA\b|sprite|frame|hitbox/)
      }
    expect(texto(render('jeito-caminho-aberto', true))).toContain('ficou só a linha do contorno')
    expect(texto(render('jeito-sem-contorno', true))).toContain('sem a linha escura da borda')
    expect(texto(render('jeito-vetor-ampliado', true))).toContain('continuou lisinha')
    expect(texto(render('jeito-chama-na-frente', true))).toContain('apareceu na frente da pedra')
    expect(texto(render('jeito-so-pontas', true))).toContain('parece viva')
    expect(texto(render('jeito-pedra-pula', true))).toContain('pulou para cima e para baixo')
    // Antes do teste, a descrição não conta o que vai acontecer.
    expect(antesDoTeste('jeito-caminho-aberto')).not.toMatch(/sumiu|só a linha/)
    expect(antesDoTeste('jeito-sem-contorno')).not.toMatch(/continuou/)
    expect(antesDoTeste('jeito-vetor-ampliado')).not.toMatch(/lis/)
    expect(antesDoTeste('jeito-chama-na-frente')).not.toMatch(/apareceu/)
    expect(antesDoTeste('jeito-so-pontas')).not.toMatch(/viva/)
    expect(antesDoTeste('jeito-pedra-pula')).not.toMatch(/pulou/)
  })
})
