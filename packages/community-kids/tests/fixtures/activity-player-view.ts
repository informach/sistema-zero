import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
} from '@sistemazero/core/activity-attempts'

/** Ids fixos para a prova de navegador conferir caminhos e corpos exatos. */
export const PLAYER_IDS = {
  attempt: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c01',
  profile: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c02',
  activity: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c03',
  library: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c04',
  revision: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c05',
  variant: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c06',
  build: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c07',
  play: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c08',
  close: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c09',
  criterion: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0a',
  family: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0b',
  license: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0c',
  objective: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c0d',
} as const

const sha = (char: string) => char.repeat(64)

/** Visão do player válida pelo contrato do Core; `change` ajusta estado, faltas e conferências. */
export function playerView(change: Partial<ActivityPlayerView> = {}): ActivityPlayerView {
  const id = PLAYER_IDS
  const origin = { kind: 'family_library', familyId: id.family, libraryLicenseId: id.license }
  return ActivityPlayerViewSchema.parse({
    attempt: {
      id: id.attempt,
      profileId: id.profile,
      activityId: id.activity,
      libraryId: id.library,
      revisionId: id.revision,
      variantId: id.variant,
      origin,
      state: 'in_progress',
      version: 3,
      startedAt: '2027-02-01T13:00:00.000Z',
      completedAt: null,
      completionMode: null,
      predecessorAttemptId: null,
      sharedSessionId: null,
      continuationEndsAt: null,
      exportEndsAt: null,
    },
    activityTitle: 'Regra que muda o jogo',
    revisionNumber: 1,
    revisionWithdrawn: false,
    content: {
      title: 'Regra que muda o jogo',
      variantId: id.variant,
      variantTitle: 'Construção em casa',
      devices: ['desktop', 'tablet'],
      format: 'complete',
      estimatedMinutes: 25,
      levels: null,
      startingInstructions: 'Abra o projeto base e crie a sua regra.',
      objectives: [{ id: id.objective, observableResult: 'O projeto responde à sua regra.' }],
      criteria: [{ id: id.criterion, statement: 'A regra muda uma ação do jogo.' }],
      baseline: {
        kind: 'project',
        tool: 'studio',
        materialId: 'baseline-1',
        sha256: sha('a'),
        formatVersion: 'p111',
      },
      steps: [
        {
          id: id.build,
          title: 'Construir a regra',
          learnerDocument: { kind: 'learner_document', materialId: 'doc-1', sha256: sha('b') },
          workspace: {
            kind: 'project',
            tool: 'studio',
            start: {
              kind: 'material',
              project: {
                kind: 'project',
                tool: 'studio',
                materialId: 'baseline-1',
                sha256: sha('a'),
                formatVersion: 'p111',
              },
            },
            importFromSteps: [],
          },
          criterionIds: [id.criterion],
          assets: [],
        },
        {
          id: id.play,
          title: 'Jogar o que criou',
          learnerDocument: { kind: 'learner_document', materialId: 'doc-2', sha256: sha('c') },
          workspace: { kind: 'playtest', projectStepId: id.build },
          criterionIds: [],
          assets: [],
        },
        {
          id: id.close,
          title: 'Contar o que mudou',
          learnerDocument: { kind: 'learner_document', materialId: 'doc-3', sha256: sha('d') },
          workspace: { kind: 'reflection' },
          criterionIds: [],
          assets: [],
        },
      ],
    },
    steps: [
      { stepId: id.build, stage: 'create', latestRevision: 1, done: true },
      { stepId: id.play, stage: 'play', latestRevision: 1, done: false },
      { stepId: id.close, stage: 'close', latestRevision: 0, done: false },
    ],
    checks: [{ stepId: id.build, criterionId: id.criterion, revision: 1, result: 'passed' }],
    missing: [
      { kind: 'playtest', stepId: id.play, criterionId: null },
      { kind: 'learner_declaration', stepId: id.close, criterionId: null },
    ],
    context: {
      kind: 'activity',
      activityId: id.activity,
      revisionId: id.revision,
      variantId: id.variant,
      attemptId: id.attempt,
      origin,
    },
    ...change,
  })
}
