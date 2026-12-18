import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  ActivityAssessmentPlanSchema,
  ActivityGuardianLearningReportStoredSchema,
} from '@sistemazero/core/activity-learning'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import { eq } from 'drizzle-orm'
import { interactiveFixture } from '../../../core/tests/support/activity-interactive-fixture'
import { questionChoice } from '../../../core/tests/support/activity-question-fixtures'
import { activityAssessmentPlans } from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/**
 * O plano da prova do Arquiteto (18/12/2026), com PostgreSQL real e as migrations oficiais (0339):
 * gravar a estratégia e a meta, mostrar o processo depois de entregar, o relatório do responsável
 * com e sem o processo e a recusa da estratégia depois de entregar.
 */
describe.skipIf(!accessRightsDatabaseUrl)('o plano da prova do Arquiteto', () => {
  let h: ActivityPlayerHarness
  beforeAll(async () => {
    h = await openActivityPlayerHarness()
  }, 120_000)
  afterAll(async () => {
    await h?.close()
  }, 30_000)

  function publication() {
    const base = interactiveFixture()
    return ActivityPublicationContentSchema.parse({
      ...base,
      learning: {
        sourceNamespace: 'tests.arquiteto',
        sourceKey: 'bank:exam:obmep-2-fase-1',
        sourceKind: 'assessment-bank',
        skillKeys: ['arquiteto-aula-11'],
        prerequisiteKeys: [],
        trackKeys: [],
      },
      variants: base.variants.map((variant) => ({
        ...variant,
        interactionPolicy: { mode: 'assessment' },
        steps: variant.steps.map((step) => ({
          ...step,
          workspace: { kind: 'interactive', interaction: { ...questionChoice, hints: [] } },
          learning: {
            skillKey: 'arquiteto-aula-11',
            sourceItemId: randomUUID(),
            problemFamilyKey: 'simulado-arquiteto:obmep-2-fase-1',
            purpose: 'assessment',
            domain: 'common',
          },
        })),
      })),
    })
  }

  async function start(kid = h.child()) {
    const content = publication()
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

  const plan = (kid: Child, view: ActivityPlayerView, body: unknown) =>
    h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${view.attempt.id}/assessment-plan`,
      body,
    )

  async function answerAndComplete(kid: Child, view: ActivityPlayerView) {
    const choice = questionChoice.config.choices.find(
      (item) => item.id !== questionChoice.solution.answerId,
    )
    const answered = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${view.attempt.id}/interactions`,
      {
        operationId: randomUUID(),
        expectedVersion: view.attempt.version,
        stepId: view.content.steps[0]?.id,
        action: 'submit',
        state: { kind: 'choice', choiceId: choice?.id ?? null },
        withSupport: false,
        support: {
          access: false,
          solutionHint: false,
          openedHints: 0,
          checked: true,
          checkMethod: 'estimate',
          struck: [questionChoice.solution.answerId],
        },
      },
    )
    expect(answered.status).toBe(200)
    const after = ActivityPlayerViewSchema.parse(answered.body)
    const done = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${view.attempt.id}/complete`,
      { operationId: randomUUID(), expectedVersion: after.attempt.version },
    )
    expect(done.status).toBe(200)
    return ActivityPlayerViewSchema.parse(done.body)
  }

  const reportOf = async (kid: Child) => {
    const report = await h.call(
      h.parentHeaders(h.parentOf(kid)),
      'GET',
      `/members/parents/children/${kid.profileId}/activity-learning`,
    )
    expect(report.status).toBe(200)
    return ActivityGuardianLearningReportStoredSchema.parse(report.body).assessments.items[0]
      ?.report
  }

  test('o plano, o processo guardado por padrão e mostrado quando a criança escolhe', async () => {
    const { kid, view } = await start()
    const read = await h.call(
      h.studentHeaders(kid),
      'GET',
      `/members/activity-attempts/${view.attempt.id}/assessment-plan`,
    )
    expect(ActivityAssessmentPlanSchema.parse(read.body)).toMatchObject({
      strategy: 'two_passes',
      goalMinutes: 38,
      shareProcess: false,
    })
    const chosen = await plan(kid, view, { strategy: 'order', goalMinutes: 45 })
    expect(chosen.status).toBe(200)
    // Outra criança não acha a tentativa.
    expect((await plan(h.child(), view, { goalMinutes: 30 })).status).toBe(404)

    await answerAndComplete(kid, view)
    // Depois de entregar, a estratégia não muda mais.
    expect((await plan(kid, view, { goalMinutes: 30 })).status).toBe(409)

    const hidden = await reportOf(kid)
    expect(hidden?.processShared).toBe(false)
    expect(hidden?.plan).toEqual({ strategy: 'order', goalMinutes: 45 })
    expect(hidden?.questions[0]?.checkMethod).toBeUndefined()
    expect(hidden?.checkMethods).toBeUndefined()

    expect((await plan(kid, view, { shareProcess: true })).status).toBe(200)
    const shown = await reportOf(kid)
    expect(shown?.processShared).toBe(true)
    expect(shown?.questions[0]).toMatchObject({ checkMethod: 'estimate', struckCorrect: true })

    const rows = await h.db
      .select()
      .from(activityAssessmentPlans)
      .where(eq(activityAssessmentPlans.attemptId, view.attempt.id))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      profileId: kid.profileId,
      strategy: 'order',
      goalMinutes: 45,
      shareProcess: true,
    })
  })
})
