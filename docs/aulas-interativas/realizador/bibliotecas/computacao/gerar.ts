import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { $ } from 'bun'
import avancado from '../../../../../packages/community-kids/public/computacao-realizador/avancado/roteiro.json'
import basico from '../../../../../packages/community-kids/public/computacao-realizador/basico/roteiro.json'
import intermediario from '../../../../../packages/community-kids/public/computacao-realizador/intermediario/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'
import { respostasDaRodada } from '../../../inventor/bibliotecas/computacao/rodadas'

const outputs: string[] = []
const sourceNamespace = 'informach.computacao'
/** As três etapas de forma fixa: ordenar, ajustar um número e escolher. */
interface Antigas {
  context: string
  order: string[]
  sequence: number[]
  hint: string
  prompt: string
  param: string
  target: number
  formula: string
  done: string
  transfer: string
  choices: string[]
  correct: number
  clue: string
  replies: string[]
}
/** Uma etapa descrita no roteiro. A resposta dela é conferida pelo nome. */
interface Tela {
  pergunta: string
  dica: string
  fim: string
  evidencia: string
  campos?: unknown[]
  grupos?: { opcoes: string[]; enganos: (string | null)[] }[]
}
interface Jogo extends Partial<Antigas> {
  slug: string
  title: string
  treina: string
  bncc: string[]
  why: string
  fases?: string[]
  telas?: (Tela | null)[]
}
const levels = { basico, intermediario, avancado } as unknown as Record<
  'basico' | 'intermediario' | 'avancado',
  { level: string; title: string; goal: string; games: Jogo[] }
>
const etapas = (g: Jogo) => g.fases ?? ['Planejar', 'Simular', 'Decidir']
/** A conferência de cada etapa: a do roteiro, quando há, ou a da forma fixa. */
function interactions(g: Jogo) {
  const antigas = g.telas?.every(Boolean) ? [] : fixas(g as Jogo & Antigas)
  return [0, 1, 2].map((j) => {
    const tela = g.telas?.[j]
    const nova = respostasDaRodada(g, j)
    if (!tela || !nova) return antigas[j]!
    const enganos = tela.grupos?.length === 1 && !tela.campos ? tela.grupos[0]!.enganos : []
    return {
      version: 1,
      kind: 'choice',
      prompt: tela.pergunta,
      hints: [tela.dica],
      config: {
        choices: Object.entries(nova.opcoes).map(([id, label]) => ({ id, label })),
      },
      solution: {
        answerId: nova.certa,
        explanation: tela.fim,
        // Com várias respostas na mesma etapa, a tela diz qual delas falhou. Aqui fica a dica.
        feedbackByChoiceId:
          nova.certa === 'certa'
            ? { outra: tela.dica }
            : Object.fromEntries(
                enganos.flatMap((texto, n) => (texto ? [['opcao-' + (n + 1), texto]] : [])),
              ),
      },
    }
  })
}
function evidencias(g: Jogo) {
  return [0, 1, 2].map(
    (j) =>
      g.telas?.[j]?.evidencia ??
      [
        'Ordenar as ações de ' + g.title + ' e justificar a dependência.',
        g.prompt!,
        'Justificar uma decisão no novo cenário. ' + g.transfer,
      ][j]!,
  )
}
function fixas(g: Jogo & Antigas) {
  // A etapa do meio de uma atividade refeita é a única que usa a forma antiga.
  const choices = (g.choices ?? []).map((label, i) => ({ label, id: 'c' + i }))
  return [
    {
      version: 1,
      kind: 'ordering',
      prompt: g.context,
      hints: [g.hint],
      config: { steps: g.order.map((label, i) => ({ label, id: 's' + i })) },
      solution: {
        mode: 'exact',
        order: g.sequence.map((i) => 's' + i),
        explanation: g.sequence.map((i) => g.order[i]).join(' → '),
      },
    },
    {
      version: 1,
      kind: 'numeric',
      prompt: g.prompt,
      hints: [g.formula],
      config: { answerLabel: g.param, acceptedForms: ['integer'] },
      solution: {
        value: g.target,
        tolerance: 0,
        misreads: [],
        explanation: g.param + ' = ' + g.target + '. ' + g.done,
      },
    },
    {
      version: 1,
      kind: 'choice',
      prompt: g.transfer,
      hints: [g.clue],
      config: { choices },
      solution: {
        answerId: 'c' + g.correct,
        explanation: g.why,
        feedbackByChoiceId: Object.fromEntries(
          choices.map((c, i) => [c.id, g.replies[i]!]).filter(([, reply]) => reply),
        ),
      },
    },
  ]
}
for (const [nivel, lib] of Object.entries(levels)) {
  const key = 'computacao-realizador-' + nivel
  const diff = { basico: 'basic', intermediario: 'intermediate', avancado: 'advanced' }[nivel]
  const games = lib.games
  const evidence = games.map(evidencias)
  const manifest = ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace,
    key,
    contentVersion: 1,
    library: {
      slug: key,
      title: 'Computação • Realizador • ' + lib.level,
      description: lib.title + '. ' + lib.goal,
      curriculumFramework: 'BNCC',
      learner: libraryLearnerName(key),
    },
    activities: games.map((game, i) => {
      const slug = game.slug,
        goal = game.treina,
        primaryArea = ['01', '02', '03', '04', '05', '16'].includes(game.bncc[0]!.slice(-2))
          ? 'pc-algoritmos-sequencia'
          : ['10', '11', '12', '13', '14'].includes(game.bncc[0]!.slice(-2))
            ? 'pc-dados-organizados'
            : ['07', '08'].includes(game.bncc[0]!.slice(-2))
              ? 'pc-codigos-maquinas'
              : 'pc-logica-decisoes'
      const steps = etapas(game)
      const criteria = steps.map((_, j) => 'rodada-' + (j + 1))
      const ask = 'Que mudança faria você rever sua decisão?'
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
          curricularReferences: game.bncc.map((code) => ({
            framework: 'BNCC',
            code,
            sourceDocument:
              'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf',
            practice: 'playing',
          })),
          startingInstructions: game.telas?.[0]?.pergunta ?? game.context,
          playtestProcedure: [],
          homeGuide: null,
          professionalGuide: null,
          homeGuidance: [game.why, ask],
          professionalGuidance: [goal, game.why, ask],
          record: {
            ageBand: 'realizador',
            levels: { from: 0, to: 12 },
            suggestedAges: null,
            primaryArea,
            secondaryAreas: [],
            learningArea: 'computacao',
            pedagogicalClassifications: [
              {
                ageBand: 'realizador',
                topic: 'Computação',
                difficulty: { from: diff, to: diff },
                status: 'reviewed',
                rationale: game.why,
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
              title: 'Explorar · ' + lib.title,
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
              steps: interactions(game).map((interaction, j) => ({
                key: criteria[j],
                title: steps[j],
                learnerDocument: null,
                workspace: { kind: 'interactive', interaction },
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
    const path = join(import.meta.dir, name + '.json')
    outputs.push(path)
    writeFileSync(path, JSON.stringify(value, null, 2) + '\n')
  }

  save(nivel, manifest)
  save('mapa-' + nivel, {
    biblioteca: key,
    versao: 1,
    paradas: games.map((g, i) => ({
      atividade: manifest.activities[i]!.key,
      titulo: g.title,
      bncc: g.bncc,
      evidencias: evidence[i],
    })),
  })
}

// Mesma formatação exigida no CI, em uma só execução para os seis arquivos gerados.
await $`bun run biome format --write ${outputs}`.quiet()
