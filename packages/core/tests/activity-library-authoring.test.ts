import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityDraftContentSchema,
  ActivityLibrarySlugSchema,
  ActivityLibraryViewSchema,
  ActivityMaterialRecordSchema,
  ActivityPreviewViewSchema,
  activityMaterialBindings,
  ChangeActivityLibraryStateCommandSchema,
  CreateActivityLibraryCommandSchema,
  diagnoseActivityDraft,
  type EditorialCriterionObservation,
  emptyActivityDraftContent,
  qualifyEditorialReview,
  RecordEditorialReviewCommandSchema,
  ReserveActivityMaterialCommandSchema,
  UpdateActivityLibraryCommandSchema,
  WithdrawActivityRevisionCommandSchema,
} from '../src/activity-library'
import { first, fixture, required, withStep, withVariant } from './support/activity-library-fixture'

const codes = (issues: readonly { code: string }[]) => issues.map((item) => item.code)
function observations(
  content: ReturnType<typeof fixture>,
  pick: (
    criterion: ReturnType<typeof fixture>['criteria'][number],
  ) => Pick<EditorialCriterionObservation, 'baseline' | 'solution'>,
): EditorialCriterionObservation[] {
  return content.variants.flatMap((variant) =>
    content.criteria.map((criterion) => ({
      variantId: variant.id,
      criterionId: criterion.id,
      note: '',
      ...pick(criterion),
    })),
  )
}

describe('free libraries created by authoring', () => {
  test('any subject is a library: the slug names it, there is no fixed list of kinds', () => {
    for (const slug of ['school', 'matematica', 'biblia', 'ciencias_6-ano', 'autonomy_coexistence'])
      expect(ActivityLibrarySlugSchema.safeParse(slug).success).toBe(true)
    for (const slug of ['', 'x', 'Matematica', 'bíblia', 'com espaco', '_a', 'a-', 'a'.repeat(61)])
      expect(ActivityLibrarySlugSchema.safeParse(slug).success).toBe(false)
    const create = {
      requestId: randomUUID(),
      slug: 'biblia',
      title: 'Histórias da Bíblia',
      description: 'Atividades de criação sobre as histórias bíblicas.',
      curriculumFramework: null,
    }
    expect(CreateActivityLibraryCommandSchema.safeParse(create).success).toBe(true)
    expect(
      CreateActivityLibraryCommandSchema.safeParse({ ...create, curriculumFramework: 'BNCC' })
        .success,
    ).toBe(true)
    for (const change of [{ title: 'ab' }, { state: 'published' }, { slug: 'Bíblia' }])
      expect(CreateActivityLibraryCommandSchema.safeParse({ ...create, ...change }).success).toBe(
        false,
      )
  })
  test('the slug cannot change after creation and publishing is a server-checked action', () => {
    const update = {
      requestId: randomUUID(),
      libraryId: randomUUID(),
      expectedVersion: 1,
      title: 'Matemática criativa',
      description: '',
      curriculumFramework: 'BNCC',
    }
    expect(UpdateActivityLibraryCommandSchema.safeParse(update).success).toBe(true)
    expect(UpdateActivityLibraryCommandSchema.safeParse({ ...update, slug: 'outra' }).success).toBe(
      false,
    )
    const change = {
      requestId: randomUUID(),
      libraryId: randomUUID(),
      expectedVersion: 3,
      action: 'publish',
    }
    expect(ChangeActivityLibraryStateCommandSchema.safeParse(change).success).toBe(true)
    for (const extra of [
      { action: 'draft' },
      { publishedActivityCount: 1 },
      { expectedVersion: 0 },
    ])
      expect(
        ChangeActivityLibraryStateCommandSchema.safeParse({ ...change, ...extra }).success,
      ).toBe(false)
    expect(
      ActivityLibraryViewSchema.safeParse({
        id: randomUUID(),
        slug: 'matematica',
        title: 'Matemática criativa',
        description: '',
        curriculumFramework: 'BNCC',
        state: 'published',
        version: 2,
        publishedAt: '2026-12-02T12:00:00.000Z',
        publishedActivityCount: 1,
        activityCount: 3,
        updatedAt: '2026-12-02T12:00:00.000Z',
      }).success,
    ).toBe(true)
  })
})

describe('draft diagnosis for the preview', () => {
  test('names each missing learner document, solution and guide instead of a generic error', () => {
    const content = fixture()
    expect(diagnoseActivityDraft(content, { curriculumFramework: null })).toEqual({
      content,
      issues: [],
    })
    const missingDocument = ActivityDraftContentSchema.parse(
      withStep(content, 1, { learnerDocument: null }),
    )
    const diagnosis = diagnoseActivityDraft(missingDocument, { curriculumFramework: null })
    expect(diagnosis.content).toBeNull()
    expect(diagnosis.issues).toEqual([
      expect.objectContaining({
        code: 'LEARNER_DOCUMENT_REQUIRED',
        path: ['variants', 0, 'steps', 1, 'learnerDocument'],
      }),
    ])
    const noSolution = ActivityDraftContentSchema.parse(withVariant(content, { solution: null }))
    expect(codes(diagnoseActivityDraft(noSolution, { curriculumFramework: null }).issues)).toEqual([
      'SOLUTION_REQUIRED',
    ])
    const noGuide = ActivityDraftContentSchema.parse({ ...content, homeGuide: null })
    expect(diagnoseActivityDraft(noGuide, { curriculumFramework: null }).issues).toEqual([
      expect.objectContaining({ code: 'GUIDE_REQUIRED', path: ['homeGuide'] }),
    ])
  })
  test('everything else in the publication contract surfaces once as SCHEMA_INVALID', () => {
    const empty = emptyActivityDraftContent('Rascunho')
    const diagnosis = diagnoseActivityDraft(empty, { curriculumFramework: 'BNCC' })
    expect(diagnosis.content).toBeNull()
    expect(codes(diagnosis.issues)).toContain('CURRICULAR_REFERENCE_REQUIRED')
    expect(codes(diagnosis.issues)).toContain('SCHEMA_INVALID')
    const paths = diagnosis.issues.map((item) => JSON.stringify(item.path))
    expect(new Set(paths).size).toBe(paths.length)
  })
})

describe('editorial qualification bound to the previewed content', () => {
  test('a real authorial gap with a solution that meets every criterion qualifies', () => {
    const content = fixture()
    expect(
      qualifyEditorialReview(
        content,
        observations(content, () => ({ baseline: 'not_met', solution: 'met' })),
      ),
    ).toEqual([])
  })
  test('a starting project that already satisfies everything is refused', () => {
    const content = fixture()
    const result = qualifyEditorialReview(
      content,
      observations(content, () => ({ baseline: 'met', solution: 'met' })),
    )
    expect(codes(result)).toContain('BASELINE_ALREADY_SATISFIES')
    expect(codes(result)).toContain('AUTHORIAL_GAP_MISSING')
  })
  test('solution failing, inconclusive observation and incomplete coverage all block approval', () => {
    const content = fixture()
    expect(
      codes(
        qualifyEditorialReview(
          content,
          observations(content, () => ({ baseline: 'not_met', solution: 'not_met' })),
        ),
      ),
    ).toEqual(['SOLUTION_NOT_MEETING'])
    expect(
      codes(
        qualifyEditorialReview(
          content,
          observations(content, () => ({ baseline: 'inconclusive', solution: 'met' })),
        ),
      ),
    ).toEqual(['QUALIFICATION_INCONCLUSIVE'])
    const complete = observations(content, () => ({ baseline: 'not_met', solution: 'met' }))
    expect(codes(qualifyEditorialReview(content, []))).toEqual(['REVIEW_CRITERIA_MISMATCH'])
    expect(
      codes(
        qualifyEditorialReview(content, [
          ...complete,
          { ...first(complete), criterionId: randomUUID() },
        ]),
      ),
    ).toEqual(['REVIEW_CRITERIA_MISMATCH'])
  })
  test('the review command carries the preview hash, never a reviewer or a declared pass', () => {
    const content = fixture()
    const command = {
      requestId: randomUUID(),
      previewId: randomUUID(),
      contentSha256: 'a'.repeat(64),
      decision: 'approved',
      summary: 'Partida com lacuna real e solução coerente.',
      criteria: observations(content, () => ({ baseline: 'not_met', solution: 'met' })),
    }
    expect(RecordEditorialReviewCommandSchema.safeParse(command).success).toBe(true)
    for (const change of [
      { reviewerId: randomUUID() },
      { qualified: true },
      { criteria: [] },
      { criteria: [...command.criteria, ...command.criteria] },
      { contentSha256: 'A'.repeat(64) },
    ])
      expect(RecordEditorialReviewCommandSchema.safeParse({ ...command, ...change }).success).toBe(
        false,
      )
  })
})

describe('materials, licenses and withdrawals', () => {
  test('every referenced material carries the audience its record must have', () => {
    const content = fixture(),
      variant = first(content.variants)
    const bindings = activityMaterialBindings(content)
    const audienceOf = (materialId: string) =>
      bindings.filter((item) => item.materialId === materialId).map((item) => item.audience)
    expect(audienceOf(required(variant.solution).materialId)).toEqual(['reviewer'])
    expect(audienceOf(required(variant.baseline).materialId)).toEqual(['learner'])
    expect(audienceOf(required(content.homeGuide).materialId)).toEqual(['guardian'])
    expect(audienceOf(required(content.professionalGuide).materialId)).toEqual(['professional'])
    for (const step of variant.steps)
      expect(audienceOf(required(step.learnerDocument).materialId)).toEqual(['learner'])
    expect(new Set(bindings.map((item) => `${item.audience}:${item.materialId}`)).size).toBe(
      bindings.length,
    )
  })
  test('the license lives on the material record; the reservation lets the server refuse it by name', () => {
    const reserve = {
      requestId: randomUUID(),
      sha256: 'a'.repeat(64),
      mime: 'application/pdf',
      bytes: 1024,
      audience: 'learner',
      title: 'Documento da etapa 1',
      licenseRef: 'proprio',
      licenseNote: 'Produção da equipe.',
    }
    expect(ReserveActivityMaterialCommandSchema.safeParse(reserve).success).toBe(true)
    expect(
      ReserveActivityMaterialCommandSchema.safeParse({
        ...reserve,
        licenseRef: null,
        licenseNote: null,
      }).success,
    ).toBe(true)
    for (const change of [{ bytes: 0 }, { mime: 'PDF' }, { url: 'https://x.test/a.pdf' }])
      expect(
        ReserveActivityMaterialCommandSchema.safeParse({ ...reserve, ...change }).success,
      ).toBe(false)
    const record = {
      ...reserve,
      id: randomUUID(),
      state: 'confirmed',
      createdAt: '2026-12-02T12:00:00.000Z',
      confirmedAt: '2026-12-02T12:01:00.000Z',
    }
    const { requestId: _requestId, ...stored } = record
    expect(ActivityMaterialRecordSchema.safeParse(stored).success).toBe(true)
    expect(ActivityMaterialRecordSchema.safeParse({ ...stored, licenseRef: null }).success).toBe(
      false,
    )
  })
  test('withdrawal names reason and impact, and a revision never replaces itself', () => {
    const revisionId = randomUUID()
    const command = {
      requestId: randomUUID(),
      revisionId,
      expectedCurrentRevisionId: revisionId,
      reason: 'safety',
      impact: 'O material da etapa 2 tinha um link externo indevido.',
      replacementRevisionId: null,
    }
    expect(WithdrawActivityRevisionCommandSchema.safeParse(command).success).toBe(true)
    for (const change of [
      { impact: 'curto' },
      { reason: 'other' },
      { replacementRevisionId: revisionId },
      { blocksExecution: true },
    ])
      expect(
        WithdrawActivityRevisionCommandSchema.safeParse({ ...command, ...change }).success,
      ).toBe(false)
  })
  test('a preview view only carries coded issues the server and the admin both understand', () => {
    const preview = {
      id: randomUUID(),
      draftId: randomUUID(),
      draftVersion: 2,
      libraryVersion: 1,
      contentSha256: 'b'.repeat(64),
      ready: false,
      issues: [
        { code: 'MATERIAL_UNVERIFIED', path: ['homeGuide'], message: 'Material sem envio.' },
      ],
      createdAt: '2026-12-02T12:00:00.000Z',
    }
    expect(ActivityPreviewViewSchema.safeParse(preview).success).toBe(true)
    expect(
      ActivityPreviewViewSchema.safeParse({
        ...preview,
        issues: [{ code: 'LOOKS_FINE', path: [], message: 'ok' }],
      }).success,
    ).toBe(false)
  })
})
