/** bun docs/aulas-interativas/construtor/bibliotecas/computacao/intermediario.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  asks,
  evidence,
  games,
} from '../../../../../packages/community-kids/public/computacao-construtor/intermediario/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const key = 'computacao-construtor-intermediario'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'esteira',
    'pc-algoritmos-sequencia',
    'Prever a saída, criar uma regra de seleção e repeti-la em cada caixa de uma nova fila.',
  ],
  ['portas', 'pc-logica-decisoes', 'Combinar E, OU e NÃO para aplicar três políticas de entrada.'],
  [
    'pontes',
    'pc-dados-organizados',
    'Construir um grafo, remover duas ligações e verificar caminhos e destinos acessíveis.',
  ],
  [
    'sinais',
    'pc-codigos-maquinas',
    'Codificar um desenho, editar um sinal e reconstruir a mensagem recebida.',
  ],
  [
    'paleta',
    'pc-codigos-maquinas',
    'Representar pixels com bits e misturar três canais de cor por coordenadas.',
  ],
  [
    'pesquisa',
    'pc-dados-organizados',
    'Limitar a coleta de votos, a transferência, o acesso e o tempo de guarda dos dados.',
  ],
  [
    'creditos',
    'pc-logica-decisoes',
    'Respeitar as permissões de imagem e som e publicar os créditos de uma adaptação.',
  ],
  [
    'copias',
    'pc-codigos-maquinas',
    'Distinguir o armazenamento local do remoto e atualizar a cópia correta ao reconectar.',
  ],
  [
    'impressao',
    'pc-algoritmos-sequencia',
    'Organizar os pedidos de dois aplicativos e retomar a impressão sem duplicar a fila.',
  ],
  [
    'cabine',
    'pc-codigos-maquinas',
    'Explicar como o sistema operacional coordena o uso dos recursos pelos aplicativos.',
  ],
  [
    'bordado',
    'pc-algoritmos-sequencia',
    'Prever, montar e consertar um programa com uma repetição dentro de outra.',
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
      if (!j)
        return choice('box-a', {
          'box-c': 'Só a pesada fechada',
          'box-a': 'Só a leve fechada',
          'box-ac': 'As duas fechadas',
        })
      if (j === 1)
        return choice('run-010', {
          'run-000': 'Só a primeira, leve E fechada segue',
          'run-110': 'Cada caixa leve OU fechada segue',
          'run-010': 'Cada caixa leve E fechada segue',
          'run-011': 'Cada caixa leve E fechada vai para revisão',
        })
      return choice('sensor-01-0', {
        'sensor-00-1': 'Leve E aberta, passa B',
        'sensor-01-0': 'Leve E NÃO aberta, passa A',
        'sensor-11-0': 'Leve OU NÃO aberta, só A passa',
      })
    case 1:
      if (!j)
        return choice('gate-0-a', {
          'gate-1-abc': 'OU, entram A, B e C',
          'gate-0-a': 'E, entra A',
          'gate-0-b': 'E, entra B',
        })
      if (j === 1)
        return choice('gate-1-abc', {
          'gate-1-bc': 'OU, entram B e C',
          'gate-0-a': 'E, entra A',
          'gate-1-abc': 'OU, entram A, B e C',
        })
      return choice('gate-11-bc', {
        'gate-11-bc': 'OU e NÃO vencida, entram B e C',
        'gate-10-a': 'OU e vencida, entra A',
        'gate-11-abc': 'OU e NÃO vencida, entram A, B e C',
      })
    case 2:
      if (!j)
        return choice('roads-abacbdcd', {
          'roads-abacbd': 'AB, AC, BD',
          'roads-abacbdcd': 'AB, AC, BD, CD',
          'roads-abadbdcd': 'AB, AD, BD, CD',
        })
      if (j === 1) return exact({ d: 'Feira', a: 'Escola', c: 'Parque' }, ['a', 'c', 'd'])
      return choice('cut-bc', {
        'cut-bcd': 'Biblioteca, parque e feira',
        'cut-b': 'Só biblioteca',
        'cut-bc': 'Biblioteca e parque',
      })
    case 3:
      if (!j)
        return choice('bits-101000101', {
          'bits-101010101': '101 / 010 / 101',
          'bits-101000101': '101 / 000 / 101',
          'bits-100000000': '100 / 000 / 000',
        })
      return choice('bits-101010101', {
        'bits-101000101': 'Quatro cantos',
        'bits-111010111': 'Linhas de cima e de baixo, mais o centro',
        'bits-101010101': 'Quatro cantos e centro',
      })
    case 4:
      if (!j)
        return choice('letras-67-65-66-65', {
          'letras-67-66-65-65': '67, 66, 65, 65',
          'letras-67-65-66-65': '67, 65, 66, 65',
          'letras-65-66-67-68': '65, 66, 67, 68',
        })
      if (j === 1)
        return choice('pixel-1-255-255-0', {
          'pixel-3-255-255-0': 'Linha 2, coluna 1, amarelo',
          'pixel-1-255-255-0': 'Linha 1, coluna 2, vermelho e verde no máximo',
          'pixel-1-255-0-0': 'Linha 1, coluna 2, só vermelho',
        })
      return choice('pixel-4-255-128-0', {
        'pixel-4-255-255-0': 'Centro amarelo',
        'pixel-1-255-128-0': 'Topo laranja',
        'pixel-4-255-128-0': 'Centro laranja, RGB 255, 128, 0',
      })
    case 5:
      if (!j)
        return choice('plan-10', {
          'plan-00': 'Nome e voto opcional',
          'plan-10': 'Só voto opcional',
          'plan-11': 'Só voto obrigatório',
        })
      if (j === 1)
        return choice('plan-01', {
          'plan-11': 'Link público enviado à equipe',
          'plan-00': 'Pasta protegida para a escola',
          'plan-01': 'Pasta protegida para a equipe',
        })
      return choice('plan-01', {
        'plan-01': 'Totais e descarte após conferir',
        'plan-00': 'Totais e guarda permanente',
        'plan-11': 'Lista de votos e descarte após conferir',
      })
    case 6:
      if (!j) return choice('work-0', { 'work-1': 'Maçã da Helena', 'work-0': 'Flor da Debinha' })
      if (j === 1)
        return choice('work-3', { 'work-3': 'Batida do Dedé', 'work-2': 'Sinos do Júlio' })
      return choice('credit-10', {
        'credit-00': 'Helena e Dedé',
        'credit-11': 'Debinha e Júlio',
        'credit-10': 'Debinha e Dedé',
      })
    case 7:
      if (!j)
        return choice('online-1-1', {
          'online-1-0': 'Só no computador',
          'online-1-1': 'Versão 1 no computador e no servidor',
        })
      if (j === 1)
        return choice('offline-2-1', {
          'offline-2-1': 'Só a cópia local mudou',
          'offline-1-2': 'Só a remota mudou',
          'offline-1-1': 'Nenhuma mudou',
        })
      return choice('online-2-2', {
        'online-1-1': 'Ambas sem estrela',
        'online-2-2': 'Ambas com estrela',
        'online-2-1': 'A estrela ficou só no computador',
      })
    case 8:
      if (!j)
        return exact({ printer: 'Impressora', os: 'Sistema operacional', app: 'Aplicativo' }, [
          'app',
          'os',
          'printer',
        ])
      if (j === 1) return exact({ invite: 'Convite', poster: 'Cartaz' }, ['poster', 'invite'])
      return choice('resume', {
        empty: 'Retomar sem papel',
        resume: 'Repor e retomar o original',
        duplicate: 'Enviar um segundo pedido',
        paused: 'Apenas repor o papel',
      })
    case 9:
      if (!j)
        return choice('match-10', {
          'match-00': 'Ambos usam microfone',
          'match-01': 'Foto usa microfone, gravador usa câmera',
          'match-10': 'Foto usa câmera, gravador usa microfone',
        })
      if (j === 1)
        return exact({ record: 'Vídeo usa', wait: 'Vídeo espera', release: 'Foto libera' }, [
          'wait',
          'release',
          'record',
        ])
      return choice('match-011', {
        'match-001': 'Aplicativo permite a câmera',
        'match-011': 'Aplicativo cria a moldura, sistema permite o acesso e organiza a fila',
        'match-111': 'Sistema faz tudo',
      })
    case 10:
      if (!j)
        return choice('pontos-8', {
          'pontos-6': '6 pontos',
          'pontos-7': '7 pontos',
          'pontos-8': '8 pontos',
          'pontos-12': '12 pontos',
        })
      if (j === 1)
        return choice('bordado-011', {
          'bordado-001': 'A bolinha e o triângulo dentro',
          'bordado-011': 'Só a bolinha dentro',
          'bordado-010': 'A bolinha e a nova fileira dentro',
        })
      return choice('bordado-011', {
        'bordado-001': 'O ponto e a descida dentro',
        'bordado-010': 'O ponto e a volta ao começo dentro',
        'bordado-011': 'Só o ponto dentro',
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
    title: 'Computação · Construtor · Intermediário',
    description:
      'Oficina da Feira para 9 e 10 anos. Programe uma esteira, trace caminhos, transmita desenhos e organize o uso dos equipamentos.',
    curriculumFramework: 'BNCC',
    learner: libraryLearnerName(key),
  },
  activities: games.map((game, i) => {
    const [slug, primaryArea, goal] = temas[i]!
    const steps = game.rounds.map((row) => row[0]!)
    const criteria = steps.map((_, j) => 'rodada-' + (j + 1))
    const ask = asks[i]!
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
          ageBand: 'construtor',
          levels: { from: 3, to: 5 },
          suggestedAges: { from: 9, to: 10 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'construtor',
              topic: 'Computação',
              difficulty: { from: 'intermediate', to: 'intermediate' },
              status: 'reviewed',
              rationale: game.adult,
              objective: goal,
              prerequisites: [
                'Ler instruções curtas com apoio da narração e localizar uma célula pela linha e pela coluna.',
              ],
              supports: ['Figuras, instruções faladas e dicas para testar outra vez.'],
              rubricVersion: 1,
            },
          ],
        },
        variants: [
          {
            key: 'jogar',
            title: 'Explorar a oficina',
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
            alternatives: ['Usar os controles da tela para fazer uma escolha por vez.'],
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
save('intermediario', manifest)
save('mapa-intermediario', {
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
