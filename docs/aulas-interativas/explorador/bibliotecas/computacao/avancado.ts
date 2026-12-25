/** bun docs/aulas-interativas/explorador/bibliotecas/computacao/avancado.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  evidence,
  games,
  missions,
  words,
} from '../../../../../packages/community-kids/public/computacao-explorador/avancado/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const key = 'computacao-explorador-avancado'
const sourceNamespace = 'informach.computacao'
const temas = [
  ['sino', 'pc-repeticao', 'Testar uma condição de parada perto, longe e já na partida.'],
  [
    // A chave já identifica as tentativas da atividade. O título visível vem do roteiro.
    'dupla',
    'pc-repeticao',
    'Dividir a missão em partes, testar a direção e reunir o caminho e o toque.',
  ],
  [
    'tucano',
    'pc-codigos-maquinas',
    'Representar uma história em som, imagem e texto e alterar apenas o texto.',
  ],
  [
    'busca',
    'pc-codigos-maquinas',
    'Pesquisar em duas ferramentas locais e comparar pistas. O uso de navegadores reais pode ser observado à parte com um adulto.',
  ],
  [
    'album',
    'pc-logica-decisoes',
    'Limitar o público de uma foto, respeitar a recusa do colega e prever o que um repasse revela.',
  ],
  [
    'show',
    'pc-repeticao',
    'Dividir um show em partes, escolher o que faz parte dele e refazer só a parte que falhou.',
  ],
  [
    'ajudante',
    'pc-logica-decisoes',
    'Comparar a figura do ajudante com o pedido e decidir se ela serve, parte por parte.',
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
  const exact = (labels: Record<string, string>, sequence: string[]) =>
    order(labels, { mode: 'exact', order: sequence })
  switch (i) {
    case 0:
      if (!j) return choice('bell', { bell: words.bell, flag: words.flag })
      if (j === 1) return choice('bell', { two: words.two, bell: words.bell })
      return choice('look', { walk: words.walk, look: words.look })
    case 1: {
      if (!j)
        return exact({ ring: words.ring, home: words.home, go: words.go, turn: words.turn }, [
          'turn',
          'go',
          'ring',
          'home',
        ])
      return choice(
        j === 1 ? 'right-last' : 'left-last',
        {
          'left-each': 'Para a esquerda e tocar a cada passo',
          'right-last': 'Para a direita e tocar na chegada',
          'right-each': 'Para a direita e tocar a cada passo',
          'left-last': 'Para a esquerda e tocar na chegada',
        },
        j === 1
          ? 'O sino está à direita. Como chegar e tocar só uma vez?'
          : 'O sino passou para a esquerda. Como chegar e tocar só uma vez?',
      )
    }
    case 2: {
      if (!j)
        return choice('sound', { picture: words.picture, text: words.text, sound: words.sound })
      if (j === 1)
        return order(
          {
            apple: words.apple,
            grape: words.grape,
            banana: words.banana,
            picture: 'Guardar a imagem',
            sound: 'Guardar o som',
            text: 'Guardar o texto',
          },
          {
            mode: 'precedence',
            constraints: ['apple', 'grape', 'banana'].flatMap((f) =>
              ['picture', 'text', 'sound'].map((k) => [f, k]),
            ),
          },
          'Coloque a fruta escolhida primeiro e depois as outras duas. Guarde a história nos três formatos, em qualquer ordem.',
        )
      return order(
        {
          picture: 'Ver a cor na imagem',
          text: 'Abrir o texto',
          saw: words.saw,
          picked: words.picked,
        },
        {
          mode: 'precedence',
          constraints: [
            ['picture', 'text'],
            ['text', 'saw'],
            ['text', 'picked'],
          ],
        },
        'Abra a imagem e depois o texto. Coloque primeiro a palavra escolhida para substituir “encontrou” e por último a outra palavra.',
      )
    }
    case 3:
      if (j < 2)
        return choice('toucan-food-fruit', {
          'toucan-food-fish': 'Tucano · Comida · Peixes',
          'toucan-food-fruit': 'Tucano · Comida · Frutas',
          'macaw-food-fruit': 'Arara · Comida · Frutas',
        })
      return choice('macaw-nest-hollow', {
        'macaw-nest-branch': 'Na árvore, num galho',
        'macaw-nest-hollow': 'Na árvore, no oco',
        'macaw-nest-sand': 'Na areia',
      })
    case 4:
      if (!j)
        return choice('classroom', { me: words.me, classroom: words.classroom, all: words.all })
      if (j === 1)
        return choice('crop-classroom', {
          'restore-classroom': 'Mostrar o Dedé à turma',
          'crop-all': 'Tirar o Dedé e mostrar a todos',
          'crop-classroom': 'Tirar o Dedé e mostrar à turma',
        })
      return choice('cover-family-drawing', {
        'cover-family-drawing': 'Placa coberta, só família. No repasse ainda se vê o desenho.',
        'cover-family-address': 'Placa coberta, só família. No repasse ainda se vê o endereço.',
        'uncover-all-address': 'Placa visível para todos, com o endereço.',
      })
    case 5:
      if (!j)
        return exact(
          {
            tostar: words.tostar,
            pinklight: words.pinklight,
            bluelight: words.bluelight,
            toflag: words.toflag,
          },
          ['toflag', 'bluelight', 'tostar', 'pinklight'],
        )
      if (j === 1)
        return choice('path-lights-song', {
          'path-lights': 'Andar até a estrela e acender as luzes',
          'path-lights-song': 'Andar até a estrela, acender as luzes e tocar a música',
          'path-lights-song-snack': 'Andar, acender as luzes, tocar a música e comer um lanche',
          'path-song-reading': 'Andar, tocar a música e ler um livro',
        })
      return choice(
        'star-last-songlast',
        {
          'flag-last-songlast': 'Parar na bandeira e acender as luzes na chegada',
          'star-last-songlast': 'Deixar o caminho e o som e acender as luzes na chegada',
          'star-last-songeach': 'Acender as luzes na chegada e tocar a música a cada passo',
          'star-before-songlast': 'Deixar o plano como está',
        },
        'O robô chegou à estrela e a música tocou na chegada. As luzes acenderam antes de ele sair. O que refazer?',
      )
    case 6:
      if (!j)
        return choice('avenao-frutasim', {
          'avesim-frutasim': 'A ave é um tucano, e a fruta é uma banana.',
          'avesim-frutanao': 'A ave é um tucano, e a fruta não é uma banana.',
          'avenao-frutanao': 'A ave não é um tucano, e a fruta não é uma banana.',
          'avenao-frutasim': 'A ave não é um tucano, e a fruta é uma banana.',
        })
      if (j === 1)
        return choice('figb', {
          figa: 'Figura 1: tucano com banana',
          figb: 'Figura 2: tucano com maçã',
          figc: 'Figura 3: arara com maçã',
        })
      return choice(
        'macaw-grape-outrafruta',
        {
          'macaw-grape-serve': 'Pedir arara e uva. A figura serve.',
          'macaw-grape-outrafruta': 'Pedir arara e uva. A figura não serve, a fruta é outra.',
          'macaw-grape-outraave': 'Pedir arara e uva. A figura não serve, a ave é outra.',
          'toucan-grape-serve': 'Pedir tucano e uva. A figura serve.',
        },
        'A história diz que a arara encontrou um cacho de uvas. O ajudante mostrou uma arara com uma maçã. Qual é o pedido, e a figura serve?',
      )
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
    title: 'Computação • Explorador • Avançado',
    description:
      'Parque das Descobertas para crianças de 7 e 8 anos. Sete missões sobre repetição com condição, decomposição, formatos de arquivo, pesquisa, privacidade e como conferir o que o computador sugere.',
    curriculumFramework: 'BNCC',
    learner: libraryLearnerName(key),
  },
  activities: games.map((game, i) => {
    const [slug, primaryArea, goal] = temas[i]!
    const steps = game.rounds.map((row) => row[0]!)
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
        criteria: steps.map((_, j) => ({
          key: criteria[j],
          statement: evidence[i]![j],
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
              difficulty: { from: 'advanced', to: 'advanced' },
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
            title: 'Explorar o parque',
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
            alternatives: [
              // No ajudante, a criança faz tudo sozinha.
              i === 6 ? 'Escolher com o teclado.' : 'Apontar e pedir que um adulto toque.',
            ],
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
    materializeActivityManifestContent(item.content, () => randomUUID()),
    manifest.library,
  )
  if (issues.length) throw Error(JSON.stringify(issues))
}
function save(name: string, value: unknown) {
  writeFileSync(join(import.meta.dir, name + '.json'), JSON.stringify(value, null, 2) + '\n')
}
save('avancado', manifest)
save('mapa-avancado', {
  biblioteca: key,
  versao: 1,
  paradas: games.map((game, i) => ({
    numero: i + 1,
    atividade: manifest.activities[i]?.key,
    titulo: game.title,
    bncc: game.bncc.split(' · '),
    rodadas: game.rounds.map((row) => row[0]),
    evidencias: evidence[i],
  })),
})
