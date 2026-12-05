import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityMeasurementReportSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import {
  type ActivityPlayerHarness,
  type Child,
  openActivityPlayerHarness,
  P111_INTERNAL_TOKEN,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/**
 * Medição agregada do Jogo de Treino no PostgreSQL real (migration 0259): a criança grava pela
 * tentativa, a soma não leva o perfil e a equipe lê o relatório por atividade.
 */
describe.skipIf(!accessRightsDatabaseUrl)('medição agregada do Jogo de Treino', () => {
  let h: ActivityPlayerHarness
  let published: Awaited<ReturnType<ActivityPlayerHarness['authoring']['publishedLibrary']>>
  let homeVariant: string
  let projectStep: string
  let playStep: string

  beforeAll(async () => {
    h = await openActivityPlayerHarness()
    published = await h.authoring.publishedLibrary()
    const home = published.activity.publication.variants.find((v) => v.audience === 'home')
    if (!home) throw new Error('fixture sem variante para casa')
    homeVariant = home.id
    const [build, play] = home.steps
    if (!build || !play) throw new Error('fixture sem etapas')
    projectStep = build.id
    playStep = play.id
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

  async function attemptFor(kid: Child) {
    await h.grantLibrary(published.library.id, kid.profileId)
    const listed = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')
    const card = LearnerLibraryPageSchema.parse(listed.body).items.find(
      (item) => item.libraryId === published.library.id,
    )
    if (!card) throw new Error('biblioteca não listada')
    const started = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
      operationId: randomUUID(),
      revisionId: published.activity.revision.id,
      variantId: homeVariant,
      origin: { kind: 'family_library', libraryLicenseId: card.libraryLicenseId },
    })
    expect(started.status).toBe(200)
    return (started.body.attempt as { id: string }).id
  }

  test('duas crianças somam na mesma linha e o relatório não leva perfil', async () => {
    const first = h.child()
    const second = h.child()
    for (const kid of [first, second]) {
      const attemptId = await attemptFor(kid)
      const recorded = await h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${attemptId}/measurements`,
        {
          items: [
            { kind: 'round', stepId: playStep, correct: true, firstTry: true },
            { kind: 'round', stepId: playStep, correct: false, firstTry: false },
            { kind: 'time', stepId: projectStep, seconds: 90 },
          ],
        },
      )
      expect(recorded.status).toBe(200)
      expect(recorded.body).toEqual({ recorded: 3 })
    }

    const report = await h.call(
      team,
      'GET',
      `/members/admin/library-activities/${published.activity.revision.activityId}/measurements`,
    )
    expect(report.status).toBe(200)
    const parsed = ActivityMeasurementReportSchema.parse(report.body)
    const play = parsed.rows.find((row) => row.stepId === playStep)
    const build = parsed.rows.find((row) => row.stepId === projectStep)
    expect(play?.rounds).toBe(4)
    expect(play?.correctRounds).toBe(2)
    expect(play?.firstTryRounds).toBe(2)
    expect(play?.afterCompletion).toBe(false)
    expect(build?.seconds).toBe(180)
    expect(build?.timeReports).toBe(2)
    expect(JSON.stringify(report.body).includes(first.profileId)).toBe(false)
  })

  test('rodada fora da etapa de jogar, etapa de outra atividade e tentativa alheia são recusadas', async () => {
    const kid = h.child()
    const attemptId = await attemptFor(kid)
    const path = `/members/activity-attempts/${attemptId}/measurements`
    const wrongStage = await h.call(h.studentHeaders(kid), 'POST', path, {
      items: [{ kind: 'round', stepId: projectStep, correct: true, firstTry: false }],
    })
    expect(wrongStage.status).toBe(400)
    const foreignStep = await h.call(h.studentHeaders(kid), 'POST', path, {
      items: [{ kind: 'time', stepId: randomUUID(), seconds: 5 }],
    })
    expect(foreignStep.status).toBe(400)
    const other = await h.call(h.studentHeaders(h.child()), 'POST', path, {
      items: [{ kind: 'time', stepId: projectStep, seconds: 5 }],
    })
    expect(other.status).toBe(404)
  })

  test('só a equipe lê o relatório', async () => {
    const kid = h.child()
    const refused = await h.call(
      h.studentHeaders(kid),
      'GET',
      `/members/admin/library-activities/${published.activity.revision.activityId}/measurements`,
    )
    expect(refused.status).toBe(403)
  })
})
