/** bun docs/aulas-interativas/explorador/bibliotecas/computacao/gerar.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  games,
  missions,
  words,
} from '../../../../../packages/community-kids/public/computacao-explorador/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const key = 'computacao-explorador-basico'
const sourceNamespace = 'informach.computacao'
const temas = [
  [
    'carteiro',
    'pc-algoritmos-sequencia',
    'Conduzir a carta com setas na tela e reconhecer o sino mesmo depois da mudança de cor.',
    ['Testar uma seta', 'Combinar três movimentos', 'Rever o caminho após a pintura'],
  ],
  [
    'mapa',
    'pc-padroes-classificacao',
    'Construir dois mapas da rua e distinguir os enfeites da pista necessária para a entrega.',
    ['Retirar as flores', 'Preservar só o sino', 'Comparar os dois mapas'],
  ],
  [
    'oficina',
    'pc-codigos-maquinas',
    'Montar, executar e corrigir uma sequência com os comandos de cada máquina.',
    ['Preparar a impressora', 'Frear na bandeira', 'Corrigir a ordem trocada'],
  ],
  [
    'computador',
    'pc-codigos-maquinas',
    'Distinguir um programa de uma peça ao criar e recuperar um desenho.',
    [
      'Escrever com o teclado',
      'Carimbar no programa de desenho',
      'Trocar a tela e recuperar a figura',
    ],
  ],
  [
    'escola',
    'pc-codigos-maquinas',
    'Escolher recursos do mesmo tablet para registrar cores e sons em diferentes lugares.',
    ['Fotografar as flores', 'Gravar o canto do pássaro', 'Combinar imagem e som'],
  ],
  [
    'numero',
    'pc-dados-organizados',
    'Relacionar um número à origem e à unidade para distinguir idade de temperatura.',
    ['Completar a idade', 'Ler a temperatura', 'Comparar duas informações'],
  ],
] as const

function interaction(i: number, j: number, row: string[]) {
  const [title, prompt, hint, explanation] = row
  const common = { version: 1, prompt: title + ' ' + prompt, hints: [hint] }
  function choice(goal: string, labels: Record<string, string>, question = common.prompt) {
    const choices = Object.entries(labels).map(([id, label]) => ({ id, label }))
    return {
      ...common,
      prompt: question,
      kind: 'choice',
      config: { choices },
      solution: {
        answerId: goal,
        explanation,
        feedbackByChoiceId: Object.fromEntries(
          choices.filter((o) => o.id !== goal).map((o) => [o.id, hint]),
        ),
      },
    }
  }
  const order = (labels: Record<string, string>, solution: object, question = common.prompt) => ({
    ...common,
    kind: 'ordering',
    prompt: question,
    config: { steps: Object.entries(labels).map(([id, label]) => ({ id, label })) },
    solution: { ...solution, explanation },
  })
  switch (i) {
    case 0:
      return {
        ...common,
        kind: 'grid_path',
        config: {
          bounds: { minX: 0, maxX: 2, minY: 0, maxY: 2 },
          start: j === 0 ? { x: 1, y: 1 } : { x: 0, y: 0 },
          target: { x: 2, y: 1 },
          obstacles: [],
          allowedCommands: ['N', 'E', 'S', 'W'],
          maxCommands: j === 0 ? 1 : 3,
        },
        solution: {
          goal: 'reach',
          explanation: j === 2 ? 'A cor mudou, mas o sino continua na mesma posição.' : explanation,
        },
      }
    case 1:
      if (j === 2)
        return choice(
          'houses-2-2',
          {
            'houses-0-0': 'Esquerda nos dois mapas',
            'houses-2-2': 'Direita nos dois mapas',
            'houses-1-1': 'Centro nos dois mapas',
            'houses-0-2': 'Esquerda no primeiro e direita no segundo',
          },
          'O sino está na casa da direita em ambos os mapas. Onde entregar a carta?',
        )
      return choice(j === 0 ? 'layers-110' : 'layers-100', {
        'layers-011': 'Cores e flores',
        'layers-111': 'Sino, cores e flores',
        'layers-100': 'Só o sino',
        'layers-010': 'Só as cores',
        'layers-110': 'Sino e cores',
        'layers-101': 'Sino e flores',
      })
    case 2:
      if (j === 1)
        return order(
          {
            stop: words.stop,
            'go-0': 'Avançar o primeiro espaço',
            'go-1': 'Avançar o segundo espaço',
          },
          { mode: 'exact', order: ['go-0', 'go-1', 'stop'] },
          'Há dois espaços até a bandeira. Como chegar e parar nela?',
        )
      return order(
        { print: words.print, paper: words.paper },
        { mode: 'exact', order: ['paper', 'print'] },
        j === 2
          ? 'Troque a ordem de andar por um comando da impressora. Como imprimir uma estrela?'
          : common.prompt,
      )
    case 3:
      if (j === 0) return choice('keyboard', { screen: words.screen, keyboard: words.keyboard })
      // A primeira figura registra a escolha livre. O último passo confirma o carimbo.
      if (j === 1)
        return order(
          { stamp: 'Carimbar a primeira figura', house: 'Casa', bird: 'Pássaro', star: 'Estrela' },
          {
            mode: 'precedence',
            constraints: [
              ['house', 'stamp'],
              ['bird', 'stamp'],
              ['star', 'stamp'],
            ],
          },
          'No programa de desenho, coloque a figura escolhida primeiro, depois as outras duas e carimbe a primeira.',
        )
      return choice('screen', {
        app: 'Reabrir o programa',
        keyboard: 'Trocar o teclado',
        screen: 'Trocar a tela',
      })
    case 4:
      if (j === 2)
        return choice('tablet-camera-mic', {
          'desktop-camera-mic': 'Computador de mesa, com foto e gravação',
          'tablet-camera-pen': 'Tablet, com foto e anotação',
          'tablet-camera-mic': 'Tablet, com foto e gravação',
          'tablet-mic-pen': 'Tablet, com gravação e anotação',
        })
      return choice(j === 0 ? 'camera' : 'mic', {
        camera: 'Tirar uma foto',
        mic: 'Gravar o som',
        pen: 'Fazer uma anotação',
      })
    case 5:
      if (j === 2)
        return choice(
          'degrees-years',
          {
            'years-degrees': '12 anos e 12 °C',
            'degrees-degrees': '12 °C e 12 °C',
            'degrees-years': '12 °C e 12 anos',
            'years-years': '12 anos e 12 anos',
          },
          'O primeiro 12 veio do termômetro e o segundo, do aniversário. Quais são as legendas?',
        )
      return choice(j === 0 ? 'years' : 'degrees', {
        years: '8 anos',
        degrees: '8 °C',
        items: '8 livros',
      })
    default:
      throw Error('Missão desconhecida')
  }
}
const manifest = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace,
  key,
  contentVersion: 1,
  library: {
    slug: key,
    title: 'Computação • Explorador • Básico',
    description:
      'Vila dos Comandos para crianças de 7 e 8 anos. Seis missões para experimentar instruções, criar mapas e desenhos, usar o tablet e interpretar dados.',
    curriculumFramework: 'BNCC',
    learner: libraryLearnerName(key),
  },
  activities: games.map((game, i) => {
    const [slug, primaryArea, goal, steps] = temas[i]!
    const criteria = steps.map((_, j) => 'rodada-' + (j + 1))
    const ask = missions[i]![1]
    return {
      sourceNamespace,
      key: key + '-' + slug,
      contentVersion: 1,
      content: {
        title: game.title,
        description: goal,
        objectives: [{ key: 'jogar', observableResult: goal, criterionKeys: criteria }],
        criteria: steps.map((step, j) => ({
          key: criteria[j],
          statement: step + '.',
          verification: 'interactive_check',
          scope: 'creator_action',
          requiresAuthorialChange: false,
          ruleRef: 'interactive-response-v1',
        })),
        skillsPracticed: ['planejar', 'testar'],
        curricularReferences: game.bncc.split(' · ').map((code) => ({
          framework: 'BNCC',
          code,
          sourceDocument:
            'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf',
          practice: 'playing',
        })),
        startingInstructions: game.rounds[0]![1],
        playtestProcedure: [],
        homeGuide: null,
        professionalGuide: null,
        homeGuidance: [game.adult, ask],
        professionalGuidance: [goal, game.adult, ask],
        record: {
          ageBand: 'explorador',
          levels: { from: 2, to: 3 },
          suggestedAges: { from: 7, to: 8 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'explorador',
              topic: 'Computação',
              difficulty: { from: 'basic', to: 'basic' },
              status: 'reviewed',
              rationale: game.adult,
              objective: goal,
              prerequisites: ['Apontar ou selecionar uma imagem com apoio, se necessário.'],
              supports: ['Figuras, instruções faladas e dicas para testar outra vez.'],
              rubricVersion: 1,
            },
          ],
        },
        variants: [
          {
            key: 'jogar',
            title: 'Explorar a vila',
            modality: 'interactive',
            interactionPolicy: { mode: 'mastery' },
            audience: 'home',
            devices: ['desktop', 'tablet', 'phone'],
            format: 'solve',
            authorialContribution:
              'Experimentar uma escolha, observar o efeito e revisar a solução.',
            requiredChanges: [],
            baseline: null,
            solution: null,
            estimatedMinutes: 6,
            prerequisites: [],
            supports: ['Figuras e voz do Zappy.'],
            alternatives: ['Apontar e pedir que um adulto toque.'],
            steps: game.rounds.map((row, j) => ({
              key: criteria[j],
              title: steps[j],
              learnerDocument: null,
              workspace: { kind: 'interactive', interaction: interaction(i, j, row) },
              criterionKeys: [criteria[j]],
              assets: [],
            })),
          },
        ],
      },
    }
  }),
})
if (manifest.kind !== 'library') throw Error()
for (const item of manifest.activities) {
  const { issues } = diagnoseActivityDraft(
    materializeActivityManifestContent(item.content, randomUUID),
    manifest.library,
  )
  if (issues.length) throw Error(JSON.stringify(issues))
}
function save(name: string, value: unknown) {
  writeFileSync(join(import.meta.dir, name + '.json'), JSON.stringify(value, null, 2) + '\n')
}
save('basico', manifest)
save('mapa-basico', {
  biblioteca: key,
  versao: 1,
  paradas: games.map((game, i) => ({
    numero: i + 1,
    atividade: manifest.activities[i]?.key,
    titulo: game.title,
    bncc: game.bncc.split(' · '),
    rodadas: temas[i]![3],
  })),
})
