/** bun docs/aulas-interativas/faisca/bibliotecas/computacao/gerar.ts */

import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { games as avancado } from '../../../../../packages/community-kids/public/computacao-faisca/avancado/roteiro.json'
import { games as ritmo } from '../../../../../packages/community-kids/public/computacao-faisca/intermediario/roteiro.json'
import {
  games as basico,
  figuras as label,
} from '../../../../../packages/community-kids/public/computacao-faisca/roteiro.json'
import { libraryLearnerName } from '../../../../../packages/core/src/activity-library/learner-names'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'
import { atividadeAvancada } from './avancado'
import { atividadeIntermediaria } from './intermediario'

const names: Record<string, string> = label

const sourceNamespace = 'informach.computacao'
const slugsBasico = ['farol', 'mesa', 'guardar', 'ligado', 'mostrar', 'festa']
const areasBasico = [
  'pc-algoritmos-sequencia',
  'pc-algoritmos-sequencia',
  'pc-padroes-classificacao',
  'pc-codigos-maquinas',
  'pc-logica-decisoes',
  'pc-logica-decisoes',
]
type Option = { id: string; label: string }
type Round = [
  string,
  string,
  string,
  string,
  string[],
  string | string[] | number[] | [string, number][],
  number | number[] | string,
  string?,
]
function interaction([kind, prompt, hint, explanation, items, goal, fixed, error]: Round) {
  const common = { version: 1, hints: [hint], prompt }
  function choice(choices: Option[], answerId: string, question = prompt) {
    return {
      ...common,
      prompt: question,
      kind: 'choice',
      config: { choices },
      solution: {
        answerId,
        explanation,
        feedbackByChoiceId: Object.fromEntries(
          choices.filter((o) => o.id !== answerId).map((o) => [o.id, error ?? hint]),
        ),
      },
    }
  }
  const option = (id: string) => ({ id, label: names[id] })
  if (kind === 'table' || kind === 'plan') {
    const order = (goal as string[]).slice(kind === 'table' ? Number(fixed) : 0)
    if (kind === 'plan' && items.length > 2) {
      const orders = items.flatMap((a) =>
        items
          .filter((b) => b !== a)
          .map((b) => ({ id: a + '-' + b, label: names[a] + ' → ' + names[b] })),
      )
      return choice(orders, order.join('-'))
    }
    const steps = items.filter((t) => order.includes(t)).map(option)
    return {
      ...common,
      kind: 'ordering',
      config: { steps },
      solution: { mode: 'exact', order, explanation },
    }
  }
  if (kind === 'probe')
    return choice(
      ['battery', 'light'].map(option),
      'battery',
      'O farol tem lâmpada, mas não acendeu. Qual peça falta para dar energia?',
    )
  if (kind === 'find') return choice(['book', 'tv'].map(option), 'tv')
  if (kind === 'switch') {
    return choice(
      ['00', '10', '01', '11'].map((bits) => ({
        id: 's' + bits,
        label: items
          .map((t, i) => names[t] + (bits[i] === '1' ? ' com energia' : ' sem energia'))
          .join(' · '),
      })),
      's' + (fixed as number[]).join(''),
    )
  }
  if (kind === 'sort') {
    const pairs = goal as [string, number][]
    const choices = ['0011', '0101', '0110', '1001', '1010', '1100'].map((bits) => ({
      id: 's' + bits,
      label: items
        .map(
          (box, i) =>
            names[box] +
            ': ' +
            pairs
              .filter((_, j) => bits[j] === String(i))
              .map(([t]) => names[t])
              .join(' e '),
        )
        .join(' · '),
    }))
    return choice(choices, 's' + pairs.map((p) => p[1]).join(''))
  }
  if (kind !== 'choice') throw Error(kind)
  return choice(items.map(option), String(goal), String(fixed) + ' ' + prompt)
}
const niveis = [
  {
    nivel: 'basico',
    games: basico,
    slugs: slugsBasico,
    areas: areasBasico,
    difficulty: 'basic',
    titulo: 'Básico',
    description:
      'Seis jogos em três ilhas para crianças de 5 e 6 anos. Montar e testar planos, classificar objetos, explorar aparelhos e cuidar das fotos da turma.',
  },
  {
    nivel: 'intermediario',
    games: ritmo,
    slugs: ['batida', 'luzes', 'campainha', 'som', 'pausa', 'recado'],
    areas: [
      'pc-padroes-classificacao',
      'pc-padroes-classificacao',
      'pc-codigos-maquinas',
      'pc-codigos-maquinas',
      'pc-logica-decisoes',
      'pc-codigos-maquinas',
    ],
    difficulty: 'intermediate',
    titulo: 'Intermediário',
    description:
      'Seis jogos em três ilhas para crianças de 5 e 6 anos. Criar ritmos, usar aparelhos, combinar pausas e enviar convites com sons.',
  },
  {
    nivel: 'avancado',
    games: avancado,
    slugs: ['ponte', 'jardim', 'sino', 'sinal', 'aviso', 'nome'],
    areas: [
      'pc-logica-decisoes',
      'pc-logica-decisoes',
      'pc-algoritmos-sequencia',
      'pc-codigos-maquinas',
      'pc-codigos-maquinas',
      'pc-logica-decisoes',
    ],
    difficulty: 'advanced',
    titulo: 'Avançado',
    description:
      'Seis jogos em três ilhas para crianças de 5 e 6 anos. Comparar caminhos, ajustar planos, combinar sinais e proteger dados pessoais.',
  },
] as const
for (const { nivel, games, slugs, areas, difficulty, titulo, description } of niveis) {
  const key = 'computacao-faisca-' + nivel
  const referencias = (code: string) =>
    code.split(' · ').map((ref) => ref.replace(' (retomada)', ''))
  const manifest = ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace,
    key,
    contentVersion: 1,
    library: {
      slug: key,
      title: 'Computação • Faísca • ' + titulo,
      description,
      curriculumFramework: 'BNCC',
      learner: libraryLearnerName(key),
    },
    activities: games.map((game, i) => {
      const criteria = game.steps.map((_, j) => 'rodada-' + (j + 1))
      return {
        sourceNamespace,
        key: key + '-' + slugs[i],
        contentVersion: 1,
        content: {
          title: game.t,
          description: game.goal,
          objectives: [{ key: 'jogar', observableResult: game.goal, criterionKeys: criteria }],
          criteria: game.steps.map((step, j) => ({
            key: criteria[j],
            statement: step + '.',
            verification: 'interactive_check',
            scope: 'creator_action',
            requiresAuthorialChange: false,
            ruleRef: 'interactive-response-v1',
          })),
          skillsPracticed: ['planejar', 'testar'],
          curricularReferences: referencias(game.code).map((code) => ({
            framework: 'BNCC',
            code,
            sourceDocument:
              'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf',
            practice: 'playing',
          })),
          startingInstructions: game.home,
          playtestProcedure: [],
          homeGuide: null,
          professionalGuide: null,
          homeGuidance: [game.adult, game.see],
          professionalGuidance: [game.goal, game.see, game.adult],
          record: {
            ageBand: 'faisca',
            levels: { from: 0, to: 1 },
            suggestedAges: { from: 5, to: 6 },
            primaryArea: areas[i],
            secondaryAreas: [],
            learningArea: 'computacao',
            pedagogicalClassifications: [
              {
                ageBand: 'faisca',
                topic: 'Computação',
                difficulty: { from: difficulty, to: difficulty },
                status: 'reviewed',
                rationale: game.see,
                objective: game.goal,
                prerequisites: [
                  'Indicar uma figura por toque, fala ou gesto, com apoio se precisar.',
                ],
                supports: ['Instruções faladas, figuras grandes e mediação de um adulto.'],
                rubricVersion: 1,
              },
            ],
          },
          variants: (nivel === 'intermediario' && i === 5
            ? [
                ['ball', 'Convite para jogar bola'],
                ['cake', 'Convite para o lanche'],
              ]
            : [['jogar', 'Brincar nas ilhas']]
          ).map(([variant, title]) => ({
            key: variant,
            title,
            modality: 'interactive',
            interactionPolicy: { mode: 'mastery' },
            audience: 'home',
            devices: ['desktop', 'tablet', 'phone'],
            format: 'solve',
            authorialContribution: 'Experimentar, observar o resultado e rever a escolha.',
            requiredChanges: [],
            baseline: null,
            solution: null,
            estimatedMinutes: 6,
            prerequisites: [],
            supports: ['Figuras e voz do Zappy.'],
            alternatives: ['Apontar e pedir que um adulto toque.'],
            steps: game.rounds.map((row, j) => ({
              key: criteria[j],
              title: game.steps[j],
              learnerDocument: null,
              workspace: {
                kind: 'interactive',
                interaction:
                  nivel === 'avancado'
                    ? atividadeAvancada(row as string[])
                    : nivel === 'intermediario'
                      ? atividadeIntermediaria(row as string[], variant!)
                      : interaction(row as Round),
              },
              criterionKeys: [criteria[j]],
              assets: [],
            })),
          })),
        },
      }
    }),
  })
  if (manifest.kind !== 'library') throw Error()
  for (const item of manifest.activities) {
    const draft = materializeActivityManifestContent(item.content, () => randomUUID())
    const { issues } = diagnoseActivityDraft(draft, manifest.library)
    if (issues.length) throw Error(JSON.stringify(issues))
  }
  const save = (name: string, value: unknown) =>
    writeFileSync(join(import.meta.dir, name + '.json'), JSON.stringify(value, null, 2) + '\n')
  save(nivel, manifest)
  save('mapa-' + nivel, {
    biblioteca: key,
    versao: 1,
    paradas: games.map((a, i) => ({
      numero: i + 1,
      atividade: manifest.activities[i]?.key,
      titulo: a.t,
      ilha: Math.floor(i / 2) + 1,
      desafio: i === 5,
      bncc: referencias(a.code),
      rodadas: a.steps,
    })),
  })
}
