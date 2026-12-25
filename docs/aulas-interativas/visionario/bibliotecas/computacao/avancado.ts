/** bun docs/aulas-interativas/visionario/bibliotecas/computacao/avancado.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  answers,
  evidence,
  games,
  sequences,
} from '../../../../../packages/community-kids/public/computacao-visionario/avancado/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const key = 'computacao-visionario-avancado'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'gerador',
    'pc-algoritmos-sequencia',
    'Gerar regras de validação a partir de uma descrição e distinguir um ajuste de dados de uma alteração de programa.',
  ],
  [
    'limites',
    'pc-logica-decisoes',
    'Distinguir o que dá para automatizar, o que demora demais e o que nenhum programa consegue decidir em todos os casos.',
  ],
  [
    'irrigacao',
    'pc-codigos-maquinas',
    'Programar a irrigação com dois limites de umidade, simular o circuito e testar uma parada segura.',
  ],
  [
    'projeto',
    'pc-algoritmos-sequencia',
    'Organizar entregas por dependência, incorporar uma revisão simulada e justificar a alteração do cronograma.',
  ],
  [
    'defesa',
    'pc-dados-organizados',
    'Usar medições e testes para responder a objeções e negociar uma proposta com um conselho simulado.',
  ],
  [
    'direitos',
    'pc-logica-decisoes',
    'Verificar autoria, licença, finalidade e autorização antes de publicar uma montagem.',
  ],
  [
    'exposicao',
    'pc-dados-organizados',
    'Produzir uma exposição acessível com ilustração, dados e transcrição, testar a navegação e publicá-la localmente.',
  ],
] as const
// O identificador registra os valores dos controles na ordem dos campos.
const planos: Record<number, Record<string, string>> = {
  '0': {
    '1-0': 'Título em texto e vagas em número inteiro',
    '0-1': 'Título em número inteiro e vagas em texto',
    '1-1': 'Ambos em texto',
    '1-2': 'Título em texto e vagas em qualquer número',
  },
  '1': {
    '8': '8 vagas',
    '9': '9 vagas',
    '10': '10 vagas',
  },
  '2': {
    '7-7': '7 pessoas, limite 7',
    '7-9': '7 pessoas, limite 9',
    '5-9': '5 pessoas, limite 9',
  },
  '3': {
    '0-2-1': 'Votada dá, bonita falta definir, 25 cidades demora demais',
    '0-0-1': 'Votada dá, bonita dá, 25 cidades demora demais',
    '0-2-0': 'Votada dá, bonita falta definir, 25 cidades dá',
  },
  '4': {
    '0-1-1': 'A termina, B e C nunca terminam',
    '0-2-2': 'A termina, B e C não dá para saber',
    '0-0-0': 'Os três terminam',
  },
  '5': {
    '0-1': 'Acerta sempre, avisa quando não sabe',
    '1-0': 'Acerta muitas vezes, dá um palpite quando não sabe',
    '1-1': 'Acerta muitas vezes, avisa e pede revisão quando não sabe',
  },
  '6': {
    '0-0': 'Sonda e lâmpada',
    '1-1': 'Relógio e bomba',
    '0-1': 'Sonda e bomba',
  },
  '7': {
    '35-50': '35% e 50%',
    '35-55': '35% e 55%',
    '30-55': '30% e 55%',
  },
  '8': {
    '1-0': 'Desligar e aguardar leitura válida',
    '0-0': 'Manter estado até a leitura',
    '1-1': 'Desligar por um minuto',
    '1-2': 'Desligar e ligar assim que o sinal voltar',
  },
  '10': {
    '1-1': 'Nova versão, minha medição',
    '0-0': 'Sobrescrever, medição de Debinha',
    '1-0': 'Nova versão, medição de Debinha',
  },
  '11': {
    '2-0': 'Adiar animação sem rever o compromisso',
    '2-1': 'Adiar animação e justificar',
    '0-1': 'Adiar teste e justificar',
  },
  '12': {
    '20-0': '20 L neste teste',
    '30-0': '30 L neste teste',
    '30-1': '30 L em toda estação',
  },
  '13': {
    '0-0': 'Sonda sem sinal, e o robô é seguro',
    '1-1': 'Sonda presa em 20%, e falta esse teste',
    '1-0': 'Sonda presa em 20%, e o robô é seguro',
    '1-2': 'Sonda presa em 20%, e falta testar a sonda sem sinal',
  },
  '14': {
    '1-1-1': 'Um canteiro com vistoria e ampliação imediata',
    '1-1-0': 'Um canteiro com vistoria e nova medição antes de ampliar',
  },
  '15': {
    '0-0': 'Só autora e aviso da alteração',
    '1-1': 'Crédito completo sem aviso',
    '1-0': 'Crédito completo com aviso da alteração',
  },
  '16': {
    '0-0': 'Desenho, e propaganda liberada',
    '0-1': 'Desenho, e propaganda só com nova autorização',
    '1-1': 'Retrato, e propaganda só com nova autorização',
  },
  '17': {
    '1-0': 'Sala local e retirada registrada',
    '0-0': 'Site aberto e retirada registrada',
    '1-1': 'Sala local, e retirada só com o motivo',
  },
  '18': {
    '1-1': 'Economia permanente com crédito',
    '0-0': 'Resultado do piloto sem crédito',
    '0-1': 'Resultado do piloto com crédito',
  },
  '19': {
    '1-1': 'Diferença com descrição por cor',
    '1-0': 'Diferença com valores dos dois métodos',
    '0-0': 'Consumo de 30 L com os dois valores',
  },
  '20': {
    '0': 'Site aberto',
    '1': 'Sala local',
    '2': 'Rede social da escola',
  },
}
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
  const m = i * 3 + j
  const indices = answers[m]!
  const blocks = (sequences as Record<number, string[]>)[m]
  if (blocks) return order(blocks, indices)
  const labels = Object.entries(planos[m]!).map(([key, label]) => ['plano-' + key, label])
  return choice('plano-' + indices.join('-'), Object.fromEntries(labels))
}
const manifest = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace,
  key,
  contentVersion: 1,
  library: {
    slug: key,
    title: 'Computação • Visionário • Avançado',
    description:
      'Mostra Sustentável para 15 a 17 anos. Programe um robô, avalie limites da automação e defenda uma proposta com dados em uma exposição digital.',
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
          ageBand: 'visionario',
          levels: { from: 10, to: 12 },
          suggestedAges: { from: 15, to: 17 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'visionario',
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
            title: 'Explorar a Mostra Sustentável',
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
