/** bun docs/aulas-interativas/arquiteto/bibliotecas/computacao/avancado.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  evidence,
  games,
  tasks,
} from '../../../../../packages/community-kids/public/computacao-arquiteto/avancado/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'
import { respostasDaRodada } from '../../../inventor/bibliotecas/computacao/rodadas'

const key = 'computacao-arquiteto-avancado'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'rede',
    'pc-algoritmos-sequencia',
    'Programar a busca em largura e coordenar duas rotas sem disputar um corredor no mesmo turno.',
  ],
  [
    'pastas',
    'pc-algoritmos-sequencia',
    'Construir e acompanhar uma contagem recursiva com arquivos, pastas vazias e subpastas.',
  ],
  [
    'modulos',
    'pc-algoritmos-sequencia',
    'Decompor a inscrição e aplicar a mesma função a salas e filas de tamanhos diferentes.',
  ],
  [
    'bilheterias',
    'pc-codigos-maquinas',
    'Distinguir operações independentes, concorrência pela última vaga e atraso de sincronização.',
  ],
  [
    'ar',
    'pc-dados-organizados',
    'Relacionar registros ambientais e calcular a média e a cobertura sem confundir uma leitura ausente com zero.',
  ],
  [
    'acesso',
    'pc-logica-decisoes',
    'Cruzar mapa e vistoria, filtrar trajetos sem degraus e rever a rota após uma obra simulada.',
  ],
  [
    'grafico',
    'pc-dados-organizados',
    'Comparar fontes, identificar viés e corrigir a escala e o título de um gráfico de entradas.',
  ],
  [
    'bairro',
    'pc-dados-organizados',
    'Distinguir dados públicos de uma vistoria fictícia e priorizar uma intervenção com indicador verificável.',
  ],
  [
    'trabalho',
    'pc-logica-decisoes',
    'Avaliar efeitos da automação e propor acesso, revisão e formação dentro de um orçamento.',
  ],
  [
    'estrutura',
    'pc-codigos-maquinas',
    'Relacionar produção, suporte, vida útil, gasto anual, reparo e destinação responsável.',
  ],
  [
    'tempo',
    'pc-algoritmos-sequencia',
    'Somar os tempos dos corredores, achar o caminho mais rápido, ordenar as salas pela distância e refazer a conta quando um corredor fecha.',
  ],
  [
    'conversa',
    'pc-logica-decisoes',
    'Montar uma conversa em forma de árvore, testar todos os caminhos, achar a ligação que falta e calcular quantos finais cabem.',
  ],
  [
    'vagas',
    'pc-algoritmos-sequencia',
    'Montar um programa de sete blocos com repetição e decisão, prever a saída com outros pedidos e acrescentar uma contagem no lugar certo.',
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
  function order(labels: string[], indices: number[]) {
    const steps = labels.map((label, n) => ({ id: 'bloco-' + n, label }))
    return {
      ...common,
      kind: 'ordering',
      config: { steps },
      solution: { mode: 'exact', order: indices.map((n) => steps[n]!.id), explanation },
    }
  }
  const nova = respostasDaRodada(games[i]!, j)
  if (nova) return choice(nova.certa, nova.opcoes)
  const task = tasks[i * 3 + j]!
  if ('cards' in task && task.cards) return order(task.cards, task.goal)
  // O critério é a chegada das duas equipes. Há várias combinações de trajeto e espera.
  if (i === 0 && j > 0)
    return choice('chegada', {
      conflito: 'Duas equipes usam a mesma passagem no mesmo turno',
      chegada: 'As duas chegam por passagens livres em turnos compatíveis',
      ...(j === 2 ? { fechado: 'Uma equipe tenta usar o corredor fechado' } : {}),
    })
  // Para tabelas, o mapa avalia cada célula e o manifesto registra o primeiro desvio.
  if (task.fields || (i === 1 && j === 0)) {
    const labels = task.fields ?? ['soma(1)', 'soma(4)']
    const id = 'valores-' + task.goal.join('-')
    const values = task.goal.map((n, k) => labels[k] + ' · ' + (task.opts?.[n] ?? n))
    return choice(id, {
      [id]: values.join(' / '),
      ...Object.fromEntries(labels.map((label, k) => ['rever-' + k, 'Rever o valor de ' + label])),
    })
  }
  const [left, right] = task.groups!
  const leftOptions = left![1] as string[],
    rightOptions = right![1] as string[]
  const plans = leftOptions.flatMap((x, a) =>
    rightOptions.map((y, b) => ['plano-' + a + '-' + b, x + ' / ' + y]),
  )
  return choice(
    'plano-' + task.goal.join('-'),
    Object.fromEntries(plans),
    common.prompt + ' ' + left![0] + ' / ' + right![0],
  )
}
const manifest = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace,
  key,
  contentVersion: 1,
  library: {
    slug: key,
    title: 'Computação • Arquiteto • Avançado',
    description:
      'Mostra em Movimento para 13 e 14 anos. Coordene rotas e bilheterias, programe funções, analise dados públicos e proponha melhorias de acesso.',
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
          ageBand: 'arquiteto',
          levels: { from: 8, to: 9 },
          suggestedAges: { from: 13, to: 14 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'arquiteto',
              topic: 'Computação',
              difficulty: { from: 'advanced', to: 'advanced' },
              status: 'reviewed',
              rationale: game.adult,
              objective: goal,
              prerequisites: [
                'Interpretar tabelas, comparar quantidades e acompanhar uma sequência de ações.',
              ],
              supports: ['Figuras, instruções faladas e dicas para testar outra vez.'],
              rubricVersion: 1,
            },
          ],
        },
        variants: [
          {
            key: 'jogar',
            title: 'Explorar a Mostra em Movimento',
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
            alternatives: ['Usar o teclado e explicar a solução em voz alta.'],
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
