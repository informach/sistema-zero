/** Catálogo editorial privado: a biblioteca e as atividades entram como rascunhos. */
import { INTERACTIVE_CRITERION_RULE_REF } from '../activity-library/criteria'
import {
  type ActivityManifest,
  ActivityManifestSchema,
  PortableActivityContentSchema,
} from '../activity-manifests/schemas'
import {
  MISSAO_SABER_CLASSIFICATION_REVISION,
  missaoSaberCurricularReferences,
  missaoSaberPedagogicalClassifications,
} from '../missao-saber/pedagogical-review'
import { ACTIVITY_PIECES_CATALOG, createActivityPiecesInteraction } from './editorial'
import type { Faixa } from './tipos'

export const ACTIVITY_PIECES_MANIFEST_NAMESPACE = 'informach.missao-saber.pecas'
const bands = {
  a: { ageBand: 'explorador', levels: { from: 2, to: 3 }, suggestedAges: { from: 7, to: 8 } },
  b: { ageBand: 'construtor', levels: { from: 4, to: 5 }, suggestedAges: { from: 9, to: 10 } },
  c: { ageBand: 'inventor', levels: { from: 6, to: 7 }, suggestedAges: { from: 11, to: 12 } },
  d: { ageBand: 'arquiteto', levels: { from: 8, to: 12 }, suggestedAges: { from: 13, to: 17 } },
} as const satisfies Record<Faixa, unknown>

export function createActivityPiecesManifestEntry(challengeId: string) {
  const interaction = createActivityPiecesInteraction(challengeId)
  const challenge = interaction.config.challenge
  const band = bands[challenge.faixa]
  const spatial = challenge.tipo === 'malha-espaco' || challenge.tipo === 'livre-espaco'
  const skill = spatial ? 'espaco' : 'composicao-de-figuras'
  const key = `pecas.${challenge.id}`
  const classifications = missaoSaberPedagogicalClassifications(
    ACTIVITY_PIECES_MANIFEST_NAMESPACE,
    key,
  )
  return {
    sourceNamespace: ACTIVITY_PIECES_MANIFEST_NAMESPACE,
    key,
    contentVersion: 1 + MISSAO_SABER_CLASSIFICATION_REVISION,
    content: PortableActivityContentSchema.parse({
      title: challenge.nome,
      description: challenge.objetivo,
      objectives: [
        {
          key: 'montar',
          observableResult:
            'Combinar, girar e reposicionar as peças para preencher o alvo, revendo os encaixes.',
          criterionKeys: ['encaixe'],
        },
      ],
      criteria: [
        {
          key: 'encaixe',
          statement: 'Montar o alvo com todas as peças sem sobreposição ou peças para fora.',
          verification: 'interactive_check',
          scope: 'creator_action',
          requiresAuthorialChange: false,
          ruleRef: INTERACTIVE_CRITERION_RULE_REF,
        },
      ],
      skillsPracticed: ['planejar', 'testar'],
      curricularReferences: missaoSaberCurricularReferences(
        ACTIVITY_PIECES_MANIFEST_NAMESPACE,
        key,
      ),
      startingInstructions: `${challenge.objetivo}\n\nEscolha uma peça e use os botões ou o teclado para movê-la e girá-la. Você também pode arrastar. Salve a montagem para continuar depois; use Conferir quando quiser testar o encaixe.`,
      playtestProcedure: [],
      homeGuide: null,
      professionalGuide: null,
      homeGuidance: [
        'Convide a criança a escolher uma peça de cada vez e dizer onde pretende colocá-la. Ajude na leitura e nos controles quando necessário.',
        'Quando uma tentativa não encaixar, pergunte o que ela pode girar ou reposicionar. Registre o apoio sem transformá-lo em desconto.',
        'Você pode explorar a mesma ideia com formas de papel ou blocos disponíveis em casa. A montagem salva permite fazer pausas.',
      ],
      professionalGuidance: [
        'Observe as tentativas de decomposição, rotação e recomposição. O encaixe conferido descreve esta tarefa; não é um diagnóstico nem um retrato geral da criança.',
        'A faixa e os anos são uma adaptação editorial das faixas a–d da fonte. A faixa d significa 8º ano em diante; revise mediação, linguagem e referências antes de publicar.',
        'A correção aceita qualquer montagem geometricamente válida. A montagem de referência e a estratégia permanecem na autoria da equipe.',
      ],
      record: {
        ...band,
        ...(classifications.length ? { pedagogicalClassifications: classifications } : {}),
        primaryArea: 'ma-formas-transformacoes',
        secondaryAreas: [],
        learningArea: 'matematica',
      },
      learning: {
        sourceNamespace: 'informach.missao-saber.acervo',
        sourceKey: `pecas:${challenge.id}`,
        sourceKind: 'pieces',
        skillKeys: [skill],
        prerequisiteKeys: [],
        trackKeys: [],
        stage: 'challenge',
        gradeRange: band.levels,
      },
      variants: (['home', 'professional'] as const).map((audience) => ({
        key: audience === 'home' ? 'familia' : 'profissional',
        title: audience === 'home' ? 'Montar em família' : 'Montar com mediação',
        modality: 'interactive',
        interactionPolicy: { mode: 'mastery' },
        audience,
        devices: ['desktop', 'tablet', 'phone'],
        format: 'solve',
        authorialContribution: 'Escolher os encaixes, testar giros e construir a própria montagem.',
        requiredChanges: [],
        baseline: null,
        solution: null,
        estimatedMinutes: 20,
        prerequisites: [],
        supports: [
          'Ler o objetivo com alguém.',
          'Usar os botões ou o teclado no lugar do arrasto.',
        ],
        alternatives: [
          'Salvar, fazer uma pausa e continuar a montagem.',
          'Usar as diferentes vistas nos desafios de sólidos.',
        ],
        steps: [
          {
            key: 'montagem',
            title: 'Monte as peças',
            learnerDocument: null,
            workspace: { kind: 'interactive', interaction },
            criterionKeys: ['encaixe'],
            assets: [],
            learning: {
              skillKey: skill,
              problemFamilyKey: `pecas:${challenge.id}`,
              purpose: 'independent-practice',
              domain: 'common',
              sourceItemId: challenge.id,
            },
          },
        ],
      })),
    }),
  }
}

export function createActivityPiecesManifestFiles(): readonly {
  path: string
  manifest: ActivityManifest
}[] {
  const entries = ACTIVITY_PIECES_CATALOG.map((item) => createActivityPiecesManifestEntry(item.id))
  return [
    {
      path: 'bibliotecas/missao-saber-pecas.json',
      manifest: ActivityManifestSchema.parse({
        schemaVersion: 1,
        kind: 'library',
        sourceNamespace: ACTIVITY_PIECES_MANIFEST_NAMESPACE,
        key: 'missao-saber-pecas',
        contentVersion: 1 + MISSAO_SABER_CLASSIFICATION_REVISION,
        library: {
          slug: 'missao-saber-pecas',
          title: 'Missão Saber · Montagem de peças',
          description:
            '15 desafios de quadradinhos, cubinhos, figuras planas e sólidos. Posições salvas, controles por toque, mouse e teclado, guias de mediação e conferência geométrica. Classificação inicial para revisão pedagógica.',
          curriculumFramework: null,
        },
        activities: entries,
      }),
    },
    ...entries.map((entry) => ({
      path: `atividades/${entry.key}.json`,
      manifest: ActivityManifestSchema.parse({ schemaVersion: 1, kind: 'activity', ...entry }),
    })),
  ]
}
