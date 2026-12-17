import { describe, expect, test } from 'bun:test'
import {
  ActivityChoiceConfigSchema,
  ActivityInteractionFigureSchema,
  ActivityInteractionSupportSchema,
  EXPLORADOR_DESENHOS,
  mergeActivityInteractionSupport,
} from '../src/activity-interactions'
import {
  ActivityPublicationContentSchema,
  toActivityAssessmentReview,
} from '../src/activity-library'
import { interactiveFixture } from './support/activity-interactive-fixture'
import { first } from './support/activity-library-fixture'
import { questionChoice } from './support/activity-question-fixtures'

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
