import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  ActivityAssessmentGradeSchema,
  ActivityGuardianLearningReportStoredSchema,
} from '@sistemazero/core/activity-learning'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import { eq } from 'drizzle-orm'
import { interactiveFixture } from '../../../core/tests/support/activity-interactive-fixture'
import { questionJustification } from '../../../core/tests/support/activity-question-fixtures'
import { activityAssessmentGrades } from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/**
 * A nota do responsável no item c da 2ª fase da OBMEP do Inventor (18/12/2026), com PostgreSQL
 * real e as migrations oficiais (0338): gravar, trocar, ler no relatório e as recusas.
 */
describe.skipIf(!accessRightsDatabaseUrl)('a nota do item c: gravar e trocar', () => {
  let h: ActivityPlayerHarness
  beforeAll(async () => {
    h = await openActivityPlayerHarness()
  }, 120_000)
  afterAll(async () => {
    await h?.close()
  }, 30_000)

  function publication(family: string) {
    const base = interactiveFixture()
    return ActivityPublicationContentSchema.parse({
      ...base,
      learning: {
        sourceNamespace: 'tests.inventor',
        sourceKey: 'bank:exam:obmep-1-fase-2',
        sourceKind: 'assessment-bank',
        skillKeys: ['inventor-aula-09'],
        prerequisiteKeys: [],
        trackKeys: [],
      },
      variants: base.variants.map((variant) => ({
        ...variant,
        interactionPolicy: { mode: 'assessment' },
        steps: variant.steps.map((step) => ({
          ...step,
          workspace: { kind: 'interactive', interaction: { ...questionJustification, hints: [] } },
          learning: {
            skillKey: 'inventor-aula-09',
            sourceItemId: randomUUID(),
            problemFamilyKey: family,
            purpose: 'assessment',
            domain: 'common',
          },
        })),
      })),
    })
  }

  async function start(content: ReturnType<typeof publication>, kid = h.child()) {
    const library = await h.authoring.library(null)
    const approved = await h.authoring.approvedPreview(library, content)
    const revision = await h.libraryRepo.publish(h.author, {
      requestId: randomUUID(),
      draftId: approved.draft.id,
      expectedVersion: approved.draft.version,
      expectedCurrentRevisionId: null,
      previewId: approved.preview.id,
      contentSha256: approved.preview.contentSha256,
      reviewId: approved.review.id,
    })
    await h.libraryRepo.changeLibraryState(h.author, {
      requestId: randomUUID(),
      libraryId: library.id,
      expectedVersion: library.version,
      action: 'publish',
    })
    await h.grantLibrary(library.id, kid.profileId)
    const listed = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')
    const card = LearnerLibraryPageSchema.parse(listed.body).items.find(
      (item) => item.libraryId === library.id,
    )
    if (!card) throw new Error('A biblioteca da prova não apareceu.')
    const started = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
      operationId: randomUUID(),
      revisionId: revision.id,
      variantId: content.variants[0]?.id,
      origin: { kind: 'family_library', libraryLicenseId: card.libraryLicenseId },
    })
    expect(started.status).toBe(200)
    return { kid, view: ActivityPlayerViewSchema.parse(started.body) }
  }

  async function answer(kid: Child, view: ActivityPlayerView, state: unknown) {
    const result = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${view.attempt.id}/interactions`,
      {
        operationId: randomUUID(),
        expectedVersion: view.attempt.version,
        stepId: view.content.steps[0]?.id,
        action: 'submit',
        state,
        withSupport: false,
      },
    )
    expect(result.status).toBe(200)
    return ActivityPlayerViewSchema.parse(result.body)
  }

  async function complete(kid: Child, view: ActivityPlayerView) {
    const result = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${view.attempt.id}/complete`,
      { operationId: randomUUID(), expectedVersion: view.attempt.version },
    )
    expect(result.status).toBe(200)
    return ActivityPlayerViewSchema.parse(result.body)
  }

  const grade = (
    parent: ReturnType<ActivityPlayerHarness['parentOf']>,
    kid: Child,
    view: ActivityPlayerView,
    body: unknown,
  ) =>
    h.call(
      h.parentHeaders(parent),
      'PUT',
      `/members/parents/children/${kid.profileId}/activity-assessments/${view.attempt.id}/grades/${view.content.steps[0]?.id}`,
      body,
    )

  test('a prova do Realizador não recebe nota pelo responsável, mesmo com o id da tentativa', async () => {
    const { kid, view } = await start(publication('simulado-realizador:aberta:q1:c'))
    const parent = h.parentOf(kid)
    const answered = await answer(kid, view, { kind: 'justification', answer: 'São 28 lugares.' })
    expect((await grade(parent, kid, answered, { points: 6 })).status).toBe(404)
    const done = await complete(kid, answered)
    expect((await grade(parent, kid, done, { points: 6 })).status).toBe(404)
  })

  test('o responsável marca, troca, e o relatório lê a nota; as recusas não gravam', async () => {
    const family = 'simulado-inventor:obmep-1-fase-2:q1:c'
    const { kid, view: opened } = await start(publication(family))
    const parent = h.parentOf(kid)
    const answered = await answer(kid, opened, {
      kind: 'justification',
      answer: 'Com 7 mesas há 28 lugares; faltam 2.',
    })
    // Antes de encerrar, a nota espera.
    expect((await grade(parent, kid, answered, { points: 6 })).status).toBe(409)
    const done = await complete(kid, answered)

    const first = await grade(parent, kid, done, { points: 6 })
    expect(first.status).toBe(200)
    expect(ActivityAssessmentGradeSchema.parse(first.body).points).toBe(6)
    const second = await grade(parent, kid, done, { points: 10 })
    expect(second.status).toBe(200)
    const rows = await h.db
      .select()
      .from(activityAssessmentGrades)
      .where(eq(activityAssessmentGrades.attemptId, done.attempt.id))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ profileId: kid.profileId, points: 10, gradedBy: parent.userId })

    // Fora dos níveis, de outro responsável ou de outro passo: nada muda.
    expect((await grade(parent, kid, done, { points: 7 })).status).toBe(400)
    expect((await grade(h.parentOf(), kid, done, { points: 2 })).status).toBe(404)
    expect(
      (
        await h.call(
          h.parentHeaders(parent),
          'PUT',
          `/members/parents/children/${kid.profileId}/activity-assessments/${done.attempt.id}/grades/${randomUUID()}`,
          { points: 2 },
        )
      ).status,
    ).toBe(404)

    const report = await h.call(
      h.parentHeaders(parent),
      'GET',
      `/members/parents/children/${kid.profileId}/activity-learning`,
    )
    expect(report.status).toBe(200)
    const question = ActivityGuardianLearningReportStoredSchema.parse(report.body).assessments
      .items[0]?.report?.questions[0]
    expect(question).toMatchObject({
      outcome: 'recorded',
      grade: 10,
      explained: {
        stepId: done.content.steps[0]?.id,
        text: 'Com 7 mesas há 28 lugares; faltam 2.',
        sampleResponse: questionJustification.solution.sampleResponse,
        gradable: true,
      },
    })
    const after = await h.db
      .select()
      .from(activityAssessmentGrades)
      .where(eq(activityAssessmentGrades.attemptId, done.attempt.id))
    expect(after[0]?.points).toBe(10)
  })

  test('em branco ou fora do item c não recebe nota', async () => {
    const blank = await start(publication('simulado-inventor:obmep-1-fase-2:q2:c'))
    const parentBlank = h.parentOf(blank.kid)
    const blankDone = await complete(
      blank.kid,
      await answer(blank.kid, blank.view, { kind: 'justification', answer: '', blank: true }),
    )
    expect((await grade(parentBlank, blank.kid, blankDone, { points: 2 })).status).toBe(409)

    const other = await start(publication('simulado-inventor:obmep-1-fase-2:q2:b'))
    const parentOther = h.parentOf(other.kid)
    const otherDone = await complete(
      other.kid,
      await answer(other.kid, other.view, { kind: 'justification', answer: 'Explicação.' }),
    )
    expect((await grade(parentOther, other.kid, otherDone, { points: 2 })).status).toBe(409)
    const rows = await h.db.select().from(activityAssessmentGrades)
    expect(
      rows.filter((row) => [blankDone.attempt.id, otherDone.attempt.id].includes(row.attemptId)),
    ).toEqual([])
  })
})
