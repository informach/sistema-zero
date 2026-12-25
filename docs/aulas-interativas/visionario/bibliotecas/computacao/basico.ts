/** bun docs/aulas-interativas/visionario/bibliotecas/computacao/basico.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  answers,
  evidence,
  games,
  marks,
  sequences,
} from '../../../../../packages/community-kids/public/computacao-visionario/basico/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const key = 'computacao-visionario-basico'
const sourceNamespace = 'informach.computacao'

const temas = [
  [
    'fila',
    'pc-algoritmos-sequencia',
    'Construir um modelo de fila, alterar uma entrada e confrontar a previsão com os saldos observados.',
  ],
  [
    'tempos',
    'pc-dados-organizados',
    'Filtrar registros, calcular a média sem substituir ausências por zero e comparar representações.',
  ],
  [
    'contador',
    'pc-algoritmos-sequencia',
    'Reutilizar um contador, compor filtros e testar listas vazias, cancelamentos e reentradas.',
  ],
  [
    'privacidade',
    'pc-codigos-maquinas',
    'Revisar permissões após uma atualização e reagir a uma solicitação indevida de código.',
  ],
  [
    'profissoes',
    'pc-logica-decisoes',
    'Avaliar ferramentas digitais usadas no som e na logística e distinguir medição de decisão profissional.',
  ],
  [
    'fontes',
    'pc-dados-organizados',
    'Rastrear uma notícia, comparar horários equivalentes e distinguir coincidência de causa.',
  ],
  [
    'infografico',
    'pc-dados-organizados',
    'Produzir um infográfico que explicite o fluxo, as unidades e um limite do modelo de previsão.',
  ],
  [
    'atencao',
    'pc-logica-decisoes',
    'Ajustar notificações e reprodução automática e planejar pausas para avaliar hábitos digitais.',
  ],
] as const

// Cada opção descreve uma configuração completa do simulador. As chaves usam a
// ordem dos campos da tela, precedida pelos índices dos registros marcados.
const planos: Record<number, Record<string, string>> = {
  1: {
    '7-4': '7 chegadas no T3 e 4 na fila final',
    '5-2': '5 chegadas no T3 e 2 na fila final',
    '7-2': '7 chegadas no T3 e 2 na fila final',
  },
  2: {
    '1-1': 'T2, ninguém foi atendido',
    '0-1': 'T1, ninguém foi atendido',
    '1-0': 'T2, chegou mais gente do que o previsto',
    '1-2': 'T2, a equipe atendeu mais rápido',
  },
  3: {
    '1-2': 'Norte, mais de cinco minutos',
    '1-1': 'Norte, cinco minutos ou mais',
    '2-2': 'Sul, mais de cinco minutos',
  },
  4: {
    '0-1-3-8': 'N1, N2 e N4 com média de 8 min',
    '0-1-2-4': 'N1, N2 e N3 com média de 4 min',
    '0-1-3-6': 'N1, N2 e N4 com média de 6 min',
  },
  5: { '1-3': 'Barras, N4', '1-1': 'Barras, N2', '1-5': 'Barras, S2' },
  6: {
    '1-0': 'Só válidos → Contar itens',
    '2-0': 'Tirar repetições → Contar itens',
    '0-1': 'Contar itens → Só válidos',
  },
  8: { '0-1-2': 'Saídas 0, 1 e 2', '0-2-3': 'Saídas 0, 2 e 3', '0-1-1': 'Saídas 0, 1 e 1' },
  9: { '0-1': 'Público e localização', '0-2': 'Público e legenda', '1-2': 'Localização e legenda' },
  10: {
    '1-0-0': 'Convidados, ocultar local, só ver',
    '0-0-0': 'Qualquer pessoa, ocultar local, só ver',
    '1-1-1': 'Convidados, anexar local, editar',
  },
  11: {
    '1-1': 'Denunciar e usar o suporte do aplicativo',
    '0-1': 'Responder e usar o suporte',
    '1-0': 'Denunciar e usar o contato recebido',
  },
  12: {
    '3-1': 'Ganho de 2 a 4 dB e escuta do ensaio',
    '1-1': 'Ganho de 1 dB e escuta do ensaio',
    '3-0': 'Ganho na faixa e aprovação só pelo medidor',
  },
  13: { 0: 'Ponte', 1: 'Parque', 2: 'Centro' },
  14: {
    '0-1-0-1': 'Ferramenta, pessoa, ferramenta, pessoa',
    '0-0-0-0': 'Ferramenta para todas as tarefas',
    '1-0-1-0': 'Pessoa, ferramenta, pessoa, ferramenta',
  },
  16: {
    '1-2': 'Sexta às 18 h e sábado às 14 h',
    '1-3': 'Sexta e sábado às 18 h',
    '0-2': 'Sexta e sábado às 14 h',
  },
  17: {
    '1-1': '18 h, queda de um minuto no pico',
    '1-2': '18 h, o aplicativo causou a queda',
    '0-0': '14 h, queda pela metade',
  },
  19: {
    '1-0': 'Pessoas na fila, 5 minutos',
    '0-0': 'Pessoas atendidas, 5 minutos',
    '1-1': 'Pessoas na fila, 15 minutos',
  },
  20: {
    0: 'Pausa sem efeito',
    1: 'Uma pausa pode aumentar a espera',
    2: 'Sempre duas pessoas ao final',
  },
  21: { '0-1': 'Adiar redes e receber urgências', '0-0': 'Adiar tudo', '1-1': 'Receber tudo' },
  22: { '1-3': '20 e 40 min', '0-3': '10 e 40 min', '1-4': '20 e 50 min' },
  23: {
    '0-1': 'O vídeo automático prolonga, e as curtidas levam à comparação',
    '1-1': 'As curtidas prolongam e levam à comparação',
    '0-0': 'O vídeo automático prolonga e leva à comparação',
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
  // O primeiro contador usa só dois de três blocos, por isso é um plano.
  if (blocks && m !== 6) return order(blocks, indices)
  const selected = (marks as Record<number, number[]>)[m] ?? []
  const values = [...selected, ...indices.filter((n) => n !== -2)]
  const labels = Object.entries(planos[m]!).map(([key, label]) => ['plano-' + key, label])
  return choice('plano-' + values.join('-'), Object.fromEntries(labels))
}
const manifest = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace,
  key,
  contentVersion: 1,
  library: {
    slug: key,
    title: 'Computação • Visionário • Básico',
    description:
      'Festival em Dados para 15 a 17 anos. Modele uma fila, teste programas, confronte fontes e produza um infográfico sobre o festival.',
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
              difficulty: { from: 'basic', to: 'basic' },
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
            title: 'Explorar o Festival em Dados',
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
