import {
  type ActivityManifest,
  type ActivityManifestPreviewView,
  ActivityManifestSchema,
} from '@sistemazero/core/activity-manifests'

export const MANIFEST_LIBRARY_ID = '11111111-1111-4111-8111-111111111111'
export const MANIFEST_ACTIVITY_ID = '22222222-2222-4222-8222-222222222222'
export const MANIFEST_DRAFT_ID = '33333333-3333-4333-8333-333333333333'

export const activityManifestFixture = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'activity',
  sourceNamespace: 'informach.missao-saber',
  key: 'organizar-passos',
  contentVersion: 1,
  content: {
    title: 'Organize os passos',
    description: 'Planejar, criar e testar uma ideia.',
    objectives: [
      {
        key: 'objetivo',
        observableResult: 'Organiza uma sequência com começo e conclusão.',
        criterionKeys: ['sequencia'],
      },
    ],
    criteria: [
      {
        key: 'sequencia',
        statement: 'Organiza os passos.',
        verification: 'interactive_check',
        scope: 'creator_action',
        requiresAuthorialChange: false,
        ruleRef: 'interactive-response-v1',
      },
    ],
    skillsPracticed: [],
    curricularReferences: [],
    startingInstructions: 'Leia os cartões e escolha a ordem.',
    playtestProcedure: [],
    homeGuide: null,
    professionalGuide: null,
    homeGuidance: ['Dê tempo para experimentar.'],
    professionalGuidance: ['Converse sobre a ordem escolhida.'],
    variants: [
      {
        key: 'familia',
        title: 'Em família',
        modality: 'interactive',
        audience: 'home',
        devices: ['desktop', 'tablet', 'phone'],
        format: 'solve',
        authorialContribution: 'Escolhe a ordem e confere sua ideia.',
        requiredChanges: [],
        baseline: null,
        solution: null,
        estimatedMinutes: 8,
        prerequisites: [],
        supports: ['Ler os cartões em voz alta.'],
        alternatives: ['Organizar cartões em papel.'],
        steps: [
          {
            key: 'organizar',
            title: 'Organize e confira',
            learnerDocument: null,
            criterionKeys: ['sequencia'],
            assets: [],
            workspace: {
              kind: 'interactive',
              interaction: {
                kind: 'ordering',
                version: 1,
                prompt: 'Como você começa a criar?',
                hints: ['Uma ideia vem antes de começar.'],
                config: {
                  steps: [
                    { id: 'criar', label: 'Criar' },
                    { id: 'planejar', label: 'Planejar' },
                  ],
                },
                solution: {
                  mode: 'exact',
                  order: ['planejar', 'criar'],
                  explanation: 'Primeiro planejamos, depois criamos.',
                },
              },
            },
          },
        ],
      },
    ],
    record: {
      ageBand: 'explorador',
      levels: { from: 1, to: 2 },
      suggestedAges: { from: 7, to: 8 },
      primaryArea: 'pc-algoritmos-sequencia',
      secondaryAreas: [],
    },
  },
}) as Extract<ActivityManifest, { kind: 'activity' }>

export const libraryManifestFixture = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace: 'informach.missao-saber',
  key: 'explorador',
  contentVersion: 1,
  library: {
    slug: 'missao-saber-explorador',
    title: 'Missão Saber · Explorador',
    description: 'Desafios de lógica para explorar em família.',
    curriculumFramework: null,
  },
  activities: [
    {
      sourceNamespace: activityManifestFixture.sourceNamespace,
      key: activityManifestFixture.key,
      contentVersion: 1,
      content: activityManifestFixture.content,
    },
  ],
}) as Extract<ActivityManifest, { kind: 'library' }>

export function manifestPreviewFixture(
  manifest: ActivityManifest,
  targetLibraryId: string | null,
  options: {
    status?: 'create' | 'update' | 'unchanged' | 'conflict'
    libraryStatus?: 'create' | 'update' | 'unchanged' | 'conflict'
    blocked?: boolean
    libraryReason?: string
    libraryAllowedActions?: readonly ('keep' | 'replace')[]
  } = {},
): ActivityManifestPreviewView {
  const status = options.status ?? 'create'
  const entries = manifest.kind === 'library' ? manifest.activities : [manifest]
  return {
    fingerprint: 'a'.repeat(64),
    manifestKind: manifest.kind,
    library: {
      libraryId: targetLibraryId,
      status:
        options.libraryStatus ??
        (manifest.kind === 'library' && targetLibraryId === null ? 'create' : 'unchanged'),
      sourceNamespace: manifest.kind === 'library' ? manifest.sourceNamespace : null,
      key: manifest.kind === 'library' ? manifest.key : null,
      current: targetLibraryId
        ? { ...libraryManifestFixture.library, title: 'Biblioteca editada no Admin' }
        : null,
      incoming: manifest.kind === 'library' ? manifest.library : null,
      allowedActions:
        options.libraryAllowedActions ??
        (options.libraryStatus === 'conflict' ? ['keep', 'replace'] : []),
      reason: options.libraryReason ?? null,
    },
    items: entries.map((entry) => ({
      sourceNamespace: entry.sourceNamespace,
      key: entry.key,
      contentVersion: entry.contentVersion,
      title: entry.content.title,
      status,
      activityId: status === 'create' ? null : MANIFEST_ACTIVITY_ID,
      draftId: status === 'create' ? null : MANIFEST_DRAFT_ID,
      draftVersion: status === 'create' ? null : 2,
      currentContent:
        status === 'create' ? null : { ...entry.content, title: 'Título editado manualmente' },
      allowedActions: status === 'conflict' && !options.blocked ? ['keep', 'replace'] : [],
      reason: options.blocked
        ? 'A biblioteca está arquivada. Reabra o destino antes de importar.'
        : status === 'conflict'
          ? 'O rascunho foi editado no Admin depois da última importação.'
          : null,
    })),
  }
}
