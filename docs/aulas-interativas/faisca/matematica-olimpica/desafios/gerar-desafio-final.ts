import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { ActivityInteractionDefinition } from '../../../../../packages/core/src/activity-interactions'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { ActivityManifestSchema } from '../../../../../packages/core/src/activity-manifests'
import { formatarJson } from '../../../../aulas-interativas-tecnico/qa/formatar-json'

type Interacao = Extract<ActivityInteractionDefinition, { kind: 'faisca_game' }>
type Situacao = Readonly<{
  id: string
  title: string
  skill: string
  prompt: string
  hint: string
  config: Interacao['config']
  solution: Interacao['solution']
}>

/**
 * Seis histórias da feira, na tela dos jogos da Faísca: uma pergunta por vez, o desenho grande e três
 * cartas que o Zappy lê. Cinco usam brinquedos que a criança já conhece da biblioteca e abrem o
 * "Testar". Os números não repetem nenhuma rodada dos três níveis.
 */
const situacoes: readonly Situacao[] = [
  {
    id: 'contar',
    title: 'O trenzinho da feira',
    skill: 'f-contar',
    prompt:
      'Nove crianças vão passear. Cabem duas em cada carrinho. Quantos carrinhos levam todo mundo?',
    hint: 'Conte de dois em dois. A criança que sobra também precisa de um carrinho.',
    config: {
      mechanic: 'ninhos',
      theme: 'carrinhos',
      birds: 9,
      nests: 6,
      perNest: 2,
      question: 'minimo',
      card: {
        options: [
          { kind: 'numero', value: 4 },
          { kind: 'numero', value: 5 },
          { kind: 'numero', value: 9 },
        ],
        toyPrompt: 'Sente as nove crianças. Cabem duas em cada carrinho.',
      },
    },
    solution: {
      mechanic: 'ninhos',
      answer: 5,
      explanation: 'Isso! Quatro carrinhos levam oito. O quinto leva quem sobrou.',
      card: {
        answer: 1,
        reasons: [
          'Em quatro carrinhos cabem oito. Falta uma criança.',
          '',
          'Nove são as crianças. Cada carrinho leva duas.',
        ],
      },
    },
  },
  {
    id: 'comparar',
    title: 'A balança da feira',
    skill: 'f-operar',
    prompt:
      'Um prato tem oito maçãs. O outro tem duas. Quantas maçãs passam para o outro prato para a balança ficar reta?',
    hint: 'Passe uma maçã por vez e olhe os dois pratos.',
    config: {
      mechanic: 'balanca',
      left: 8,
      right: 2,
      card: {
        options: [
          { kind: 'numero', value: 6 },
          { kind: 'numero', value: 2 },
          { kind: 'numero', value: 3 },
        ],
        toyPrompt: 'Passe maçãs de um prato para o outro até a balança ficar reta.',
      },
    },
    solution: {
      mechanic: 'balanca',
      explanation: 'Isso! Passam três. Cada prato fica com cinco maçãs.',
      card: {
        answer: 2,
        reasons: [
          'Seis é o que um prato tem a mais. Se passar tudo, o outro lado fica pesado.',
          'Passando duas, fica seis de um lado e quatro do outro.',
          '',
        ],
      },
    },
  },
  {
    id: 'juntar',
    title: 'O caminho da pipoca',
    skill: 'f-caminho',
    prompt:
      'O Zappy vai buscar pipoca. As setas dizem: cima, direita, direita, direita, cima. Onde está a pipoca?',
    hint: 'Ponha o dedo no Zappy e ande uma casa para cada seta.',
    config: {
      mechanic: 'caminho',
      columns: 6,
      rows: 4,
      start: { x: 1, y: 3 },
      rocks: [{ x: 2, y: 3 }],
      maxCommands: 5,
      given: ['up', 'right', 'right', 'right', 'up'],
      card: {
        options: [
          { kind: 'casa', x: 4, y: 1 },
          { kind: 'casa', x: 4, y: 2 },
          { kind: 'casa', x: 3, y: 1 },
        ],
        toyPrompt: 'As setas já estão prontas. Aperte Voar e veja onde o Zappy para.',
      },
    },
    solution: {
      mechanic: 'caminho',
      goal: 'reach',
      explanation: 'Isso! Uma casa para cima, três para a direita e mais uma para cima.',
      card: {
        answer: 0,
        reasons: [
          '',
          'Falta andar a última seta, para cima.',
          'São três setas para a direita. Você andou duas.',
        ],
      },
    },
  },
  {
    id: 'padrao',
    title: 'O dia da feira',
    skill: 'f-tempo',
    prompt: 'Hoje é quinta. A feira volta daqui a quatro dias. Em que dia ela volta?',
    hint: 'Hoje não conta. Ande quatro dias, começando na sexta.',
    config: {
      mechanic: 'roda',
      start: 4,
      label: 'hoje',
      steps: 4,
      card: {
        options: [
          { kind: 'dia', day: 0 },
          { kind: 'dia', day: 1 },
          { kind: 'dia', day: 2 },
        ],
        toyPrompt: 'O Zappy está na quinta. Ande quatro dias e toque no dia da feira.',
      },
    },
    solution: {
      mechanic: 'roda',
      answer: 1,
      explanation: 'Isso! Sexta, sábado, domingo, segunda. A feira volta na segunda.',
      card: {
        answer: 1,
        reasons: [
          'Domingo é daqui a três dias. Hoje não conta.',
          '',
          'Terça é daqui a cinco dias.',
        ],
      },
    },
  },
  {
    id: 'posicao',
    title: 'O saquinho da sorte',
    skill: 'f-chance',
    prompt:
      'O Zappy vai tirar sem olhar. A estrela talvez saia. A lua nunca sai. Qual é o saquinho?',
    hint: 'Se a lua nunca sai, ela não pode estar no saquinho.',
    config: {
      mechanic: 'pergunta',
      cena: {
        quadros: [
          { tipo: 'figuras', selo: 'talvez', itens: [{ figura: 'estrela' }] },
          { tipo: 'figuras', selo: 'nunca', itens: [{ figura: 'lua' }] },
        ],
      },
      cartas: [
        {
          fala: 'Saquinho com estrelas e luas.',
          desenho: {
            tipo: 'figuras',
            saquinho: true,
            itens: [
              { figura: 'estrela', quantas: 2 },
              { figura: 'lua', quantas: 2 },
            ],
          },
        },
        {
          fala: 'Saquinho com estrelas e bolas.',
          desenho: {
            tipo: 'figuras',
            saquinho: true,
            itens: [
              { figura: 'estrela', quantas: 2 },
              { figura: 'bola', quantas: 2 },
            ],
          },
        },
        {
          fala: 'Saquinho só com bolas.',
          desenho: { tipo: 'figuras', saquinho: true, itens: [{ figura: 'bola', quantas: 4 }] },
        },
      ],
    },
    solution: {
      mechanic: 'pergunta',
      certa: 1,
      porques: [
        'Neste tem lua. Então ela pode sair.',
        '',
        'Neste não tem estrela. Então ela nunca sai.',
      ],
      explanation:
        'Isso! Tem estrela e tem bola: a estrela talvez saia. Não tem lua: ela nunca sai.',
    },
  },
  {
    id: 'completar',
    title: 'O lanche da feira',
    skill: 'f-pistas',
    prompt:
      'Três bichos vão lanchar. O gato está no meio. O coelho não está perto da janela. Quem está perto da janela?',
    hint: 'Ponha o gato no meio. Depois veja onde o coelho pode ficar.',
    config: {
      mechanic: 'casas',
      mode: 'cadeiras',
      items: ['coelho', 'gato', 'cachorro'],
      clues: [
        { item: 'gato', rule: 'em', slot: 1 },
        { item: 'coelho', rule: 'nao_em', slot: 0 },
      ],
      card: {
        options: [
          { kind: 'pessoas', ids: ['gato'] },
          { kind: 'pessoas', ids: ['coelho'] },
          { kind: 'pessoas', ids: ['cachorro'] },
        ],
        toyPrompt: 'Ponha os três bichos nas cadeiras. Siga as pistas.',
      },
    },
    solution: {
      mechanic: 'casas',
      slots: [2, 1, 0],
      explanation: 'Isso! O gato fica no meio e o coelho, longe da janela. Sobra o cachorro.',
      card: {
        answer: 2,
        reasons: ['O gato está no meio.', 'A pista diz que o coelho não está perto da janela.', ''],
      },
    },
  },
]

export const slug = 'matematica-faisca-desafio-final'
const title = 'A feira das brincadeiras'
const objective =
  'Usar o que você descobriu em Matemática para resolver seis brincadeiras da feira.'
const namespace = 'sistemazero.matematica.olimpica'
const supports = [
  'Ouvir, apontar ou falar. Um adulto pode tocar na escolha indicada pela criança.',
  'Abrir o Testar para mexer no brinquedo antes de escolher.',
]
const steps = situacoes.map((q) => ({
  key: q.id,
  title: q.title,
  learnerDocument: null,
  workspace: {
    kind: 'interactive',
    interaction: {
      version: 1,
      kind: 'faisca_game',
      prompt: q.prompt,
      hints: [q.hint],
      config: q.config,
      solution: q.solution,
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
    learner: libraryLearnerName(slug),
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
          'Vamos à feira das brincadeiras! São seis histórias, uma de cada vez. Ouça, olhe o desenho e toque numa carta. Pode tentar quantas vezes quiser.',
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
          secondaryAreas: ['ma-localizacao-caminhos', 'pc-logica-decisoes'],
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
          interactionPolicy: { mode: 'mastery' },
          audience,
          devices: ['desktop', 'tablet', 'phone'],
          format: 'solve',
          authorialContribution: 'Mostrar a escolha e contar como pensou.',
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
