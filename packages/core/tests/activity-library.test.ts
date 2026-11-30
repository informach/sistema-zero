import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityDraftContentSchema,
  type ActivityPublicationContent,
  ActivityPublicationContentSchema,
  ActivityVariantSchema,
  emptyActivityDraftContent,
  LearnerActivityContentSchema,
  MaterialRefSchema,
  PublishActivityDraftCommandSchema,
  toLearnerActivityContent,
} from '../src/activity-library'

function first<T>(values: readonly T[]): T {
  const value = values[0]
  if (value === undefined) throw new Error('Fixture editorial sem item.')
  return value
}
function required<T>(value: T | null): T {
  if (value === null) throw new Error('Guia de teste ausente.')
  return value
}
function fixture(): ActivityPublicationContent {
  const criterionId = randomUUID(),
    projectStepId = randomUUID()
  const baseline = {
    kind: 'project',
    tool: 'studio',
    materialId: randomUUID(),
    sha256: 'a'.repeat(64),
    formatVersion: 'test-format',
  }
  return ActivityPublicationContentSchema.parse({
    libraryKind: 'school',
    title: 'Construir um pequeno desafio',
    description:
      'Ficha sintética para testar o contrato editorial, sem conteúdo curricular publicado.',
    objectives: [
      {
        id: randomUUID(),
        observableResult: 'O projeto responde à regra que a criança construiu.',
        criterionIds: [criterionId],
      },
    ],
    criteria: [
      {
        id: criterionId,
        statement: 'A regra autoral muda uma ação observável do projeto.',
        verification: 'native_check',
        scope: 'artifact',
        requiresAuthorialChange: true,
        ruleRef: 'synthetic-rule',
      },
    ],
    skillsPracticed: ['synthetic-skill'],
    curricularReferences: [
      {
        framework: 'BNCC',
        code: 'synthetic-code',
        sourceDocument: 'synthetic-curriculum-document',
      },
    ],
    startingInstructions: 'Abra o projeto base para construir sua regra.',
    playtestProcedure: ['Execute o projeto e observe a regra criada.'],
    homeGuide: { kind: 'home_guide', materialId: randomUUID(), sha256: 'b'.repeat(64) },
    professionalGuide: {
      kind: 'professional_guide',
      materialId: randomUUID(),
      sha256: 'c'.repeat(64),
    },
    variants: [
      {
        id: randomUUID(),
        title: 'Construção em casa',
        audience: 'home',
        devices: ['desktop', 'tablet'],
        format: 'complete',
        authorialContribution: 'A criança adiciona uma regra ao projeto base.',
        requiredChanges: ['Criar a regra que altera a ação.'],
        baseline,
        solution: { ...baseline, materialId: randomUUID(), sha256: 'd'.repeat(64) },
        estimatedMinutes: 25,
        prerequisites: [],
        supports: ['Dividir a regra em duas partes.'],
        alternatives: ['Fazer uma pausa e retomar o mesmo projeto.'],
        steps: [
          {
            id: projectStepId,
            title: 'Construir a regra',
            learnerDocument: {
              kind: 'learner_document',
              materialId: randomUUID(),
              sha256: 'e'.repeat(64),
            },
            workspace: {
              kind: 'project',
              tool: 'studio',
              start: { kind: 'material', project: baseline },
              importFromSteps: [],
            },
            criterionIds: [criterionId],
            assets: [],
          },
          {
            id: randomUUID(),
            title: 'Experimentar o que criou',
            learnerDocument: {
              kind: 'learner_document',
              materialId: randomUUID(),
              sha256: 'f'.repeat(64),
            },
            workspace: { kind: 'playtest', projectStepId },
            criterionIds: [criterionId],
            assets: [],
          },
        ],
      },
    ],
  })
}
function withVariant(content: ActivityPublicationContent, change: Record<string, unknown>) {
  return { ...content, variants: [{ ...first(content.variants), ...change }] }
}
function withStep(
  content: ActivityPublicationContent,
  index: number,
  change: Record<string, unknown>,
) {
  return withVariant(content, {
    steps: first(content.variants).steps.map((step, position) =>
      position === index ? { ...step, ...change } : step,
    ),
  })
}

describe('activity publication content structure', () => {
  test('retains distinct authorial work and experimentation across the three formats', () => {
    const content = fixture()
    for (const format of ['build', 'complete', 'adapt'])
      expect(
        ActivityPublicationContentSchema.safeParse(withVariant(content, { format })).success,
      ).toBe(true)
    expect(Object.isFrozen(content)).toBe(true)
    expect(Object.isFrozen(first(content.variants))).toBe(true)
  })
  test('requires a complete learner document on every step, not just a ficha or guide', () => {
    const content = fixture()
    for (const learnerDocument of [
      undefined,
      null,
      { kind: 'professional_guide', materialId: randomUUID(), sha256: 'e'.repeat(64) },
      { kind: 'learner_document', materialId: randomUUID() },
    ])
      expect(
        ActivityPublicationContentSchema.safeParse(withStep(content, 0, { learnerDocument }))
          .success,
      ).toBe(false)
  })
  test('rejects an already finished starting project by ID or hash and also inside the workspace', () => {
    const content = fixture(),
      variant = first(content.variants),
      step = first(variant.steps)
    for (const baseline of [
      { ...variant.baseline, materialId: variant.solution.materialId },
      { ...variant.baseline, sha256: variant.solution.sha256 },
    ])
      expect(ActivityVariantSchema.safeParse({ ...variant, baseline }).success).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withStep(content, 0, {
          workspace: {
            kind: 'project',
            tool: 'studio',
            start: { kind: 'material', project: variant.solution },
            importFromSteps: [],
          },
        }),
      ).success,
    ).toBe(false)
    expect(step.workspace.kind).toBe('project')
  })
  test('does not accept a declared baseline unrelated to what the child actually opens', () => {
    const content = fixture(),
      variant = first(content.variants)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withVariant(content, {
          baseline: { ...variant.baseline, materialId: randomUUID(), sha256: '1'.repeat(64) },
        }),
      ).success,
    ).toBe(false)
  })
  test('rejects future/self step references, cross-tool continuation and a missing construction or playtest', () => {
    const content = fixture(),
      variant = first(content.variants),
      step = first(variant.steps)
    for (const workspace of [
      {
        kind: 'project',
        tool: 'studio',
        start: { kind: 'previous_step', stepId: step.id },
        importFromSteps: [],
      },
      {
        kind: 'project',
        tool: 'studio',
        start: { kind: 'material', project: variant.baseline },
        importFromSteps: [first(variant.steps.slice(1)).id],
      },
      { kind: 'reflection' },
    ])
      expect(
        ActivityPublicationContentSchema.safeParse(withStep(content, 0, { workspace })).success,
      ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse(withVariant(content, { steps: [step] })).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withStep(content, 1, { workspace: { kind: 'playtest', projectStepId: randomUUID() } }),
      ).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withStep(content, 0, {
          workspace: {
            kind: 'project',
            tool: 'pinta',
            start: { kind: 'material', project: variant.baseline },
            importFromSteps: [],
          },
        }),
      ).success,
    ).toBe(false)
  })
  test('requires experimentation after the last edit of the principal project', () => {
    const content = fixture(),
      variant = first(content.variants),
      step = first(variant.steps)
    const edit = {
      ...step,
      id: randomUUID(),
      workspace: {
        kind: 'project',
        tool: 'studio',
        start: { kind: 'previous_step', stepId: step.id },
        importFromSteps: [],
      },
    }
    expect(
      ActivityPublicationContentSchema.safeParse(
        withVariant(content, { steps: [...variant.steps, edit] }),
      ).success,
    ).toBe(false)
    const replay = {
      ...first(variant.steps.slice(1)),
      id: randomUUID(),
      workspace: { kind: 'playtest', projectStepId: edit.id },
    }
    expect(
      ActivityPublicationContentSchema.safeParse(
        withVariant(content, { steps: [...variant.steps, edit, replay] }),
      ).success,
    ).toBe(true)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withVariant(content, {
          steps: [
            ...variant.steps,
            edit,
            { ...replay, workspace: { kind: 'playtest', projectStepId: step.id } },
          ],
        }),
      ).success,
    ).toBe(false)
  })
  test('requires explicit contribution, bounded duration, support alternatives and eligible devices', () => {
    const content = fixture()
    for (const change of [
      { requiredChanges: [] },
      { authorialContribution: ' ' },
      { estimatedMinutes: 0 },
      { alternatives: [] },
      { devices: [] },
      { devices: ['desktop', 'desktop'] },
    ])
      expect(ActivityPublicationContentSchema.safeParse(withVariant(content, change)).success).toBe(
        false,
      )
  })
  test('requires a curricular source reference for school and keeps autonomy separate', () => {
    const content = fixture()
    expect(
      ActivityPublicationContentSchema.safeParse({ ...content, curricularReferences: [] }).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        libraryKind: 'autonomy_coexistence',
        curricularReferences: [],
      }).success,
    ).toBe(true)
    expect(
      ActivityPublicationContentSchema.safeParse({ ...content, skillsPracticed: ['same', 'same'] })
        .success,
    ).toBe(false)
  })
  test('ties each criterion to an objective and covers every criterion in each variant', () => {
    const content = fixture(),
      objective = first(content.objectives)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        objectives: [{ ...objective, criterionIds: [randomUUID()] }],
      }).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        criteria: [...content.criteria, { ...first(content.criteria), id: randomUUID() }],
      }).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withVariant(content, {
          steps: first(content.variants).steps.map((step) => ({ ...step, criterionIds: [] })),
        }),
      ).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withStep(content, 0, { criterionIds: [randomUUID()] }),
      ).success,
    ).toBe(false)
  })
  test('keeps guide audience and material identity immutable inside a revision', () => {
    const content = fixture(),
      variant = first(content.variants)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        professionalGuide: content.homeGuide,
      }).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        professionalGuide: {
          ...required(content.professionalGuide),
          materialId: required(content.homeGuide).materialId,
        },
      }).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withStep(content, 1, {
          learnerDocument: { ...first(variant.steps).learnerDocument, sha256: '1'.repeat(64) },
        }),
      ).success,
    ).toBe(false)
  })
  test('accepts opaque immutable refs, never caller declarations of publication or completed checks', () => {
    const content = fixture()
    for (const extra of [
      { published: true },
      { approvedBy: randomUUID() },
      { baselinePasses: false },
    ])
      expect(ActivityPublicationContentSchema.safeParse({ ...content, ...extra }).success).toBe(
        false,
      )
    expect(
      MaterialRefSchema.safeParse({
        ...first(content.variants).baseline,
        url: 'https://outside.example.test/project.json',
      }).success,
    ).toBe(false)
  })
  test('learner projection excludes solutions, both adult guides and private verification rules', () => {
    const content = fixture(),
      variant = first(content.variants)
    const projected = toLearnerActivityContent(content, variant.id.toUpperCase())
    expect(projected?.variantId).toBe(variant.id)
    expect(projected?.steps).toHaveLength(2)
    const serialized = JSON.stringify(projected)
    for (const privateValue of [
      required(content.homeGuide).materialId,
      required(content.professionalGuide).materialId,
      variant.solution.materialId,
      first(content.criteria).ruleRef,
    ])
      expect(serialized).not.toContain(privateValue)
    expect(toLearnerActivityContent(content, randomUUID())).toBeNull()
    expect(
      LearnerActivityContentSchema.safeParse({
        ...projected,
        professionalGuide: content.professionalGuide,
      }).success,
    ).toBe(false)
    expect(
      LearnerActivityContentSchema.safeParse({ ...projected, solution: variant.solution }).success,
    ).toBe(false)
  })
  test('saves incomplete editorial work explicitly without treating it as publishable content', () => {
    const empty = emptyActivityDraftContent('school', 'Rascunho em elaboração')
    expect(ActivityDraftContentSchema.safeParse(empty).success).toBe(true)
    expect(ActivityPublicationContentSchema.safeParse(empty).success).toBe(false)
    const complete = fixture()
    expect(ActivityDraftContentSchema.safeParse(complete).success).toBe(true)
    const partial = withStep(complete, 0, { learnerDocument: null, workspace: null })
    expect(ActivityDraftContentSchema.safeParse(partial).success).toBe(true)
    expect(ActivityPublicationContentSchema.safeParse(partial).success).toBe(false)
    const blankVariant = withVariant(complete, {
      title: '',
      devices: [],
      format: null,
      authorialContribution: '',
      requiredChanges: [],
      baseline: null,
      solution: null,
      estimatedMinutes: null,
      alternatives: [],
      steps: [],
    })
    expect(ActivityDraftContentSchema.safeParse(blankVariant).success).toBe(true)
    expect(ActivityPublicationContentSchema.safeParse(blankVariant).success).toBe(false)
  })
  test('does not hand the private solution of one variant to the learner of another', () => {
    const content = fixture(),
      source = first(content.variants)
    const target = {
      ...source,
      id: randomUUID(),
      baseline: source.solution,
      solution: { ...source.solution, materialId: randomUUID(), sha256: '7'.repeat(64) },
      steps: source.steps.map((step, index) =>
        index === 0
          ? {
              ...step,
              workspace: {
                kind: 'project',
                tool: source.solution.tool,
                start: { kind: 'material', project: source.solution },
                importFromSteps: [],
              },
            }
          : step,
      ),
    }
    expect(
      ActivityPublicationContentSchema.safeParse({ ...content, variants: [source, target] })
        .success,
    ).toBe(false)
  })
  test('freezes the nested starting-point selection as well as its project reference', () => {
    const step = first(first(fixture().variants).steps)
    if (step.workspace.kind !== 'project') throw new Error('Projeto de teste ausente.')
    expect(Object.isFrozen(step.workspace.start)).toBe(true)
  })
  test('pending play or reflection is not accepted as the authorial gap in an already finished artifact', () => {
    const content = fixture(),
      criterion = first(content.criteria)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        criteria: [{ ...criterion, scope: 'creator_action', requiresAuthorialChange: false }],
      }).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        criteria: [{ ...criterion, scope: 'creator_action', requiresAuthorialChange: true }],
      }).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        criteria: [{ ...criterion, requiresAuthorialChange: false }],
      }).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse(withStep(content, 0, { criterionIds: [] }))
        .success,
    ).toBe(false)
    expect(
      ActivityDraftContentSchema.safeParse({
        ...content,
        criteria: [{ ...criterion, scope: null, verification: null, ruleRef: null, statement: '' }],
      }).success,
    ).toBe(true)
  })
  test('requires guides for the audiences actually offered without fabricating another guide', () => {
    const content = fixture(),
      variant = first(content.variants)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        homeGuide: null,
        variants: [{ ...variant, audience: 'professional' }],
      }).success,
    ).toBe(true)
    expect(
      ActivityPublicationContentSchema.safeParse({ ...content, professionalGuide: null }).success,
    ).toBe(true)
    expect(
      ActivityPublicationContentSchema.safeParse({ ...content, homeGuide: null }).success,
    ).toBe(false)
    expect(
      ActivityPublicationContentSchema.safeParse({
        ...content,
        professionalGuide: null,
        variants: [{ ...variant, audience: 'professional' }],
      }).success,
    ).toBe(false)
  })
  test('publication command binds version, current revision, preview and reviewed hash without a declared author', () => {
    const command = {
      requestId: randomUUID(),
      draftId: randomUUID(),
      expectedVersion: 1,
      expectedCurrentRevisionId: null,
      previewId: randomUUID(),
      contentSha256: 'a'.repeat(64),
      reviewed: true,
    }
    expect(PublishActivityDraftCommandSchema.safeParse(command).success).toBe(true)
    for (const change of [
      { reviewed: false },
      { reviewed: undefined },
      { previewId: undefined },
      { expectedVersion: 0 },
      { approvedBy: randomUUID() },
      { baselinePasses: false },
    ])
      expect(PublishActivityDraftCommandSchema.safeParse({ ...command, ...change }).success).toBe(
        false,
      )
  })
})
