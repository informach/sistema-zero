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
  AssessmentSharedSummarySchema,
  AssessmentShareLinkCreatedSchema,
  RealizadorOwnSummarySchema,
} from '@sistemazero/core/activity-learning'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import { eq } from 'drizzle-orm'
import { interactiveFixture } from '../../../core/tests/support/activity-interactive-fixture'
import { questionChoice } from '../../../core/tests/support/activity-question-fixtures'
import {
  activityAssessmentPlans,
  activityAssessmentShareLinks,
  realizadorPlacements,
} from '../../src/infrastructure/persistence/drizzle/schema'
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

  type Faixa = 'arquiteto' | 'visionario' | 'realizador' | 'financas'
  const FAIXA = {
    arquiteto: { skill: 'arquiteto-aula-11', family: 'simulado-arquiteto:obmep-2-fase-1' },
    visionario: { skill: 'visionario-aula-36', family: 'simulado-visionario:obmep-3-fase-1' },
    realizador: { skill: 'realizador-aula-49', family: 'simulado-realizador:base' },
    financas: {
      skill: 'visionario-aula-36',
      family: 'simulado-visionario:educacao-financeira:orcamento:peso-3',
    },
  } as const
  function publication(faixa: Faixa = 'arquiteto') {
    const base = interactiveFixture()
    // No Visionário, a questão traz as três faixas da estimativa e a faixa certa.
    const interaction =
      faixa !== 'arquiteto'
        ? {
            ...questionChoice,
            hints: [],
            config: {
              ...questionChoice.config,
              estimate: { bands: ['pouco', 'mais ou menos', 'muito'] },
            },
            solution: { ...questionChoice.solution, estimateBand: 1 },
          }
        : { ...questionChoice, hints: [] }
    return ActivityPublicationContentSchema.parse({
      ...base,
      learning: {
        sourceNamespace: `tests.${faixa}`,
        sourceKey: 'bank:exam:obmep-fase-1',
        sourceKind: 'assessment-bank',
        skillKeys: [FAIXA[faixa].skill],
        prerequisiteKeys: [],
        trackKeys: [],
      },
      variants: base.variants.map((variant) => ({
        ...variant,
        interactionPolicy: { mode: 'assessment' },
        steps: variant.steps.map((step) => ({
          ...step,
          workspace: { kind: 'interactive', interaction },
          learning: {
            skillKey: FAIXA[faixa].skill,
            sourceItemId: randomUUID(),
            problemFamilyKey: FAIXA[faixa].family,
            purpose: 'assessment',
            domain: 'common',
          },
        })),
      })),
    })
  }

  async function start(kid = h.child(), faixa: Faixa = 'arquiteto') {
    const content = publication(faixa)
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

  async function answerAndComplete(
    kid: Child,
    view: ActivityPlayerView,
    support: Record<string, unknown> = {
      checked: true,
      checkMethod: 'estimate',
      struck: [questionChoice.solution.answerId],
    },
  ) {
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
          activeSeconds: 90,
          ...support,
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

  const itemOf = async (kid: Child) => {
    const report = await h.call(
      h.parentHeaders(h.parentOf(kid)),
      'GET',
      `/members/parents/children/${kid.profileId}/activity-learning`,
    )
    expect(report.status).toBe(200)
    return ActivityGuardianLearningReportStoredSchema.parse(report.body).assessments.items[0]
  }
  const reportOf = async (kid: Child) => (await itemOf(kid))?.report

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

  test('Visionário: o nível do adulto decide o relatório, e o plano do dia fica gravado', async () => {
    const kid = h.child()
    const { view } = await start(kid, 'visionario')
    expect((await plan(kid, view, { todaySections: 2 })).status).toBe(200)
    await answerAndComplete(kid, view, { estimate: 1, consulted: true, skipReason: 'long' })
    // Depois de entregar, o plano do dia não muda mais; o nível, sim.
    expect((await plan(kid, view, { todaySections: 1 })).status).toBe(409)

    // Sem escolher: acertos e tempo, sem o processo e sem o tempo de cada questão.
    const padrao = await reportOf(kid)
    expect(padrao?.shareLevel).toBe('scores')
    expect(padrao?.plan).toEqual({ strategy: 'two_passes', goalMinutes: 38, todaySections: 2 })
    expect(padrao?.questions[0]?.activeSeconds).toBeNull()
    expect(padrao?.questions[0]?.estimateInBand).toBeUndefined()
    expect(padrao?.estimates).toBeUndefined()

    expect((await plan(kid, view, { shareLevel: 'process' })).status).toBe(200)
    const processo = await reportOf(kid)
    expect(processo?.questions[0]).toMatchObject({
      estimateInBand: true,
      consulted: true,
      skipReason: 'long',
    })
    expect(processo?.estimates).toEqual({ questions: 1, inBand: 1 })

    expect((await plan(kid, view, { shareLevel: 'done' })).status).toBe(200)
    const so = await itemOf(kid)
    expect(so?.correctItems).toBeNull()
    // Nem a soma por habilidade leva os acertos desta prova ao adulto.
    const inteiro = await h.call(
      h.parentHeaders(h.parentOf(kid)),
      'GET',
      `/members/parents/children/${kid.profileId}/activity-learning`,
    )
    const skills = ActivityGuardianLearningReportStoredSchema.parse(inteiro.body).skills
    expect(
      skills
        .filter((skill) => skill.skillKey === 'visionario-aula-36')
        .every((skill) => skill.assessmentItems === 0 && skill.correctAssessmentItems === 0),
    ).toBe(true)
    expect(so?.report).toMatchObject({ shareLevel: 'done', total: 0, questions: [] })

    const [row] = await h.db
      .select()
      .from(activityAssessmentPlans)
      .where(eq(activityAssessmentPlans.attemptId, view.attempt.id))
    expect(row).toMatchObject({ shareLevel: 'done', shareProcess: false, todaySections: 2 })
  })

  test('Educação financeira: 25 minutos por trecho de quem não escolheu, e 20 é aceito', async () => {
    const { kid, view } = await start(h.child(), 'financas')
    const semMeta = await plan(kid, view, { strategy: 'order' })
    expect(ActivityAssessmentPlanSchema.parse(semMeta.body).goalMinutes).toBe(25)
    const vinte = await plan(kid, view, { goalMinutes: 20 })
    expect(ActivityAssessmentPlanSchema.parse(vinte.body).goalMinutes).toBe(20)
    // Quem não escolheu no Realizador segue sem meta.
    const adulto = await start(h.child(), 'realizador')
    const naOrdem = await plan(adulto.kid, adulto.view, { strategy: 'order' })
    expect(ActivityAssessmentPlanSchema.parse(naOrdem.body).goalMinutes).toBe(0)
  })

  test('Realizador: sem meta, o resumo só da pessoa, o link e a sondagem', async () => {
    const kid = h.child()
    const { view } = await start(kid, 'realizador')
    expect(await itemOf(kid)).toBeUndefined()
    expect((await plan(kid, view, { goalMinutes: 0 })).status).toBe(200)
    // Sem meta e a calculadora só valem no Realizador.
    const outra = await start(h.child(), 'visionario')
    expect((await plan(outra.kid, outra.view, { goalMinutes: 0 })).status).toBe(400)
    expect((await plan(outra.kid, outra.view, { calculator: 'off' })).status).toBe(400)
    await answerAndComplete(kid, view, { estimate: 1, calculator: true, consulted: true })

    // O responsável não recebe nada desta prova.
    expect(await itemOf(kid)).toBeUndefined()

    const own = await h.call(
      h.studentHeaders(kid),
      'GET',
      `/members/activity-attempts/${view.attempt.id}/summary`,
    )
    expect(own.status).toBe(200)
    const resumo = RealizadorOwnSummarySchema.parse(own.body)
    expect(resumo.report.calculatorQuestions).toBe(1)
    expect(resumo.report.plan).toMatchObject({ goalMinutes: 0 })
    // Outra pessoa não lê o resumo.
    expect(
      (
        await h.call(
          h.studentHeaders(h.child()),
          'GET',
          `/members/activity-attempts/${view.attempt.id}/summary`,
        )
      ).status,
    ).toBe(404)

    const headers: Record<string, string> = {
      ...h.studentHeaders(kid),
      'x-auth-profile-name': 'Ana%20Paula',
    }
    const created = await h.call(
      headers,
      'POST',
      `/members/activity-attempts/${view.attempt.id}/share-links`,
      { level: 'scores' },
    )
    expect(created.status).toBe(201)
    const link = AssessmentShareLinkCreatedSchema.parse(created.body)
    const [row] = await h.db
      .select()
      .from(activityAssessmentShareLinks)
      .where(eq(activityAssessmentShareLinks.id, link.id))
    expect(row?.tokenHash).not.toBe(link.token)
    expect(row?.firstName).toBe('Ana')
    const publico = {
      'content-type': 'application/json',
      'x-internal-token': headers['x-internal-token'] ?? '',
    }
    const shared = await h.call(publico, 'POST', '/members/public/assessment-shares/lookup', {
      token: link.token,
    })
    expect(shared.status).toBe(200)
    const visto = AssessmentSharedSummarySchema.parse(shared.body)
    expect(visto).toMatchObject({ firstName: 'Ana', level: 'scores' })
    expect(visto.report.calculatorQuestions).toBeUndefined()
    expect(
      (
        await h.call(
          h.studentHeaders(kid),
          'DELETE',
          `/members/activity-attempts/${view.attempt.id}/share-links/${link.id}`,
        )
      ).status,
    ).toBe(204)
    expect(
      (
        await h.call(publico, 'POST', '/members/public/assessment-shares/lookup', {
          token: link.token,
        })
      ).status,
    ).toBe(404)
    expect(
      (
        await h.call(publico, 'POST', '/members/public/assessment-shares/lookup', {
          token: 'B'.repeat(43),
        })
      ).status,
    ).toBe(404)

    expect(
      (await h.call(h.studentHeaders(kid), 'GET', '/members/realizador/placement')).status,
    ).toBe(404)
    const saved = await h.call(h.studentHeaders(kid), 'PUT', '/members/realizador/placement', {
      objective: 'dia',
      suggested: 'intermediaria',
      chosen: 'base',
    })
    expect(saved.status).toBe(200)
    const [placement] = await h.db
      .select()
      .from(realizadorPlacements)
      .where(eq(realizadorPlacements.profileId, kid.profileId))
    expect(placement).toMatchObject({
      objective: 'dia',
      suggested: 'intermediaria',
      chosen: 'base',
    })
  })
})
