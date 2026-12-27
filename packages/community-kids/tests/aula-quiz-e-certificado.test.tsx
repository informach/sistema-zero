import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { CertificateBlockView } from '@sistemazero/member-shell/components/certificate-block'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonQuiz } from '@sistemazero/member-shell/components/lesson-ui/quiz'
import { COMMON_LESSON_COPY } from '@sistemazero/member-shell/lib/lesson-copy'
import {
  acertosDaMeta,
  acertosDaNota,
  pendenciasEmAcertos,
} from '@sistemazero/member-shell/lib/meta-do-quiz'
import type { QuizBlock, QuizStateView } from '@sistemazero/member-shell/lib/types'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { FaixaDaAula } from '../src/components/kids/moldura/faixa'
import { Providers } from '../src/components/providers'

/** O quiz e o certificado dentro da aula, com as peças do design system nas sete faixas. */

const fetchDeVerdade = globalThis.fetch
beforeEach(() => window.localStorage.clear())
afterEach(() => {
  cleanup()
  globalThis.fetch = fetchDeVerdade
})
const servidor = (resposta: () => Response) => {
  globalThis.fetch = Object.assign(async () => resposta(), { preconnect() {} })
}
const naAula = (faixa: AgeBand, bloco: ReactNode) =>
  render(
    <Providers>
      <FaixaDaAula band={faixa}>
        <LessonPlayerProvider
          value={{
            lessonId: 'aula',
            courseSlug: 'curso',
            viewerId: 'ana',
            viewerWatermark: null,
            initialPositionSeconds: null,
            creatorBand: faixa,
            doCurso: { titulo: 'Guarda-estrelas', capa: null, aluno: 'Debinha' },
          }}
        >
          {bloco}
        </LessonPlayerProvider>
      </FaixaDaAula>
    </Providers>,
  )
const botao = (name: string | RegExp) => screen.getByRole('button', { name })

const pergunta = (id: string) => ({
  id,
  prompt: `Pergunta ${id}?`,
  choices: [
    { id: 'sim', label: 'Esta é a certa' },
    { id: 'nao', label: 'Esta não' },
  ],
})
const quiz = {
  kind: 'quiz',
  passingScore: 60,
  questions: [pergunta('a'), pergunta('b'), pergunta('c')],
} as unknown as QuizBlock
const abrirQuiz = (faixa: AgeBand, quizState: QuizStateView | null = null) =>
  naAula(faixa, <LessonQuiz blockId="quiz" content={quiz} quizState={quizState} />)
const corrigido = (certas: number) => ({
  score: Math.round((certas / 3) * 100),
  passed: certas >= 2,
  passingScore: 60,
  retryAvailableAt: null,
  questions: ['a', 'b', 'c'].map((questionId, i) => ({
    questionId,
    correct: i < certas,
    correctChoiceIds: ['sim'],
    explanation: `Porque sim, ${questionId}.`,
  })),
})

describe('a meta do quiz em respostas certas', () => {
  test('usa o arredondamento do servidor', () => {
    expect(acertosDaMeta(3, 60)).toBe(2)
    expect(acertosDaMeta(3, 67)).toBe(2)
    expect(acertosDaMeta(3, 100)).toBe(3)
    expect(acertosDaMeta(10, 70)).toBe(7)
    expect(acertosDaNota(3, 33)).toBe(1)
    expect(acertosDaNota(3, 67)).toBe(2)
  })

  test('no pé da aula, a frase diz quantas acertar', () => {
    const item = { kind: 'QUIZ_GATE_NOT_PASSED' as const, text: 'Passe no quiz (nota mínima 60%)' }
    const [emAcertos] = pendenciasEmAcertos([item], [{ kind: 'quiz', content: quiz }])
    expect(COMMON_LESSON_COPY.itemPendente(emAcertos ?? item)).toBe(
      'Passe no quiz (meta: acertar 2)',
    )
    expect(COMMON_LESSON_COPY.itemPendente(item)).toBe('Passe no quiz (meta: 60% de acertos)')
  })
})

test('Faísca mantém as figuras e identifica a resposta certa na revisão', async () => {
  servidor(() => Response.json(corrigido(1)))
  const comFiguras = {
    ...quiz,
    questions: quiz.questions.map((q) => ({
      ...q,
      choices: [
        { id: 'sim', label: '![Andar](/api/lesson-visuals/andar.svg) Andar' },
        { id: 'nao', label: '![Voar](/api/lesson-visuals/voar.svg) Voar' },
      ],
    })),
  } as QuizBlock
  naAula('faisca', <LessonQuiz blockId="quiz" content={comFiguras} quizState={null} />)
  fireEvent.click(botao('Começar'))
  for (const seguir of ['Próxima pergunta', 'Próxima pergunta', 'Responder']) {
    expect(document.querySelectorAll('.kz-escolhas--foto img')).toHaveLength(2)
    fireEvent.click(screen.getByRole('radio', { name: /Voar/ }))
    fireEvent.click(botao(seguir))
  }
  await screen.findByText('Quase lá!')
  expect(screen.getAllByRole('radio', { name: 'Andar, resposta certa' })).toHaveLength(3)
  expect(document.querySelectorAll('.kz-revisao-ilustrada [aria-checked="true"]')).toHaveLength(3)
})

describe.each([...AGE_BANDS])('o quiz: %s', (faixa) => {
  const porAcertos = AGE_BANDS.indexOf(faixa) < AGE_BANDS.indexOf('inventor')

  test('abre com a meta, pergunta uma por vez e mostra a revisão', async () => {
    servidor(() => Response.json(corrigido(1)))
    abrirQuiz(faixa)
    expect(screen.getByText(porAcertos ? 'Meta: acertar 2' : 'Meta: 60% de acertos')).toBeTruthy()
    fireEvent.click(botao('Começar'))
    for (const seguir of ['Próxima pergunta', 'Próxima pergunta', 'Responder']) {
      expect((botao(seguir) as HTMLButtonElement).disabled).toBe(true)
      fireEvent.click(screen.getByRole('radio', { name: /Esta não/ }))
      fireEvent.click(botao(seguir))
    }
    await screen.findByText('Quase lá!')
    expect(
      screen.getByText(
        porAcertos
          ? 'Você acertou 1 de 3. A meta é acertar 2.'
          : 'Você acertou 33%, e a meta é 60% de acertos.',
      ),
    ).toBeTruthy()
    expect(screen.getAllByText('Resposta certa:')).toHaveLength(3)
    expect(screen.getAllByText('Por quê:')).toHaveLength(2)
    fireEvent.click(botao('Tentar de novo'))
    expect(botao('Começar')).toBeTruthy()
  })

  test('passado em outro dia, conta o resultado sem a revisão', () => {
    abrirQuiz(faixa, { passed: true, lastScore: 67, retryAvailableAt: null } as QuizStateView)
    expect(
      screen.getByText(porAcertos ? 'Quiz concluído!' : 'Quiz concluído com 67%!'),
    ).toBeTruthy()
    expect(screen.queryByText('Resposta certa:') === null).toBe(true)
  })

  test('na pausa, o relógio diz quando dá para tentar', async () => {
    abrirQuiz(faixa, {
      passed: false,
      lastScore: 33,
      retryAvailableAt: new Date(Date.now() + 80_000).toISOString(),
    } as QuizStateView)
    await screen.findByText('Pausa rápida!')
    expect(screen.getByRole('timer').textContent).toContain('Você pode tentar de novo em 01:')
  })
})

test('fora do Kids, o quiz e o certificado seguem o desenho da casa', () => {
  render(<LessonQuiz blockId="quiz" content={quiz} quizState={null} />)
  expect(botao('Começar!')).toBeTruthy()
  cleanup()
  render(<CertificateBlockView blockId="fim" content={{ kind: 'certificate' }} />)
  expect(screen.getByText('Certificado de Conclusão')).toBeTruthy()
})

describe('o certificado na aula', () => {
  const estado = (mudar: Record<string, unknown>) =>
    Response.json({
      viewMode: 'study',
      certificateId: null,
      eligible: false,
      issued: false,
      revoked: false,
      serial: null,
      issuedAt: null,
      revokedAt: null,
      ...mudar,
    })
  const abrir = (faixa: AgeBand) =>
    naAula(faixa, <CertificateBlockView blockId="fim" content={{ kind: 'certificate' }} />)
  const pronto = {
    certificateId: '11111111-1111-4111-8111-111111111111',
    eligible: true,
    issued: true,
    serial: 'SZ-2026-1',
    issuedAt: '2026-12-02T12:00:00.123Z',
  }

  test('pronto: o diploma com o número, e na Faísca só a festa', async () => {
    for (const faixa of AGE_BANDS) {
      servidor(() => estado(pronto))
      abrir(faixa)
      await screen.findByText('Seu certificado está pronto!')
      expect(botao('Baixar certificado (PDF)')).toBeTruthy()
      expect(screen.queryByText('Nº SZ-2026-1') === null).toBe(faixa === 'faisca')
      cleanup()
    }
  })

  test('antes da hora, diz o que falta e não tem botão', async () => {
    servidor(() => estado({}))
    abrir('inventor')
    await screen.findByText('O certificado ainda não abriu')
    expect(screen.queryByRole('button', { name: /Baixar/ }) === null).toBe(true)
  })

  test('sem o nome confirmado, cada faixa tem o caminho dela', async () => {
    for (const [faixa, frase, adulto] of [
      ['explorador', /Um adulto confere o seu nome/, true],
      ['construtor', /Peça ao responsável para abrir Família/, false],
      ['realizador', /^Abra Família e confirme/, false],
    ] as const) {
      let leituras = 0
      servidor(() =>
        leituras++ === 0
          ? estado({ eligible: true })
          : Response.json({ error: { code: 'PROFILE_IDENTITY_REQUIRED' } }, { status: 409 }),
      )
      abrir(faixa)
      await screen.findByText('Seu certificado está pronto!')
      fireEvent.click(botao('Baixar certificado (PDF)'))
      await screen.findByText('Falta confirmar o seu nome')
      expect(screen.getByText(frase)).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'Chamar um adulto' }) !== null).toBe(adulto)
      expect(botao('Tentar de novo')).toBeTruthy()
      cleanup()
    }
  })
})
