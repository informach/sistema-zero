import { describe, expect, test } from 'bun:test'
import {
  type ActivityInteractionDefinition,
  ActivityInteractionDefinitionSchema,
  ActivityInteractionEvaluationSchema,
  ActivityInteractionFigureSchema,
  createActivityInteractionState,
  LearnerActivityInteractionSchema,
  parseActivityInteractionState,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import {
  evaluateActivityInteraction,
  isActivityInteractionAnswered,
} from '../src/activity-interactions/evaluate'
import {
  questionChoice,
  questionGraph,
  questionJustification,
  questionNets,
  questionNumeric,
} from './support/activity-question-fixtures'

function numeric(
  value: number,
  acceptedForms: readonly ('integer' | 'decimal' | 'fraction')[] = [
    'integer',
    'decimal',
    'fraction',
  ],
) {
  return {
    version: 1,
    kind: 'numeric',
    prompt: 'Registre o resultado do cálculo.',
    hints: [],
    config: { answerLabel: 'Resultado', acceptedForms },
    solution: { value, tolerance: 0, misreads: [], explanation: 'Você conferiu o cálculo.' },
  } as const satisfies ActivityInteractionDefinition
}

const evaluateNumber = (definition: ActivityInteractionDefinition, answer: string) =>
  evaluateActivityInteraction(definition, { kind: 'numeric', answer })

describe('choice, numeric and justification activities', () => {
  test('public projections contain figures and instructions without private answers or reviews', () => {
    for (const definition of [questionChoice, questionNumeric, questionJustification]) {
      const learner = toLearnerActivityInteraction(definition)
      expect(Object.keys(learner).sort()).toEqual(
        [
          'version',
          'kind',
          'prompt',
          'hints',
          'config',
          ...('figure' in definition ? ['figure'] : []),
        ].sort(),
      )
      expect(
        LearnerActivityInteractionSchema.safeParse({ ...learner, solution: definition.solution })
          .success,
      ).toBe(false)
      expect(
        LearnerActivityInteractionSchema.safeParse({
          ...learner,
          review: questionJustification.solution,
        }).success,
      ).toBe(false)
      const initial = createActivityInteractionState(learner)
      expect(parseActivityInteractionState(learner, initial)).toEqual(initial)
      expect(isActivityInteractionAnswered(definition, initial)).toBe(false)
      const evaluation = evaluateActivityInteraction(definition, initial)
      expect(evaluation.result).toBe('not_yet')
      expect(Object.hasOwn(evaluation, 'review')).toBe(false)
    }
    expect(toLearnerActivityInteraction(questionChoice).figure).toEqual(questionNets)
    expect(toLearnerActivityInteraction(questionJustification).figure).toEqual(questionGraph)
  })

  test('choices check the selected id and return authored feedback for that alternative', () => {
    expect(
      evaluateActivityInteraction(questionChoice, { kind: 'choice', choiceId: 'arranjo-a' }),
    ).toMatchObject({
      result: 'passed',
      feedback: questionChoice.solution.explanation,
    })
    const incorrect = { kind: 'choice', choiceId: 'arranjo-b' }
    expect(isActivityInteractionAnswered(questionChoice, incorrect)).toBe(true)
    expect(evaluateActivityInteraction(questionChoice, incorrect)).toMatchObject({
      result: 'not_yet',
      feedback: questionChoice.solution.feedbackByChoiceId['arranjo-b'],
    })
    expect(() =>
      parseActivityInteractionState(questionChoice, { kind: 'choice', choiceId: 'externa' }),
    ).toThrow()
    expect(
      isActivityInteractionAnswered(questionChoice, { kind: 'choice', choiceId: 'externa' }),
    ).toBe(false)
  })

  test('invalid choice authoring cannot publish a missing answer, ambiguous ids or incomplete feedback', () => {
    for (const solution of [
      { ...questionChoice.solution, answerId: 'externa' },
      { ...questionChoice.solution, feedbackByChoiceId: {} },
      {
        ...questionChoice.solution,
        feedbackByChoiceId: { ...questionChoice.solution.feedbackByChoiceId, externa: 'Fora.' },
      },
    ])
      expect(
        ActivityInteractionDefinitionSchema.safeParse({ ...questionChoice, solution }).success,
      ).toBe(false)
    for (const choices of [
      [questionChoice.config.choices[0]],
      [questionChoice.config.choices[0], questionChoice.config.choices[0]],
      [questionChoice.config.choices[0], { id: 'outra', label: 'Arranjo A' }],
    ])
      expect(
        ActivityInteractionDefinitionSchema.safeParse({ ...questionChoice, config: { choices } })
          .success,
      ).toBe(false)
    expect(
      ActivityInteractionDefinitionSchema.safeParse({
        ...questionChoice,
        config: {
          choices: [
            { id: 'certa', label: 'Correta' },
            { id: 'constructor', label: 'Outra' },
          ],
        },
        solution: { answerId: 'certa', explanation: 'Explicação.', feedbackByChoiceId: {} },
      }).success,
    ).toBe(false)
  })

  test('numeric answers preserve Brazilian thousands, decimals, ambiguous dots and simple fractions', () => {
    const cases = [
      [5_050, ['5050', '5.050', '5 050', '+5050']],
      [1_757_600, ['1.757.600', '1 757 600', '1757600']],
      [1_310.4, ['1310,4', '1310.40', '1.310,40', '1.310,4']],
      [0.125, ['0.125', '0,125', '.125', ',125', '1/8']],
      [1_125, ['1.125']],
      [1.125, ['1.125', '9/8']],
      [-0.5, ['−0,5', '-1/2', '1/-2']],
    ] as const
    for (const [value, answers] of cases)
      for (const answer of answers) {
        const definition = numeric(value)
        expect(evaluateNumber(definition, answer).result).toBe('passed')
        expect(isActivityInteractionAnswered(definition, { kind: 'numeric', answer })).toBe(true)
      }
    expect(evaluateNumber(numeric(1_125, ['decimal']), '1.125').result).toBe('not_yet')
    expect(evaluateNumber(numeric(1.125, ['fraction']), '1.125').result).toBe('not_yet')
    expect(evaluateNumber(numeric(1.125, ['fraction']), '9/8').result).toBe('passed')
  })

  test('units are optional in the field, allowed aliases work and other units or expressions fail', () => {
    for (const answer of ['1/2 m', '0,5 metro', '0.5', '0,5m', ' 0,5 METROS '])
      expect(evaluateNumber(questionNumeric, answer).result).toBe('passed')
    for (const answer of [
      '',
      ' ',
      '0,5 cm',
      '1/(1+1) m',
      'NaN',
      'Infinity',
      '1e3',
      '0x10',
      '1/0',
      '1 2',
      '1.00.0',
      'alert(1)',
    ]) {
      expect(evaluateNumber(questionNumeric, answer).result).toBe('not_yet')
      expect(isActivityInteractionAnswered(questionNumeric, { kind: 'numeric', answer })).toBe(
        false,
      )
    }
    const money = {
      ...numeric(1_310.4),
      config: { ...numeric(1_310.4).config, unit: { symbol: 'R$' } },
    }
    for (const answer of ['R$ 1.310,40', '1310,4 R$', '1310,4'])
      expect(evaluateNumber(money, answer).result).toBe('passed')
  })

  test('numeric correctness uses private tolerance and specific misconceptions without trusting client flags', () => {
    expect(evaluateNumber(questionNumeric, '1/4').feedback).toBe(
      questionNumeric.solution.misreads[0].feedback,
    )
    expect(evaluateNumber(questionNumeric, '0,4').feedback).toContain('abaixo')
    expect(evaluateNumber(questionNumeric, '0,6').feedback).toContain('acima')
    expect(isActivityInteractionAnswered(questionNumeric, { kind: 'numeric', answer: '0,4' })).toBe(
      true,
    )
    const approximate = { ...numeric(4), solution: { ...numeric(4).solution, tolerance: 0.5 } }
    expect(evaluateNumber(approximate, '4,5').result).toBe('passed')
    expect(evaluateNumber(approximate, '4,51').result).toBe('not_yet')
    const ambiguous = {
      ...numeric(8),
      solution: {
        ...numeric(8).solution,
        misreads: [{ value: 1.125, feedback: 'Reveja essa leitura.' }],
      },
    }
    expect(evaluateNumber(ambiguous, '1.125').feedback).toBe('Reveja essa leitura.')
  })

  test('numeric authoring rejects nonfinite values, unreachable integer targets and ambiguous misconception windows', () => {
    for (const solution of [
      { ...questionNumeric.solution, value: Number.POSITIVE_INFINITY },
      { ...questionNumeric.solution, tolerance: -1 },
      { ...questionNumeric.solution, value: Number.MAX_SAFE_INTEGER + 1 },
      { ...questionNumeric.solution, misreads: [{ value: 0.5, feedback: 'Não pode ser erro.' }] },
      {
        ...questionNumeric.solution,
        tolerance: 0.1,
        misreads: [
          { value: 2, feedback: 'A.' },
          { value: 2.1, feedback: 'B.' },
        ],
      },
    ])
      expect(
        ActivityInteractionDefinitionSchema.safeParse({ ...questionNumeric, solution }).success,
      ).toBe(false)
    expect(ActivityInteractionDefinitionSchema.safeParse(numeric(0.5, ['integer'])).success).toBe(
      false,
    )
    expect(
      ActivityInteractionDefinitionSchema.safeParse({
        ...numeric(4),
        solution: { ...numeric(4).solution, unitAliases: ['metros'] },
      }).success,
    ).toBe(false)
    for (const answer of ['9007199254740993', '9007199254740993/1', '1/9007199254740993']) {
      expect(isActivityInteractionAnswered(numeric(1), { kind: 'numeric', answer })).toBe(false)
    }
  })

  test('justification records any nonempty thought, never passes it or equates length with understanding', () => {
    const answer = 'Observei.'
    const evaluation = evaluateActivityInteraction(questionJustification, {
      kind: 'justification',
      answer,
    })
    expect(evaluation.result).toBe('recorded')
    expect(evaluation.review).toEqual({
      sampleResponse: questionJustification.solution.sampleResponse,
      rubric: questionJustification.solution.rubric,
    })
    expect(
      isActivityInteractionAnswered(questionJustification, { kind: 'justification', answer: '?' }),
    ).toBe(true)
    expect(
      evaluateActivityInteraction(questionJustification, { kind: 'justification', answer: '?' })
        .result,
    ).toBe('recorded')
    expect(
      isActivityInteractionAnswered(questionJustification, {
        kind: 'justification',
        answer: '  \n ',
      }),
    ).toBe(false)
    const investigation = {
      ...questionJustification,
      solution: {
        rubric: ['Compare os caminhos e conte o que descobriu.'],
        explanation: 'Sua investigação foi registrada.',
      },
    }
    expect(
      evaluateActivityInteraction(investigation, { kind: 'justification', answer }).review,
    ).toEqual({ rubric: investigation.solution.rubric })
    expect(
      ActivityInteractionEvaluationSchema.safeParse({ ...evaluation, result: 'passed' }).success,
    ).toBe(false)
  })

  test('"como você conferiu" vai junto da resposta sem mudar a correção e tem teto', () => {
    const conferiu = 'Substituí x = 5 nas duas equações.'
    expect(
      parseActivityInteractionState(questionNumeric, {
        kind: 'numeric',
        answer: '1/',
        checked: conferiu,
      }),
    ).toEqual({ kind: 'numeric', answer: '1/', checked: conferiu })
    expect(
      parseActivityInteractionState(questionChoice, {
        kind: 'choice',
        choiceId: null,
        checked: conferiu,
      }),
    ).toEqual({ kind: 'choice', choiceId: null, checked: conferiu })
    expect(() =>
      parseActivityInteractionState(questionNumeric, {
        kind: 'numeric',
        answer: '1',
        checked: 'x'.repeat(601),
      }),
    ).toThrow()
    expect(() =>
      parseActivityInteractionState(questionJustification, {
        kind: 'justification',
        answer: 'Ideia.',
        checked: conferiu,
      }),
    ).toThrow()
  })
  test('answer limits reject oversized and forged state while preserving unfinished text', () => {
    expect(
      parseActivityInteractionState(questionNumeric, { kind: 'numeric', answer: '1/' }),
    ).toEqual({ kind: 'numeric', answer: '1/' })
    const text = '  Minha ideia ainda está em construção.\n'
    expect(
      parseActivityInteractionState(questionJustification, { kind: 'justification', answer: text }),
    ).toEqual({ kind: 'justification', answer: text })
    for (const [definition, state] of [
      [questionNumeric, { kind: 'numeric', answer: 'x'.repeat(161) }],
      [questionJustification, { kind: 'justification', answer: 'x'.repeat(1_001) }],
      [questionChoice, { kind: 'choice', choiceId: 'arranjo-b', result: 'passed' }],
      [questionNumeric, { kind: 'numeric', answer: '1', solution: { value: 1 } }],
      [questionJustification, { kind: 'justification', answer: 'Ideia.', review: { rubric: [] } }],
      [questionChoice, { kind: 'numeric', answer: '1' }],
    ] as const) {
      expect(() => parseActivityInteractionState(definition, state)).toThrow()
      expect(isActivityInteractionAnswered(definition, state)).toBe(false)
    }
    const large = {
      ...questionJustification,
      config: { ...questionJustification.config, maxLength: 4_000 },
      solution: {
        ...questionJustification.solution,
        explanation: 'x'.repeat(4_000),
        sampleResponse: 'm'.repeat(4_000),
      },
    }
    const state = { kind: 'justification', answer: 'a'.repeat(4_000) } as const
    expect(parseActivityInteractionState(large, state)).toEqual(state)
    expect(evaluateActivityInteraction(large, state).feedback).toHaveLength(4_000)
    expect(evaluateActivityInteraction(large, state).review?.sampleResponse).toHaveLength(4_000)
  })
})

describe('declarative activity figures and legacy revisions', () => {
  test('figures reject executable or answer-bearing properties at every level and unbounded geometry', () => {
    for (const figure of [
      { ...questionGraph, answer: 2 },
      { ...questionGraph, x: { ...questionGraph.x, solution: '2' } },
      { ...questionGraph, x: { ...questionGraph.x, step: 0 } },
      { ...questionGraph, x: { ...questionGraph.x, step: 0.01 } },
      { ...questionGraph, x: { ...questionGraph.x, min: -1e308, max: 1e308 } },
      {
        ...questionGraph,
        series: [
          {
            label: 'f',
            points: [
              [0, 0],
              [5, 5],
            ],
          },
        ],
      },
      { ...questionGraph, series: [{ ...questionGraph.series[0], script: 'anything()' }] },
      { ...questionNets, nets: [{ ...questionNets.nets[0], correct: true }, questionNets.nets[1]] },
      {
        ...questionNets,
        nets: [
          {
            label: 'A',
            cells: [
              [0, 0],
              [0, 0],
              [1, 0],
              [2, 0],
              [3, 0],
              [4, 0],
            ],
          },
          questionNets.nets[1],
        ],
      },
      {
        ...questionNets,
        nets: [
          {
            label: 'A',
            cells: [
              [6, 0],
              [0, 0],
              [1, 0],
              [2, 0],
              [3, 0],
              [4, 0],
            ],
          },
          questionNets.nets[1],
        ],
      },
    ])
      expect(ActivityInteractionFigureSchema.safeParse(figure).success).toBe(false)
    expect(ActivityInteractionFigureSchema.parse(questionGraph)).toEqual(questionGraph)
    // Um arranjo que não fecha um cubo continua válido: pode ser uma alternativa de comparação.
    expect(ActivityInteractionFigureSchema.parse(questionNets)).toEqual(questionNets)
  })

  test('legacy definition and public projection keep exact serialized content without injected defaults', () => {
    const legacy = [
      '{"version":1,"prompt":"Organize os passos.","hints":[],"kind":"ordering","config":{"steps":[{"id":"a","label":"Primeiro"},{"id":"b","label":"Depois"}]},"solution":{"mode":"exact","order":["a","b"],"explanation":"Essa é a ordem."}}',
      '{"version":1,"prompt":"Chegue ao destino.","hints":[],"kind":"grid_path","config":{"bounds":{"minX":0,"maxX":1,"minY":0,"maxY":1},"start":{"x":0,"y":0},"target":{"x":1,"y":0},"obstacles":[],"allowedCommands":["E"],"maxCommands":1},"solution":{"goal":"reach","explanation":"Você chegou."}}',
      '{"version":1,"prompt":"Complete a máquina.","hints":[],"kind":"pattern","config":{"representation":"machine","ruleDescription":"Dobre o número.","terms":[{"input":1,"value":"2"}],"targetInput":2,"answerLabel":"Resultado","answerKind":"integer","choices":[]},"solution":{"mode":"machine","multiplier":2,"addition":0,"multiplyFirst":true,"explanation":"Dobrar dá quatro."}}',
    ]
    for (const serialized of legacy) {
      const definition = ActivityInteractionDefinitionSchema.parse(JSON.parse(serialized))
      expect(JSON.stringify(definition)).toBe(serialized)
      const { solution: _solution, ...expectedPublic } = definition
      expect(JSON.stringify(toLearnerActivityInteraction(definition))).toBe(
        JSON.stringify(expectedPublic),
      )
      expect(Object.hasOwn(definition, 'figure')).toBe(false)
    }
  })
})
