import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { PredictionQuiz } from '../src/components/prediction-quiz'
import { jeitoAparenciaQuizState } from '../src/components/quiz-jeito-aparencia-scene'
import { jeitoFolhaQuizState } from '../src/components/quiz-jeito-folha-scene'
import { jeitoPedraQuizState } from '../src/components/quiz-jeito-pedra-scene'
import { jeitoPedrasQuizState } from '../src/components/quiz-jeito-pedras-scene'
import { jeitoPixelQuizState } from '../src/components/quiz-jeito-pixel-scene'
import { jeitoPublicadaQuizState } from '../src/components/quiz-jeito-publicada-scene'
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
    expect(texto(render('jeito-caminho-aberto', true))).toContain(
      'continuou cinza por dentro, mas a linha do contorno não passa mais entre o ponto 6 e o ponto 1',
    )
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
