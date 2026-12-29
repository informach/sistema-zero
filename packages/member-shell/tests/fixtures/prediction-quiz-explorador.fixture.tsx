import { afterAll, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  CENA_VIVA_PREVISAO_CENARIOS,
  CENA_VIVA_PREVISAO_PERSONAGENS,
  type CenaVivaPredictionStage,
} from '@sistemazero/core/learning'
import { cenaReadyArt } from '@sistemazero/studio/cena-viva-arte'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { figuraDaAlternativa, resultadoEmMovimento } from '../../src/lib/figura-da-alternativa'
import { PERGUNTAS_DESENHADAS, urlDaResposta } from '../../src/lib/figuras-cena-viva'
import { LAMPADA_APAGADA } from '../../src/lib/luz-apagada'
import type { QuizBlock } from '../../src/lib/types'

// ! A suíte do member-shell roda num processo só: o happy-dom ligado aqui troca `fetch`,
// `Request`, `Response` e `Headers` de TODOS os arquivos seguintes (as rotas do BFF passavam a ver
// a origem errada e respondiam 200/503 no lugar de 403/409). Quem liga, desliga no fim.
const ligouOHappyDom = typeof document === 'undefined'
if (ligouOHappyDom) GlobalRegistrator.register()
afterAll(async () => {
  if (ligouOHappyDom) await GlobalRegistrator.unregister()
})
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { PredictionQuiz } = await import('../../src/components/prediction-quiz')
const { LessonPlayerProvider } = await import('../../src/components/lesson-player-context')
const { LessonPreviewProvider } = await import('../../src/components/lesson-preview-context')
const { PecasDoKids } = await import('@sistemazero/ui/kids')
const { VozDoZappyNaPlataforma } = await import('../../src/components/voz-zappy-plataforma')
const { CenaVivaQuizScene, descricaoDoPalco, palcoDaPrevisaoDataUrl } = await import(
  '../../src/components/quiz-cena-viva-scene'
)

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LessonPreviewContextValue } from '../../src/components/lesson-preview-context'

/**
 * A previsão da aula: a Cena Viva como cena do bloco (o palco parado que o autor montou) e a tela do
 * Kids (`previsao-do-kids.tsx`), com as peças do design system. Fora do Kids fica a tela de sempre.
 */
const PALCO: CenaVivaPredictionStage = {
  cenario: 'praia',
  elenco: [
    { quem: 'gato', coluna: 1, linha: 2 },
    { quem: 'estrela', coluna: 5, linha: 2 },
  ],
  estrelas: 0,
}

const FIGURA = 'https://exemplo.test/gato-3-casas.png'

/** O conteúdo com o gabarito (a prévia corrige no navegador). */
const QUIZ = {
  kind: 'quiz',
  passingScore: 100,
  questions: [
    {
      id: 'repetir',
      predictionScene: 'cena-viva',
      predictionStage: PALCO,
      prompt: 'Antes de rodar: o que o gato vai fazer?',
      choices: [
        { id: 'a', label: 'Anda 1 casa' },
        { id: 'b', label: `![O gato três casas adiante](${FIGURA}) Anda 3 casas` },
        { id: 'c', label: 'Pula 3 vezes' },
      ],
      correctChoiceIds: ['b'],
      explanation: 'O Repetir fez o gato andar 3 casas.',
    },
  ],
} as unknown as QuizBlock

function comFaixa(band: AgeBand | null, filho: ReactNode, noKids = band !== null) {
  const tela = (
    <VozDoZappyNaPlataforma ativa>
      <LessonPlayerProvider
        value={{
          lessonId: 'aula',
          courseSlug: 'curso',
          viewerId: null,
          viewerWatermark: null,
          initialPositionSeconds: null,
          creatorBand: band,
        }}
      >
        {filho}
      </LessonPlayerProvider>
    </VozDoZappyNaPlataforma>
  )
  return noKids ? <PecasDoKids>{tela}</PecasDoKids> : tela
}

const estatico = (band: AgeBand | null, noKids?: boolean) =>
  renderToStaticMarkup(
    comFaixa(band, <PredictionQuiz blockId="previsao" content={QUIZ} quizState={null} />, noKids),
  )

describe('a Cena Viva no bloco de previsão', () => {
  test('as figuras e os cenários da régua do core existem nas artes prontas do Estúdio', () => {
    for (const quem of CENA_VIVA_PREVISAO_PERSONAGENS)
      expect(cenaReadyArt(`pronta:${quem}`)?.kind).toBe('character')
    for (const cenario of CENA_VIVA_PREVISAO_CENARIOS)
      expect(cenaReadyArt(`pronta:${cenario}`)?.kind).toBe('scene')
  })

  test('o palco parado põe cada figura no centro da casa, como o palco 2D do Estúdio', () => {
    const svg = decodeURIComponent(palcoDaPrevisaoDataUrl(PALCO).split(',')[1] ?? '')
    expect(svg).toContain('viewBox="0 0 1180 600"')
    // Gato na coluna 1, linha 2: x = 60 + 176 + 88, y = 40 + 260 + 65.
    expect(svg).toContain('translate(324 365)')
    // Estrela na coluna 5, linha 2.
    expect(svg).toContain('translate(1028 365)')
    expect(svg).toContain('stroke-dasharray="6 8"')
    expect(descricaoDoPalco(PALCO)).toBe(
      'O palco da Cena Viva parado na praia: o gato na coluna 2, linha 3; a estrela na coluna 6, linha 3. Estrelas: nenhuma.',
    )
  })

  test('a cena mostra o mesmo palco antes e depois, com o placar quando a pergunta usa', () => {
    for (const result of [false, true]) {
      const html = renderToStaticMarkup(<CenaVivaQuizScene stage={PALCO} result={result} />)
      expect(html).toContain('data-sz-cena-viva-previsao')
      expect(html).toContain(`alt="${descricaoDoPalco(PALCO)}"`)
      expect(html).toContain('data-sz-cena-viva-estrelas="0"')
    }
    const semPlacar = renderToStaticMarkup(
      <CenaVivaQuizScene stage={{ cenario: 'noite', elenco: PALCO.elenco }} result={false} />,
    )
    expect(semPlacar).not.toContain('data-sz-cena-viva-estrelas')
  })

  test('palco ausente ou torto não derruba a aula', () => {
    const html = renderToStaticMarkup(<CenaVivaQuizScene stage={undefined} result={false} />)
    expect(html).not.toContain('<img')
    expect(html).toContain('Observe a situação')
  })

  test('o quiz de previsão monta o palco da Cena Viva em qualquer faixa', () => {
    for (const band of [null, 'explorador', 'construtor'] as const) {
      const html = estatico(band)
      expect(html).toContain('data-sz-cena-viva-previsao')
      expect(html).toContain('Antes de rodar')
      // Nunca o jardim, que é a cena de fábrica do roteamento.
      expect(html).not.toContain('data-fundo="jardim"')
    }
  })
})

describe('a figura da alternativa', () => {
  test('a primeira imagem vira a figura e o resto, o texto', () => {
    expect(figuraDaAlternativa(`![O gato](${FIGURA}) Anda 3 casas`)).toEqual({
      figura: { src: FIGURA, alt: 'O gato' },
      texto: 'Anda 3 casas',
    })
    expect(figuraDaAlternativa('Anda 1 casa')).toEqual({ figura: null, texto: 'Anda 1 casa' })
    expect(figuraDaAlternativa('![x](javascript:alert(1)) Oi').figura).toBeNull()
  })
})

describe('a previsão no Kids', () => {
  test('cartões grandes com figura, a pergunta no balão com o Ouvir e a instrução', () => {
    const html = estatico('explorador')
    expect(html).toContain('data-sz-previsao')
    expect(html).toContain('kz-escolhas--foto')
    expect(html).toContain('Sua previsão')
    expect(html).toContain('kz-ouvir')
    expect(html).toContain(`src="${FIGURA}"`)
    expect(html).toContain('alt="O gato três casas adiante"')
    expect(html.split('data-figura="true"').length - 1).toBe(1)
    // A imagem vira a figura de cima e não aparece de novo dentro do texto da alternativa.
    expect(html.split(`src="${FIGURA}"`).length - 1).toBe(1)
  })

  test('sem figura, as alternativas são uma lista com a letra', () => {
    const semFigura = {
      ...QUIZ,
      questions: QUIZ.questions.map((q) => ({
        ...q,
        choices: q.choices.map((c) => ({ ...c, label: `Resposta ${c.id}` })),
      })),
    }
    const html = renderToStaticMarkup(
      comFaixa(
        'construtor',
        <PredictionQuiz blockId="previsao" content={semFigura} quizState={null} />,
      ),
    )
    expect(html).not.toContain('kz-escolhas--foto')
    expect(html.split('kz-letra').length - 1).toBe(3)
  })

  test.each([
    null,
    'explorador',
    'realizador',
  ] as const)('fora do Kids (%s), a de sempre', (band) => {
    const html = estatico(band, false)
    expect(html).not.toContain('data-sz-previsao')
    expect(html).not.toContain('kz-')
    expect(html).not.toContain('Sua previsão')
    expect(html).toContain('sz-garden-quiz-layout')
    expect(html).toContain('sz-fala-balao')
    // A alternativa continua com a imagem dentro do texto, como sempre.
    expect(html).not.toContain('data-figura')
  })

  async function responder(band: AgeBand, escolha: number, content = QUIZ, noKids = true) {
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    const rehearsal: LessonPreviewContextValue = {
      answers: {},
      hintsUsed: {},
      results: {},
      workspaces: {},
      onWorkspaceChange() {},
      onProjectCheck: async () => '',
      onAttempt: async () => {
        throw Error('Não usado')
      },
      onQuiz: async () => {},
      onChange() {},
    }
    await act(async () =>
      root.render(
        comFaixa(
          band,
          <LessonPreviewProvider value={rehearsal}>
            <PredictionQuiz blockId="previsao" content={content} quizState={null} />
          </LessonPreviewProvider>,
          noKids,
        ),
      ),
    )
    await act(async () =>
      host.querySelectorAll<HTMLButtonElement>('[role="radio"]')[escolha]?.click(),
    )
    const ver = [...host.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Ver o que acontece',
    )
    if (!ver || ver.disabled) throw new Error('O botão de conferir a previsão não está disponível')
    await act(async () => ver.click())
    // No Kids a resposta sai do bloco e vai para o pé da aula.
    const retorno = noKids
      ? document.querySelector('.kz-aula-resposta > [role="status"]')
      : host.querySelector('.sz-garden-quiz-feedback[role="status"]')
    const resultado = {
      texto: retorno?.textContent?.replace(/\s+/g, ' ') ?? '',
      tipo: retorno?.getAttribute('data-resposta') ?? null,
      tudo: host.textContent?.replace(/\s+/g, ' ') ?? '',
      pares: [...host.querySelectorAll('dl > div')].map((par) =>
        [...par.children].map((parte) => parte.textContent?.trim()).join(' = '),
      ),
      escolhidas: host.querySelectorAll('[role="radio"][aria-checked="true"]').length,
      depois: host.querySelector('[data-sz-cena-viva-depois]')?.getAttribute('src') ?? null,
      titulo: host.textContent?.includes('Depois de rodar') ?? false,
    }
    await act(async () => root.unmount())
    host.remove()
    return resultado
  }

  test('o retorno diz "Você achou… / Aconteceu…" e a correção é a de sempre', async () => {
    const errou = await responder('explorador', 0)
    expect(errou.tipo).toBe('quase')
    expect(errou.texto).toContain('Aconteceu outra coisa. Compare.')
    expect(errou.pares).toEqual(['Você achou = A · Anda 1 casa', 'Aconteceu = B · Anda 3 casas'])
    expect(errou.tudo).toContain('você descobre o que o bloco faz')
    expect(errou.escolhidas).toBe(1)

    const acertou = await responder('explorador', 1)
    expect(acertou.tipo).toBe('certa')
    expect(acertou.texto).toContain('Isso! Você previu certo.')
    expect(acertou.texto).toContain('O Repetir fez o gato andar 3 casas.')
    expect(acertou.tudo).not.toContain('Errar a previsão')
    expect(acertou.pares).toEqual(['Você achou = B · Anda 3 casas', 'Aconteceu = B · Anda 3 casas'])
  })

  test('com as figuras da casa, a resposta certa aparece rodando, e só depois', async () => {
    const desenhada = PERGUNTAS_DESENHADAS[0]!
    const base = (QUIZ as unknown as { questions: Record<string, unknown>[] }).questions[0]!
    const ilustrado = {
      ...QUIZ,
      questions: [
        {
          ...base,
          choices: desenhada.respostas.map((r) => ({
            id: r.id,
            label: `![${r.texto}](${urlDaResposta(desenhada.id, r.id)})`,
          })),
          correctChoiceIds: [desenhada.certa],
        },
      ],
    } as unknown as QuizBlock
    const antes = renderToStaticMarkup(
      comFaixa(
        'explorador',
        <PredictionQuiz blockId="previsao" content={ilustrado} quizState={null} />,
      ),
    )
    expect(antes).not.toContain('-roda-')
    expect(antes.split('data-figura="true"').length - 1).toBe(desenhada.respostas.length)
    for (const escolha of [0, 1]) {
      const { depois, titulo } = await responder('explorador', escolha, ilustrado)
      expect(depois).toBe(
        `/api/lesson-visuals/previsao-cena-viva-${desenhada.id}-${desenhada.certa}-roda-v1.svg`,
      )
      expect(titulo).toBe(true)
    }
    // Uma imagem do autor não tem o par em movimento: o palco parado continua.
    expect((await responder('explorador', 1)).depois).toBeNull()
  })

  test('a figura em movimento que não vem devolve o palco parado', async () => {
    let falhas = 0
    const host = document.createElement('div')
    const root = createRoot(host)
    await act(async () =>
      root.render(
        <CenaVivaQuizScene
          stage={{ cenario: 'noite', elenco: [{ quem: 'robo', coluna: 1, linha: 2 }] }}
          result
          depois={{ src: '/api/lesson-visuals/previsao-cena-viva-x-roda-v1.svg', alt: 'x' }}
          onSemFigura={() => falhas++}
        />,
      ),
    )
    await act(async () => host.querySelector('img')?.dispatchEvent(new Event('error')))
    expect(falhas).toBeGreaterThan(0)
    await act(async () => root.unmount())
    // O programa e a figura que já se mexe não têm par.
    for (const nome of ['foguete-programa', 'foguete-parado-roda'])
      expect(
        resultadoEmMovimento(`![x](/api/lesson-visuals/previsao-cena-viva-${nome}-v1.svg)`),
      ).toBeNull()
  })

  test('com a luz apagada, o palco escurece e a lâmpada aparece apagada', () => {
    const palco: CenaVivaPredictionStage = {
      cenario: 'noite',
      elenco: [
        { quem: 'lampada', coluna: 1, linha: 2 },
        { quem: 'foguete', coluna: 4, linha: 3 },
      ],
    }
    const escuro = { ...palco, escuro: true as const }
    const desenho = decodeURIComponent(palcoDaPrevisaoDataUrl(escuro))
    expect(desenho.split(LAMPADA_APAGADA).length - 1).toBe(1)
    expect(decodeURIComponent(palcoDaPrevisaoDataUrl(palco))).not.toContain(LAMPADA_APAGADA)
    expect(descricaoDoPalco(escuro)).toContain('A luz está apagada.')
    expect(descricaoDoPalco(palco)).not.toContain('apagada')
  })

  test('fora do Kids o retorno é o de antes', async () => {
    const errou = await responder('realizador', 0, QUIZ, false)
    expect(errou.tipo).toBeNull()
    expect(errou.texto).toContain('Vamos comparar com o resultado.')
    expect(errou.tudo).not.toContain('Você achou')
  })
})
