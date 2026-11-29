import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { PredictionQuiz } from '../src/components/prediction-quiz'
import { jeitoAparenciaQuizState } from '../src/components/quiz-jeito-aparencia-scene'
import { jeitoFolhaQuizState } from '../src/components/quiz-jeito-folha-scene'
import { jeitoPedrasQuizState } from '../src/components/quiz-jeito-pedras-scene'
import { jeitoPublicadaQuizState } from '../src/components/quiz-jeito-publicada-scene'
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

// ⭐ As cenas de previsão das Aulas 1 e 8 (29/11/2026): os motores `jeito-aparencia-regra` e
// `jeito-versao-publicada`, antes e depois do teste.
const CENAS_1_E_8 = [
  'jeito-troca-nave',
  'jeito-troca-titulo',
  'jeito-meta-menor',
  'jeito-publicada-antiga',
  'jeito-republicar',
  'jeito-reinicio',
]

describe('as previsões da Aula 1 (a aparência e a regra)', () => {
  test('jeito-troca-nave: a Arraia no lugar da Falcão, a mesma caixa, a pedra bate', () => {
    const antes = jeitoAparenciaQuizState('jeito-troca-nave', false).jeitoAparenciaRegra
    expect(antes).toMatchObject({ nave: 'falcao', tela: 'jogando', caixa: true, vidas: 3 })
    const depois = jeitoAparenciaQuizState('jeito-troca-nave', true)
    expect(depois.jeitoAparenciaRegra).toMatchObject({ nave: 'arraia', caixa: true, vidas: 2 })
    expect(depois.evidence.discoveries).toContain('same-box')
    for (const result of [false, true])
      expect(render('jeito-troca-nave', result)).toContain('data-caixa="42x48"')
    expect(render('jeito-troca-nave', true)).toContain('data-batida')
  })
  test('jeito-troca-titulo: o título novo na abertura e nenhum título na partida', () => {
    expect(render('jeito-troca-titulo', false)).toContain('data-titulo="ROTA DO MEU JEITO"')
    const depois = render('jeito-troca-titulo', true)
    expect(depois).toContain('data-tela="jogando"')
    expect(depois).not.toContain('data-titulo=')
    expect(jeitoAparenciaQuizState('jeito-troca-titulo', true).evidence.discoveries).toContain(
      'title-only-screen',
    )
  })
  test('jeito-meta-menor: com a meta 5, o quinto acerto traz a vitória', () => {
    expect(jeitoAparenciaQuizState('jeito-meta-menor', false).jeitoAparenciaRegra).toMatchObject({
      meta: 5,
      acertos: 4,
      tela: 'jogando',
    })
    const depois = jeitoAparenciaQuizState('jeito-meta-menor', true)
    expect(depois.jeitoAparenciaRegra).toMatchObject({ acertos: 5, tela: 'vitoria' })
    expect(depois.evidence.discoveries).toContain('rule-changes-game')
    expect(render('jeito-meta-menor', true)).toContain('data-painel="vitoria"')
  })
})

describe('as previsões da Aula 8 (a versão publicada)', () => {
  test('jeito-publicada-antiga: a frase muda no projeto e o Mural fica com a antiga', () => {
    expect(
      jeitoPublicadaQuizState('jeito-publicada-antiga', false).jeitoVersaoPublicada,
    ).toMatchObject({ frase: 'Boa viagem, comandante!', mural: 'Boa viagem, comandante!' })
    const depois = jeitoPublicadaQuizState('jeito-publicada-antiga', true)
    expect(depois.jeitoVersaoPublicada).toMatchObject({
      frase: 'Voei com a minha nave do meu jeito!',
      mural: 'Boa viagem, comandante!',
    })
    expect(depois.evidence.discoveries).toContain('change-not-published')
    expect(render('jeito-publicada-antiga', true)).toContain('data-mural-diferente="true"')
  })
  test('jeito-republicar: publicar de novo troca a cópia do Mural', () => {
    expect(jeitoPublicadaQuizState('jeito-republicar', false).jeitoVersaoPublicada.versao).toBe(1)
    const depois = jeitoPublicadaQuizState('jeito-republicar', true)
    expect(depois.jeitoVersaoPublicada).toMatchObject({
      mural: 'Voei com a minha nave do meu jeito!',
      versao: 2,
    })
    expect(render('jeito-republicar', true)).toContain('data-atualizado')
  })
  test('jeito-reinicio: o Enter na vitória volta à abertura com zero acertos e três vidas', () => {
    expect(jeitoPublicadaQuizState('jeito-reinicio', false).jeitoVersaoPublicada).toMatchObject({
      tela: 'vitoria',
      acertos: 20,
    })
    const depois = jeitoPublicadaQuizState('jeito-reinicio', true)
    expect(depois.jeitoVersaoPublicada).toMatchObject({ tela: 'inicio', acertos: 0, vidas: 3 })
    expect(depois.evidence.discoveries).toContain('full-test-path')
  })
  test('cada cena tem a descrição, antes e depois do teste, sem contar o resultado antes', () => {
    for (const scene of CENAS_1_E_8)
      for (const result of [false, true]) {
        const html = render(scene, result)
        expect(html).toContain(`data-jeito-quiz="${scene}"`)
        expect(html).toContain('aria-live="polite"')
        expect(html).toContain('role="img"')
        expect(html).toContain(result ? 'O que aconteceu' : 'Antes do teste')
        expect(texto(html)).not.toMatch(/\bIA\b|sprite|frame|hitbox/)
      }
    expect(texto(render('jeito-troca-nave', false))).not.toMatch(/bateu/)
    expect(texto(render('jeito-troca-titulo', false))).not.toMatch(/não aparece/)
    expect(texto(render('jeito-meta-menor', false))).not.toMatch(/vitória apareceu/)
    expect(texto(render('jeito-publicada-antiga', false))).not.toMatch(/continuou/)
    expect(texto(render('jeito-republicar', false))).not.toMatch(/trocou/)
    expect(texto(render('jeito-reinicio', false))).not.toMatch(/recomeçou/)
  })
})

/**
 * As cenas de previsão da Aula 7 (29/11/2026): as três rodam no motor da experiência
 * `jeito-pedras-animadas`, antes e depois do teste.
 */
const CENAS_DAS_PEDRAS = ['jeito-relogio-lento', 'jeito-sem-animar', 'jeito-caixa-da-pedra']

describe('jeitoPedrasQuizState', () => {
  test('jeito-relogio-lento: antes, 4 pedras com 1,5 s; depois, 2 com 3 s e o mesmo giro', () => {
    const antes = jeitoPedrasQuizState('jeito-relogio-lento', false).jeitoPedrasAnimadas
    expect(antes).toMatchObject({ nascer: 1.5, qps: 8 })
    expect(antes.pedras).toHaveLength(4)
    const depois = jeitoPedrasQuizState('jeito-relogio-lento', true)
    expect(depois.jeitoPedrasAnimadas).toMatchObject({ nascer: 3, qps: 8 })
    expect(depois.jeitoPedrasAnimadas.pedras).toHaveLength(2)
    expect(depois.jeitoPedrasAnimadas.pedras.every((p) => p.animada)).toBe(true)
    expect(depois.evidence.discoveries).toContain('spawn-clock-count')
  })
  test('jeito-sem-animar: antes, as pedras animadas; depois, as novas sem a animação', () => {
    const antes = jeitoPedrasQuizState('jeito-sem-animar', false).jeitoPedrasAnimadas
    expect(antes.pedras.every((p) => p.animada)).toBe(true)
    const depois = jeitoPedrasQuizState('jeito-sem-animar', true)
    expect(depois.jeitoPedrasAnimadas.pedras.some((p) => p.animada)).toBe(false)
    expect(depois.evidence.discoveries).toContain('each-rock-animated')
  })
  test('jeito-caixa-da-pedra: a caixa à vista nos dois, a medida antes e a de 100% depois', () => {
    expect(jeitoPedrasQuizState('jeito-caixa-da-pedra', false).jeitoPedrasAnimadas).toMatchObject({
      mostrarCaixa: true,
      caixa: 'medida',
    })
    const depois = jeitoPedrasQuizState('jeito-caixa-da-pedra', true)
    expect(depois.jeitoPedrasAnimadas).toMatchObject({ mostrarCaixa: true, caixa: 'cheia' })
    expect(depois.evidence.discoveries).toContain('box-full')
  })
})

describe('JeitoQuizScene: as pedras animadas', () => {
  test('desenha o palco das pedras com o motor', () => {
    expect(contar(render('jeito-relogio-lento', false), 'data-pedra=')).toBe(4)
    expect(contar(render('jeito-relogio-lento', true), 'data-pedra=')).toBe(2)
    expect(contar(render('jeito-relogio-lento', true), 'data-pedra-animada=')).toBe(2)
    expect(contar(render('jeito-sem-animar', false), 'data-pedra-espremida')).toBe(0)
    expect(contar(render('jeito-sem-animar', true), 'data-pedra-espremida')).toBe(4)
    expect(render('jeito-caixa-da-pedra', false)).toContain('data-tiro-na-borda="passou"')
    expect(render('jeito-caixa-da-pedra', false)).toContain('data-caixa="37x46"')
    expect(render('jeito-caixa-da-pedra', true)).toContain('data-tiro-na-borda="acertou"')
    expect(render('jeito-caixa-da-pedra', true)).toContain('data-caixa="48x48"')
  })

  test('cada cena tem a descrição para quem não vê o desenho, antes e depois do teste', () => {
    for (const scene of CENAS_DAS_PEDRAS)
      for (const result of [false, true]) {
        const html = render(scene, result)
        expect(html).toContain(`data-jeito-quiz="${scene}"`)
        expect(html).toContain('aria-live="polite"')
        expect(html).toContain('role="img"')
        expect(html).toContain(result ? 'O que aconteceu' : 'Antes do teste')
        expect(texto(html)).not.toMatch(/\bIA\b|sprite|frame|hitbox/)
      }
    expect(texto(render('jeito-relogio-lento', true))).toContain('nasceram só 2 pedras')
    expect(texto(render('jeito-sem-animar', true))).toContain('espremidos')
    expect(texto(render('jeito-caixa-da-pedra', true))).toContain('o tiro na borda acertou')
    // Antes do teste, a descrição não conta o que vai acontecer.
    expect(texto(render('jeito-relogio-lento', false))).not.toMatch(/só 2|mesmo giro|continuou/)
    expect(texto(render('jeito-sem-animar', false))).not.toMatch(/espremid/)
    expect(texto(render('jeito-caixa-da-pedra', false))).not.toMatch(/acertou/)
  })
})
