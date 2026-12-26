import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { ActivityAssessmentResultsSchema } from '@sistemazero/core/activity-learning'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import { interactiveFixture } from '../../../core/tests/support/activity-interactive-fixture'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
  P111_INTERNAL_TOKEN,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

const correct = { kind: 'ordering', order: ['planejar', 'criar', 'testar'] }
const incorrect = { kind: 'ordering', order: ['testar', 'planejar', 'criar'] }

/**
 * Resultado agregado do simulado no PostgreSQL real: só entregas ENCERRADAS de avaliação entram,
 * a última resposta de cada etapa (com leituras e segundos do `support`) vira o fato da questão e
 * a resposta da equipe não leva perfil nem tentativa.
 */
describe.skipIf(!accessRightsDatabaseUrl)('resultado agregado do simulado (Admin)', () => {
  let h: ActivityPlayerHarness
  beforeAll(async () => {
    h = await openActivityPlayerHarness()
  }, 120_000)
  afterAll(async () => {
    await h?.close()
  }, 30_000)

  const team = {
    'x-internal-token': P111_INTERNAL_TOKEN,
    'x-auth-user-id': randomUUID(),
    'x-auth-user-role': 'staff',
    'x-auth-user-status': 'active',
  }

  async function publishAssessment(twoVariants = false, questions = 1) {
    const base = interactiveFixture()
    const variants = base.variants.map((variant) => ({
      ...variant,
      steps: Array.from({ length: questions }, (_, index) =>
        variant.steps.map((step) => (index ? { ...step, id: randomUUID() } : step)),
      ).flat(),
    }))
    if (twoVariants) {
      const first = variants[0]!
      variants.push({
        ...first,
        id: randomUUID(),
        title: 'Outra prova',
        steps: first.steps.map((step) => ({ ...step, id: randomUUID() })),
      })
    }
    const publication = ActivityPublicationContentSchema.parse({
      ...base,
      learning: {
        sourceNamespace: 'tests.learning',
        sourceKey: 'bank:diagnostic:probe',
        sourceKind: 'assessment-bank',
        skillKeys: ['sequencia'],
        prerequisiteKeys: [],
        trackKeys: [],
      },
      variants: variants.map((v) => ({
        ...v,
        interactionPolicy: { mode: 'assessment' },
        steps: v.steps.map((s) => ({
          ...s,
          learning: {
            skillKey: 'sequencia',
            sourceItemId: randomUUID(),
            problemFamilyKey: 'sequencia-do-projeto',
            purpose: 'assessment',
            domain: 'common',
          },
        })),
      })),
    })
    const library = await h.authoring.library(null)
    const prepared = await h.authoring.approvedPreview(library, publication)
    const revision = await h.libraryRepo.publish(h.author, {
      requestId: randomUUID(),
      draftId: prepared.draft.id,
      expectedVersion: prepared.draft.version,
      expectedCurrentRevisionId: null,
      previewId: prepared.preview.id,
      contentSha256: prepared.preview.contentSha256,
      reviewId: prepared.review.id,
    })
    await h.libraryRepo.changeLibraryState(h.author, {
      requestId: randomUUID(),
      libraryId: library.id,
      expectedVersion: library.version,
      action: 'publish',
    })
    const start = async (kid: Child, index = 0) => {
      await h.grantLibrary(library.id, kid.profileId)
      const listed = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')
      const license = LearnerLibraryPageSchema.parse(listed.body).items.find(
        (item) => item.libraryId === library.id,
      )!
      const result = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
        operationId: randomUUID(),
        revisionId: revision.id,
        variantId: publication.variants[index]!.id,
        origin: { kind: 'family_library', libraryLicenseId: license.libraryLicenseId },
      })
      expect(result.status).toBe(200)
      return ActivityPlayerViewSchema.parse(result.body)
    }
    return { activityId: prepared.draft.activityId, revision, start }
  }

  async function respond(kid: Child, view: ActivityPlayerView, change: Record<string, unknown>) {
    const result = await h.call(
      h.studentHeaders(kid),
      'POST',
      `/members/activity-attempts/${view.attempt.id}/interactions`,
      {
        operationId: randomUUID(),
        expectedVersion: view.attempt.version,
        stepId: view.content.steps[0]!.id,
        action: 'submit',
        state: correct,
        withSupport: false,
        ...change,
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
  }

  test('a entrega da prova grava todas as respostas de uma vez, ou nenhuma', async () => {
    const f = await publishAssessment(false, 3)
    const kid = h.child()
    let view = await f.start(kid)
    const [um, dois, tres] = view.content.steps.map((step) => step.id)
    const support = { access: false, solutionHint: false, openedHints: 0 }
    // A primeira já estava salva, com tempo e leitura: a entrega conserva os dois.
    view = await respond(kid, view, {
      action: 'save',
      state: incorrect,
      support: { ...support, access: true, readAloud: 1, activeSeconds: 30 },
    })
    const entregar = (command: Record<string, unknown>) =>
      h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${view.attempt.id}/interactions`,
        command,
      )
    const item = (stepId: string | undefined, state: unknown) => ({
      stepId,
      state,
      withSupport: false,
      support,
    })
    const comando = {
      operationId: randomUUID(),
      expectedVersion: view.attempt.version,
      action: 'submit',
      items: [item(um, correct), item(dois, incorrect), item(tres, correct)],
    }
    const antes = JSON.stringify(view.interactions)
    const invalida = await entregar({
      ...comando,
      items: [item(um, correct), item(dois, { kind: 'choice', choiceId: 'a' })],
    })
    expect(invalida.status).toBe(400)
    const intacta = await h.call(
      h.studentHeaders(kid),
      'GET',
      `/members/activity-attempts/${view.attempt.id}`,
    )
    expect(JSON.stringify(ActivityPlayerViewSchema.parse(intacta.body).interactions)).toBe(antes)

    const entregue = await entregar(comando)
    expect(entregue.status).toBe(200)
    const depois = ActivityPlayerViewSchema.parse(entregue.body)
    expect(depois.attempt.version).toBe(view.attempt.version + 1)
    expect(depois.interactions?.map((i) => [i.stepId, i.submitted, i.result]).sort()).toEqual(
      [um, dois, tres].map((id) => [id, true, 'pending']).sort(),
    )
    expect(depois.interactions?.find((i) => i.stepId === um)?.support).toMatchObject({
      access: true,
      readAloud: 1,
      activeSeconds: 30,
    })
    // A mesma entrega de novo (a resposta se perdeu na rede) não grava outra vez.
    const repetida = await entregar(comando)
    expect(repetida.status).toBe(200)
    expect(ActivityPlayerViewSchema.parse(repetida.body).attempt.version).toBe(
      depois.attempt.version,
    )
    await complete(kid, depois)
    const resultado = await h.call(
      team,
      'GET',
      `/members/admin/library-activities/${f.activityId}/assessment-results`,
    )
    expect(ActivityAssessmentResultsSchema.parse(resultado.body).revisions[0]?.averageCorrect).toBe(
      2,
    )
  })

  test('duas variantes na revisão mantêm as entregas e médias separadas', async () => {
    const f = await publishAssessment(true)
    for (const [index, state] of [correct, incorrect].entries()) {
      const kid = h.child()
      await complete(kid, await respond(kid, await f.start(kid, index), { state }))
    }
    const response = await h.call(
      team,
      'GET',
      `/members/admin/library-activities/${f.activityId}/assessment-results`,
    )
    expect(response.status).toBe(200)
    const { revisions } = ActivityAssessmentResultsSchema.parse(response.body)
    expect(
      revisions.map((r) => [r.revisionNumber, r.variantNumber, r.deliveries, r.averageCorrect]),
    ).toEqual([
      [1, 1, 1, 1],
      [1, 2, 1, 0],
    ])
  })

  test('encerradas entram; em andamento fica fora; leituras e tempo da última resposta', async () => {
    const f = await publishAssessment()
    const first = h.child(),
      second = h.child(),
      third = h.child()
    await complete(first, await respond(first, await f.start(first), { state: correct }))
    let view = await f.start(second)
    view = await respond(second, view, {
      action: 'save',
      state: incorrect,
      support: { access: false, solutionHint: false, openedHints: 0, activeSeconds: 20 },
    })
    view = await respond(second, view, {
      state: incorrect,
      support: {
        access: true,
        solutionHint: false,
        openedHints: 0,
        readAloud: 2,
        activeSeconds: 45,
      },
    })
    await complete(second, view)
    // A terceira só respondeu: não é entrega.
    await respond(third, await f.start(third), { state: incorrect })

    const response = await h.call(
      team,
      'GET',
      `/members/admin/library-activities/${f.activityId}/assessment-results`,
    )
    expect(response.status).toBe(200)
    const results = ActivityAssessmentResultsSchema.parse(response.body)
    expect(results.revisions.length).toBe(1)
    const [revision] = results.revisions
    expect(revision).toMatchObject({
      revisionNumber: 1,
      deliveries: 2,
      total: 1,
      averageCorrect: 0.5,
    })
    expect(revision?.questions[0]).toMatchObject({
      number: 1,
      correctRate: 0.5,
      blankRate: 0,
      averageActiveSeconds: 45,
      readRate: 1,
    })
    expect(revision?.sections).toEqual([{ number: 1, from: 1, to: 1, averageActiveSeconds: 45 }])
    const text = JSON.stringify(response.body)
    for (const kid of [first, second, third]) {
      expect(text.includes(kid.profileId)).toBe(false)
      expect(text.includes(kid.userId)).toBe(false)
    }
    expect(text.includes(view.attempt.id)).toBe(false)

    const refused = await h.call(
      { ...team, 'x-auth-user-role': 'customer' },
      'GET',
      `/members/admin/library-activities/${f.activityId}/assessment-results`,
    )
    expect(refused.status).toBe(403)
  })
})
