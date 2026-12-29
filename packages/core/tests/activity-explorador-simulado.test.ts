import { describe, expect, test } from 'bun:test'
import {
  ActivityChoiceConfigSchema,
  ActivityInteractionFigureSchema,
  ActivityInteractionSupportSchema,
  EXPLORADOR_DESENHOS,
  mergeActivityInteractionSupport,
} from '../src/activity-interactions'
import {
  evaluateActivityInteraction,
  isActivityInteractionAnswered,
} from '../src/activity-interactions/evaluate'
import {
  ActivityPublicationContentSchema,
  toActivityAssessmentReview,
} from '../src/activity-library'
import { interactiveFixture } from './support/activity-interactive-fixture'
import { first } from './support/activity-library-fixture'
import {
  questionChoice,
  questionJustification,
  questionNumeric,
} from './support/activity-question-fixtures'

const figura = (change: Record<string, unknown> = {}) => ({
  kind: 'explorador',
  title: 'O colar',
  description: 'Contas que se repetem: estrela, lua, sol.',
  desenho: 'colar',
  valores: { ordem: ['estrela', 'lua', 'sol'], mostra: 6, pergunta: 11 },
  ...change,
})

describe('figura das provas do Explorador', () => {
  test('aceita um desenho da lista com valores pequenos', () => {
    expect(ActivityInteractionFigureSchema.safeParse(figura()).success).toBe(true)
    expect(EXPLORADOR_DESENHOS).toContain('fila')
  })
  test('recusa desenho fora da lista, valor grande, chave estranha e campo a mais', () => {
    expect(ActivityInteractionFigureSchema.safeParse(figura({ desenho: 'script' })).success).toBe(
      false,
    )
    expect(
      ActivityInteractionFigureSchema.safeParse(figura({ valores: { n: 5000 } })).success,
    ).toBe(false)
    expect(
      ActivityInteractionFigureSchema.safeParse(figura({ valores: { 'a b': 1 } })).success,
    ).toBe(false)
    expect(
      ActivityInteractionFigureSchema.safeParse(figura({ valores: { t: 'x'.repeat(41) } })).success,
    ).toBe(false)
    expect(ActivityInteractionFigureSchema.safeParse(figura({ svg: '<svg/>' })).success).toBe(false)
    const muitos = Object.fromEntries(Array.from({ length: 17 }, (_, i) => [`v${i}`, i]))
    expect(ActivityInteractionFigureSchema.safeParse(figura({ valores: muitos })).success).toBe(
      false,
    )
  })
})

describe('alternativa com desenho', () => {
  test('forma e seta junto do texto lido', () => {
    expect(
      ActivityChoiceConfigSchema.safeParse({
        choices: [
          { id: 'a', label: 'lua', visual: { kind: 'forma', shape: 'lua' } },
          { id: 'b', label: 'para baixo', visual: { kind: 'seta', arrow: 'baixo' } },
          { id: 'blank', label: 'Deixar esta questão em branco' },
        ],
      }).success,
    ).toBe(true)
  })
  test('recusa forma desconhecida e desenho sem tipo', () => {
    for (const visual of [
      { kind: 'forma', shape: 'dragao' },
      { shape: 'lua' },
      { kind: 'imagem', url: 'x' },
    ])
      expect(
        ActivityChoiceConfigSchema.safeParse({
          choices: [
            { id: 'a', label: 'um', visual },
            { id: 'b', label: 'dois' },
          ],
        }).success,
      ).toBe(false)
  })
})

describe('correção da prova encerrada', () => {
  const comEscolha = (mode: 'assessment' | 'practice') => {
    const content = interactiveFixture()
    const variant = first(content.variants)
    return ActivityPublicationContentSchema.parse({
      ...content,
      variants: [
        {
          ...variant,
          interactionPolicy: { mode },
          steps: variant.steps.map((step, index) =>
            index === 0
              ? {
                  ...step,
                  workspace: { kind: 'interactive', interaction: questionChoice },
                  learning: {
                    skillKey: 'explorador-aula-03',
                    problemFamilyKey: 'simulado',
                    purpose: 'assessment',
                    domain: 'common',
                    sourceItemId: 'exam.mo.mirim-1-fase-1.3',
                  },
                }
              : step,
          ),
        },
      ],
    })
  }
  test('traz a certa, o caminho e o assunto de cada escolha', () => {
    const content = comEscolha('assessment')
    const variant = first(content.variants)
    const review = toActivityAssessmentReview(content, variant.id)
    expect(review).toEqual([
      {
        stepId: first(variant.steps).id,
        answerId: 'arranjo-a',
        explanation: questionChoice.solution.explanation,
        skillKey: 'explorador-aula-03',
      },
    ])
  })
  test('Educação financeira: o peso e a missão que treina saem da família da questão', () => {
    const content = comEscolha('assessment')
    const variant = first(content.variants)
    const comFamilia = (problemFamilyKey: string) => {
      const [step, ...demais] = variant.steps
      const review = toActivityAssessmentReview(
        {
          ...content,
          variants: [
            {
              ...variant,
              steps: [{ ...step, learning: { ...step?.learning, problemFamilyKey } }, ...demais],
            },
          ],
        },
        variant.id,
      )
      return [review[0]?.assessmentWeight, review[0]?.trainingMission]
    }
    const base = 'simulado-construtor:educacao-financeira:avaliacao-reservada-construtor-v3-1'
    expect(comFamilia(`${base}:peso-4`)).toEqual([4, undefined])
    expect(comFamilia(`${base}:peso-4:missao-07`)).toEqual([4, 7])
    expect(comFamilia(`${base}:peso-4:missao-99`)).toEqual([4, undefined])
    expect(comFamilia('simulado-construtor:obmep:1:missao-07')).toEqual([undefined, undefined])
  })
  test('Computação: o porquê de cada alternativa vai na correção, sem tipo de engano', () => {
    const content = comEscolha('assessment')
    const variant = first(content.variants)
    const [step, ...demais] = variant.steps
    const [review] = toActivityAssessmentReview(
      {
        ...content,
        variants: [
          {
            ...variant,
            steps: [
              {
                ...step,
                learning: {
                  ...step?.learning,
                  problemFamilyKey: 'simulado-explorador:computacao:q-1',
                },
              },
              ...demais,
            ],
          },
        ],
      },
      variant.id,
    )
    expect(review?.feedbackByChoiceId).toEqual(questionChoice.solution.feedbackByChoiceId)
    expect('errorKindByChoiceId' in (review ?? {})).toBe(false)
  })
  test('a questão explicada traz o caminho, um jeito de resolver e a rubrica', () => {
    const content = interactiveFixture()
    const variant = first(content.variants)
    const parsed = ActivityPublicationContentSchema.parse({
      ...content,
      variants: [
        {
          ...variant,
          interactionPolicy: { mode: 'assessment' },
          steps: variant.steps.map((step, index) =>
            index === 0
              ? {
                  ...step,
                  workspace: {
                    kind: 'interactive',
                    interaction: { ...questionJustification, hints: [] },
                  },
                }
              : step,
          ),
        },
      ],
    })
    const chosen = first(parsed.variants)
    expect(toActivityAssessmentReview(parsed, chosen.id)[0]).toMatchObject({
      stepId: first(chosen.steps).id,
      answerId: null,
      explanation: questionJustification.solution.explanation,
      sampleResponse: questionJustification.solution.sampleResponse,
      rubric: questionJustification.solution.rubric,
    })
  })
  test('fora do modo avaliação não devolve gabarito', () => {
    const content = comEscolha('practice')
    expect(toActivityAssessmentReview(content, first(content.variants).id)).toEqual([])
  })
})

describe('leituras e tempo no apoio da questão', () => {
  test('o acumulado fica com o maior valor e a leitura conta como apoio de acesso', () => {
    const anterior = {
      withSupport: false,
      support: {
        access: false,
        solutionHint: false,
        openedHints: 0,
        readAloud: 2,
        activeSeconds: 90,
      },
    }
    const merged = mergeActivityInteractionSupport(
      {
        withSupport: false,
        support: {
          access: false,
          solutionHint: false,
          openedHints: 0,
          readAloud: 1,
          activeSeconds: 120,
        },
      },
      anterior,
    )
    expect(merged).toEqual({
      withSupport: false,
      support: {
        access: true,
        solutionHint: false,
        openedHints: 0,
        readAloud: 2,
        activeSeconds: 120,
      },
    })
  })
  test('resposta antiga, sem os campos, continua igual', () => {
    const merged = mergeActivityInteractionSupport(
      { withSupport: false, support: { access: false, solutionHint: false, openedHints: 1 } },
      undefined,
    )
    expect(merged).toEqual({
      withSupport: true,
      support: { access: false, solutionHint: false, openedHints: 1 },
    })
  })
  test('recusa valores fora da régua', () => {
    for (const extra of [
      { readAloud: 100 },
      { activeSeconds: 7201 },
      { activeSeconds: -1 },
      { readAloud: 1.5 },
    ])
      expect(
        ActivityInteractionSupportSchema.safeParse({
          access: false,
          solutionHint: false,
          openedHints: 0,
          ...extra,
        }).success,
      ).toBe(false)
  })
})

describe('prova do Construtor: número em branco, correção da numérica e a bandeirinha', () => {
  test('numérica em branco conta como respondida e volta "Ficou em branco."', () => {
    expect(
      isActivityInteractionAnswered(questionNumeric, {
        kind: 'numeric',
        answer: '',
      }),
    ).toBe(false)
    expect(
      isActivityInteractionAnswered(questionNumeric, {
        kind: 'numeric',
        answer: '',
        blank: true,
      }),
    ).toBe(true)
    const avaliado = evaluateActivityInteraction(questionNumeric, {
      kind: 'numeric',
      answer: '',
      blank: true,
    })
    expect(avaliado.result).toBe('not_yet')
    expect(avaliado.feedback).toBe('Ficou em branco.')
  })
  test('a correção da prova encerrada traz o número certo escrito', () => {
    const content = interactiveFixture()
    const variant = first(content.variants)
    const publication = ActivityPublicationContentSchema.parse({
      ...content,
      variants: [
        {
          ...variant,
          interactionPolicy: { mode: 'assessment' },
          steps: variant.steps.map((step) => ({
            ...step,
            workspace: { kind: 'interactive', interaction: questionNumeric },
          })),
        },
      ],
    })
    const [review] = toActivityAssessmentReview(publication, first(publication.variants).id)
    expect(review).toMatchObject({
      answerId: null,
      answerText: '0,5 m',
      explanation: questionNumeric.solution.explanation,
    })
  })
  test('a bandeirinha vale a mais nova (liga e desliga)', () => {
    const base = { access: false, solutionHint: false, openedHints: 0 }
    expect(
      mergeActivityInteractionSupport(
        { withSupport: false, support: { ...base, flagged: false } },
        { withSupport: false, support: { ...base, flagged: true } },
      ).support?.flagged,
    ).toBe(false)
    expect(
      mergeActivityInteractionSupport(
        { withSupport: false, support: base },
        { withSupport: false, support: { ...base, flagged: true } },
      ).support?.flagged,
    ).toBe(true)
  })
})

test('Inventor: "conferi" vale o mais novo; o relógio à vista, uma vez ligado, fica', () => {
  const comApoio = (support: Record<string, unknown>) => ({
    withSupport: false,
    support: { access: false, solutionHint: false, openedHints: 0, ...support },
  })
  const ligado = mergeActivityInteractionSupport(
    comApoio({ checked: false, clockShown: false }),
    comApoio({ checked: true, clockShown: true }),
  )
  expect(ligado.support).toMatchObject({ checked: false, clockShown: true })
  const sem = mergeActivityInteractionSupport(comApoio({}), comApoio({ checked: true }))
  expect(sem.support?.checked).toBe(true)
  expect(sem.support?.clockShown).toBeUndefined()
  expect(mergeActivityInteractionSupport(comApoio({}), comApoio({})).support).not.toHaveProperty(
    'checked',
  )
})
