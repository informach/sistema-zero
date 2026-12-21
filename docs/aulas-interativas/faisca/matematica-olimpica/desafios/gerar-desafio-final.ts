import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { z } from 'zod'
import type { ActivityIllustrationElementSchema } from '../../../../../packages/core/src/activity-interactions/figures'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests'
import { formatarJson } from '../../../../aulas-interativas-tecnico/qa/formatar-json'

type Elemento = z.infer<typeof ActivityIllustrationElementSchema>
type Cor = Elemento['color']

const bolinha = (x: number, y: number, color: Cor = 'blue'): Elemento => ({
  shape: 'circle',
  center: [x, y],
  radius: 18,
  color,
  outline: false,
})
const caixa = (
  x: number,
  y: number,
  width: number,
  height: number,
  color: Cor = 'ink',
  outline = true,
): Elemento => ({
  shape: 'rect',
  origin: [x, y],
  width,
  height,
  color,
  outline,
})
const legenda = (x: number, y: number, text: string): Elemento => ({
  shape: 'text',
  origin: [x, y],
  text,
  size: 24,
  color: 'ink',
})
const fila = (n: number, x: number, y: number, color: Cor = 'blue'): Elemento[] =>
  Array.from({ length: n }, (_, i) => bolinha(x + 46 * i, y, color))

const situacoes = [
  {
    id: 'contar',
    title: 'Fichas para brincar',
    skill: 'f-contar',
    prompt: 'Quantas fichas há no tapete?',
    description: 'Uma fila tem quatro fichas e a fila de baixo tem três.',
    elements: [...fila(4, 140, 62), ...fila(3, 140, 121)],
    options: ['6 fichas', '7 fichas', '8 fichas'],
    correct: 1,
    hint: 'Aponte para uma ficha de cada vez. Continue a contar na segunda fila.',
    explanation: 'Depois de contar quatro na primeira fila, conte cinco, seis e sete na segunda.',
  },
  {
    id: 'comparar',
    title: 'Bandejas de peças',
    skill: 'f-contar',
    prompt: 'Qual bandeja tem mais peças?',
    description: 'A bandeja A tem cinco peças. A bandeja B tem quatro peças mais espaçadas.',
    elements: [
      legenda(20, 59, 'A'),
      caixa(60, 20, 350, 64),
      ...fila(5, 105, 52),
      legenda(20, 140, 'B'),
      caixa(60, 101, 350, 64),
      ...[105, 186, 267, 348].map((x) => bolinha(x, 133, 'teal')),
    ],
    options: ['Bandeja A', 'Bandeja B', 'As duas têm a mesma quantidade'],
    correct: 0,
    hint: 'Imagine um par com uma peça de cada bandeja. Em qual sobra uma?',
    explanation:
      'A tem cinco e B tem quatro. Depois de formar os pares, sobra uma peça na bandeja A.',
  },
  {
    id: 'juntar',
    title: 'Duas cestas',
    skill: 'f-operar',
    prompt: 'Vamos juntar as bolinhas das duas cestas. Quantas ficam juntas?',
    description: 'Uma cesta tem três bolinhas. A outra tem duas.',
    elements: [
      caixa(36, 42, 170, 95),
      ...fila(3, 75, 90, 'teal'),
      caixa(257, 42, 130, 95),
      ...fila(2, 298, 90, 'amber'),
    ],
    options: ['3 bolinhas', '4 bolinhas', '5 bolinhas'],
    correct: 2,
    hint: 'Conte as três da primeira cesta e continue com as da outra.',
    explanation: 'Três bolinhas e mais duas fazem cinco bolinhas.',
  },
  {
    id: 'padrao',
    title: 'Bandeirinhas em fila',
    skill: 'f-padrao',
    prompt: 'Veja as formas que se repetem. O que vem no espaço vazio?',
    description:
      'Círculo, quadrado e quadrado. Círculo, quadrado e quadrado. Depois, um espaço vazio.',
    elements: [
      bolinha(32, 87),
      caixa(70, 69, 36, 36, 'teal', false),
      caixa(126, 69, 36, 36, 'teal', false),
      bolinha(200, 87),
      caixa(238, 69, 36, 36, 'teal', false),
      caixa(294, 69, 36, 36, 'teal', false),
      caixa(348, 59, 56, 56),
      legenda(369, 96, '?'),
    ],
    options: ['Círculo', 'Quadrado', 'Triângulo'],
    correct: 0,
    hint: 'Aponte os dois grupos de três formas. Com que forma cada grupo começa?',
    explanation:
      'Cada grupo começa com um círculo. Depois dos dois quadrados, começa outro grupo com um círculo.',
  },
  {
    id: 'posicao',
    title: 'A fila dos brinquedos',
    skill: 'f-caminho',
    prompt: 'Qual forma está entre o triângulo e o quadrado?',
    description: 'Na fila, da esquerda para a direita, há triângulo, círculo e quadrado.',
    elements: [
      {
        shape: 'polygon',
        points: [
          [74, 126],
          [101, 61],
          [128, 126],
        ],
        color: 'amber',
        outline: false,
      },
      { shape: 'circle', center: [210, 92], radius: 24, color: 'blue', outline: false },
      caixa(294, 66, 52, 52, 'teal', false),
    ],
    options: ['Círculo', 'Triângulo', 'Quadrado'],
    correct: 0,
    hint: 'Mostre as duas formas das pontas. Agora procure o que ficou no meio.',
    explanation: 'O círculo está no meio. Ele tem o triângulo de um lado e o quadrado do outro.',
  },
  {
    id: 'completar',
    title: 'Lugares na mesa',
    skill: 'f-operar',
    prompt: 'Há lugar para oito fichas. Já colocamos cinco. Quantas faltam para encher a mesa?',
    description:
      'O tabuleiro tem duas filas com quatro lugares cada. A primeira fila está cheia e há uma ficha na segunda.',
    elements: [
      ...[35, 112].flatMap((y) => [54, 135, 216, 297].map((x) => caixa(x, y, 52, 52))),
      ...[80, 161, 242, 323].map((x) => bolinha(x, 61, 'violet')),
      bolinha(80, 138, 'violet'),
    ],
    options: ['2 fichas', '4 fichas', '3 fichas'],
    correct: 2,
    hint: 'Passe o dedo só nos lugares que ainda estão vazios.',
    explanation: 'Há três lugares vazios. Colocando uma ficha em cada lugar, a mesa fica cheia.',
  },
] satisfies {
  id: string
  title: string
  skill: string
  prompt: string
  description: string
  elements: Elemento[]
  options: string[]
  correct: number
  hint: string
  explanation: string
}[]

export const slug = 'matematica-faisca-desafio-final'
const title = 'A feira das brincadeiras'
const objective =
  'Usar o que você descobriu em Matemática para resolver seis brincadeiras da feira.'
const namespace = 'sistemazero.matematica.olimpica'
const supports = [
  'Ouvir, apontar ou falar. Um adulto pode tocar na escolha indicada pela criança.',
  'Usar fichas ou desenhar para pensar.',
]
const steps = situacoes.map((q) => ({
  key: q.id,
  title: q.title,
  learnerDocument: null,
  workspace: {
    kind: 'interactive',
    interaction: {
      version: 1,
      kind: 'choice',
      prompt: q.prompt,
      hints: [q.hint],
      figure: {
        kind: 'illustration',
        title: q.title,
        description: q.description,
        width: 420,
        height: 180,
        elements: q.elements,
      },
      config: { choices: q.options.map((label, index) => ({ id: 'opcao-' + (index + 1), label })) },
      solution: {
        answerId: 'opcao-' + (q.correct + 1),
        explanation: q.explanation,
        feedbackByChoiceId: Object.fromEntries(
          q.options.flatMap((_, index) =>
            index === q.correct ? [] : [['opcao-' + (index + 1), q.hint]],
          ),
        ),
      },
    },
  },
  criterionKeys: [q.id],
  assets: [],
  learning: {
    skillKey: q.skill,
    problemFamilyKey: slug + '-' + q.id,
    purpose: 'guided-practice',
    domain: 'common',
    sourceItemId: slug + '-' + q.id,
  },
}))

export const manifesto = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace: namespace,
  key: slug,
  contentVersion: 2,
  library: {
    slug,
    title: 'Matemática · Faísca · Desafio final',
    description: objective,
    curriculumFramework: null,
  },
  activities: [
    {
      sourceNamespace: namespace,
      key: slug,
      contentVersion: 2,
      content: {
        title,
        description: objective,
        objectives: [
          {
            key: 'resolver',
            observableResult: objective,
            criterionKeys: situacoes.map((q) => q.id),
          },
        ],
        criteria: situacoes.map((q) => ({
          key: q.id,
          statement: q.title,
          verification: 'interactive_check',
          scope: 'creator_action',
          requiresAuthorialChange: false,
          ruleRef: 'interactive-response-v1',
        })),
        skillsPracticed: ['planejar', 'testar'],
        curricularReferences: [],
        startingInstructions:
          'Vamos à feira das brincadeiras! Ouça uma história de cada vez. Olhe o desenho e mostre sua escolha. Você pode pedir uma pista e tentar de novo.',
        playtestProcedure: [],
        homeGuide: null,
        professionalGuide: null,
        homeGuidance: supports,
        professionalGuidance: [
          'Desafio de retomada sem nota nem limite de tempo. Convide a criança a mostrar como pensou, sem sugerir a alternativa.',
        ],
        record: {
          levels: { from: 0, to: 1 },
          suggestedAges: { from: 5, to: 6 },
          ageBand: 'faisca',
          primaryArea: 'ma-contagem-numeracao',
          secondaryAreas: ['ma-operacoes-calculo', 'ma-padroes-igualdade'],
          learningArea: 'matematica',
        },
        learning: {
          sourceNamespace: namespace,
          sourceKey: slug,
          sourceKind: 'mission',
          skillKeys: [...new Set(situacoes.map((q) => q.skill))],
          prerequisiteKeys: [],
          trackKeys: ['matematica-olimpica-faisca'],
          stage: 'practice',
        },
        variants: (['home', 'professional'] as const).map((audience) => ({
          key: audience === 'home' ? 'familia' : 'educador',
          title,
          modality: 'interactive',
          interactionPolicy: { mode: 'practice' },
          audience,
          devices: ['desktop', 'tablet', 'phone'],
          format: 'solve',
          authorialContribution: 'Mostrar a escolha e explicar com fala, desenho ou fichas.',
          requiredChanges: [],
          baseline: null,
          solution: null,
          estimatedMinutes: 15,
          prerequisites: [],
          supports,
          alternatives: ['Fazer uma pausa e voltar depois.'],
          steps,
        })),
      },
    },
  ],
})

if (import.meta.main) {
  const path = resolve(import.meta.dir, 'importacao', slug + '.json')
  const expected = formatarJson(manifesto)
  if (process.argv.includes('--check')) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== expected)
      throw Error('O manifesto do desafio final precisa ser regenerado.')
  } else {
    writeFileSync(path, expected)
  }
}
