/** bun docs/aulas-interativas/inventor/bibliotecas/computacao/basico.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  evidence,
  games,
} from '../../../../../packages/community-kids/public/computacao-inventor/basico/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'
import { respostasDaRodada } from './rodadas'

const key = 'computacao-inventor-basico'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'placar',
    'pc-algoritmos-sequencia',
    'Classificar entradas e saída, programar uma soma com repetição e condição e corrigir o início da segunda partida.',
  ],
  [
    'pacotes',
    'pc-codigos-maquinas',
    'Distribuir os pacotes entre roteadores, recompor uma imagem pela numeração e pedir apenas a parte ausente.',
  ],
  [
    'revisao',
    'pc-dados-organizados',
    'Comparar duas telas para reproduzir uma falha e comunicar o resultado com uma proposta de revisão respeitosa.',
  ],
  [
    'opinioes',
    'pc-logica-decisoes',
    'Reconhecer razões diferentes, defender uma posição sem ataque e testar se a chegada preserva a leitura do placar.',
  ],
  [
    'entrada-saida',
    'pc-dados-organizados',
    'Separar entradas e saídas de um problema, descobrir por testes a regra de uma máquina e corrigir o tipo de um dado.',
  ],
  [
    'solucao',
    'pc-algoritmos-sequencia',
    'Descrever uma solução com precisão: ordenar os passos, completar o que falta e escolher a explicação que serve para qualquer quantidade.',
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

  const nova = respostasDaRodada(games[i]!, j)
  if (nova) return choice(nova.certa, nova.opcoes)
  switch (i) {
    case 0:
      if (!j)
        return choice('types-012021-1', {
          'types-012021-1':
            'Apelidos como texto, pontos como números, bônus lógico e o total como saída',
          'types-012021-0': 'O apelido como saída',
          mixed: 'Tipos de entrada trocados',
          'types-012021-2': 'O bônus como saída',
        })
      if (j === 1)
        return choice('loop-8', {
          'loop-6': 'Acumular com bônus e prever 6',
          'loop-8': 'Acumular com bônus e prever 8',
          'loop-12': 'Acumular com bônus e prever 12',
          replace: 'Substituir a soma pelo lance',
          sequence: 'Iniciar ou repetir fora de ordem',
        })
      return choice('line3-points-1', {
        'line3-points-1': 'Início da segunda partida, zerar pontos por partida',
        'line3-points-0': 'Zerar somente ao abrir',
        'line3-points-2': 'Zerar a cada lance',
        nickname: 'Zerar o apelido',
        other: 'Marcar outra linha',
      })
    case 1:
      if (!j)
        return order(
          { a: 'Via A', b: 'Via B', base: 'Receber os quatro pacotes na base' },
          {
            mode: 'precedence',
            constraints: [
              ['a', 'base'],
              ['b', 'base'],
            ],
          },
        )
      if (j === 1)
        return exact({ p4: 'Pacote 4', p2: 'Pacote 2', p1: 'Pacote 1', p3: 'Pacote 3' }, [
          'p1',
          'p2',
          'p3',
          'p4',
        ])
      return choice(
        'packet-5',
        Object.fromEntries(
          Array.from({ length: 6 }, (_, n) => ['packet-' + (n + 1), 'Reenviar pacote ' + (n + 1)]),
        ),
      )
    case 2:
      if (!j)
        return choice('ice-mobile', {
          single: 'Testar em apenas uma tela',
          'ice-mobile': 'Comparar as duas telas no gelo e reproduzir a falha no celular',
          other: 'Outra condição de teste',
        })
      if (j === 1)
        return choice('report-230', {
          'report-230': 'Contexto, observação e proposta',
          sequence: 'Contexto e observação fora de ordem',
          attack: 'Culpar a colega ou exigir uma mudança',
        })
      return choice('reply-01', {
        'reply-01': 'Confirmar a leitura no celular e propor testar o computador',
        'reply-11': 'Generalizar para qualquer aparelho',
        'reply-00': 'Deixar a tarefa para a colega',
        'reply-10': 'Generalizar e transferir a tarefa',
        untested: 'Responder sem testar a mudança',
      })
    case 3:
      if (!j)
        return choice('reasons-01', {
          'reasons-01': 'Dedé quer perceber o fim e Júlio quer ler os pontos',
          'reasons-10': 'Inverter os motivos',
          'reasons-00': 'Ambos querem perceber o fim',
          'reasons-11': 'Ambos querem ler os pontos',
        })
      if (j === 1)
        return choice('respect', {
          respect: 'Reconhecer a outra necessidade e justificar a própria escolha',
          distort: 'Atribuir outro motivo à pessoa',
          attack: 'Desqualificar a pessoa em vez de defender a proposta',
        })
      return choice('readable', {
        readable: 'Testar uma faixa ou faíscas que sinalizam a chegada e preservam a leitura',
        cover: 'Cobrir a pontuação',
        absent: 'Omitir o sinal',
        vote: 'Apenas votar ou não testar',
      })
    default:
      throw Error('Atividade sem interação')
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
    title: 'Computação • Inventor • Básico',
    description:
      'Rali Lunar para 11 e 12 anos. Programe e depure um placar, reconstrua uma foto enviada em pacotes e teste ideias com colegas simulados.',
    curriculumFramework: 'BNCC',
    learner: libraryLearnerName(key),
  },
  activities: games.map((game, i) => {
    const [slug, primaryArea, goal] = temas[i]!
    const steps = game.rounds.map((row) => row[0]!)
    const criteria = steps.map((_, j) => 'rodada-' + (j + 1))
    const ask = game.ask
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
          ageBand: 'inventor',
          levels: { from: 6, to: 7 },
          suggestedAges: { from: 11, to: 12 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'inventor',
              topic: 'Computação',
              difficulty: { from: 'basic', to: 'basic' },
              status: 'reviewed',
              rationale: game.adult,
              objective: goal,
              prerequisites: [
                'Ler instruções curtas, comparar informações e somar números naturais pequenos.',
              ],
              supports: ['Figuras, instruções faladas e dicas para testar outra vez.'],
              rubricVersion: 1,
            },
          ],
        },
        variants: [
          {
            key: 'jogar',
            title: 'Explorar o Rali Lunar',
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
    rodadas: game.rounds.map((row) => row[0]),
    evidencias: evidence[i],
  })),
})
