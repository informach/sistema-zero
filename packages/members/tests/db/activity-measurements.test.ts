import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityMeasurementReportSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import type { PgTransactionConfig } from 'drizzle-orm/pg-core'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { activityMeasurements } from '../../src/infrastructure/persistence/drizzle/schema'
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
    // O relógio da fixture é fixo e o do PostgreSQL continua correndo. Sincronizar
    // antes do pedido, sem avançar a janela durante a operação que estamos testando.
    h.setNow(new Date())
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
            {
              kind: 'round',
              afterCompletion: false,
              stepId: playStep,
              correct: true,
              firstTry: true,
            },
            {
              kind: 'round',
              afterCompletion: false,
              stepId: playStep,
              correct: false,
              firstTry: false,
            },
            { kind: 'time', afterCompletion: false, stepId: projectStep, seconds: 90 },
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
      items: [
        {
          kind: 'round',
          afterCompletion: false,
          stepId: projectStep,
          correct: true,
          firstTry: false,
        },
      ],
    })
    expect(wrongStage.status).toBe(400)
    const foreignStep = await h.call(h.studentHeaders(kid), 'POST', path, {
      items: [{ kind: 'time', afterCompletion: false, stepId: randomUUID(), seconds: 5 }],
    })
    expect(foreignStep.status).toBe(400)
    const other = await h.call(h.studentHeaders(h.child()), 'POST', path, {
      items: [{ kind: 'time', afterCompletion: false, stepId: projectStep, seconds: 5 }],
    })
    expect(other.status).toBe(404)
  })

  test('a medição usa a variante autorizada sem montar o histórico do player', async () => {
    const kid = h.child()
    const path = `/members/activity-attempts/${await attemptFor(kid)}`
    const view = spyOn(h.player.attempts, 'view')
    const full = spyOn(DrizzleActivityLibraryRepository.prototype, 'pinnedRevision')
    const check = spyOn(DrizzleActivityLibraryRepository.prototype, 'revisionExecution')
    try {
      const recorded = await h.call(h.studentHeaders(kid), 'POST', `${path}/measurements`, {
        items: [{ kind: 'time', afterCompletion: false, stepId: projectStep, seconds: 5 }],
      })
      expect(recorded.status).toBe(200)
      expect(view).not.toHaveBeenCalled()
      expect(full).toHaveBeenCalledTimes(1)
      // Antes da autorização e novamente na transação, depois das travas.
      expect(check).toHaveBeenCalledTimes(2)
      expect(check.mock.calls[1]?.[1]).toBeDefined()
      expect((await h.call(h.studentHeaders(kid), 'GET', path)).status).toBe(200)
      expect(view).toHaveBeenCalledTimes(1)
    } finally {
      full.mockRestore()
      check.mockRestore()
      view.mockRestore()
    }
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

  test('janela fechada durante as travas: nova conferência, uma única soma', async () => {
    h.setNow(new Date())
    const kid = h.child()
    const id = await attemptFor(kid)
    const sql = h.database.connection.sql
    const total = async () =>
      Number(
        (
          await sql`select coalesce(sum(seconds),0)::text as n from members.activity_measurements`
        )[0]?.n,
      )
    const before = await total()
    const proto = DrizzleActivityLibraryRepository.prototype
    const original = proto.revisionExecution
    let delayed = false
    const observer = spyOn(proto, 'revisionExecution').mockImplementation(async function (
      this: DrizzleActivityLibraryRepository,
      ...args: Parameters<typeof original>
    ) {
      const result = await original.apply(this, args)
      if (!delayed && args[2]) {
        delayed = true
        h.setNow(new Date(h.now().getTime() + 2100))
      }
      return result
    })
    try {
      const response = await h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${id}/measurements`,
        {
          items: [{ kind: 'time', afterCompletion: false, stepId: projectStep, seconds: 9 }],
        },
      )
      expect(delayed).toBe(true)
      expect(response.status).toBe(200)
      expect(await total()).toBe(before + 9)
    } finally {
      observer.mockRestore()
      h.setNow(new Date())
    }
  })

  test('COMMIT confirmado depois da janela: valida de novo e soma uma única vez', async () => {
    h.setNow(new Date())
    const kid = h.child()
    const id = await attemptFor(kid)
    const sql = h.database.connection.sql
    const total = async () =>
      Number(
        (
          await sql`select coalesce(sum(seconds),0)::text as n from members.activity_measurements`
        )[0]?.n,
      )
    const before = await total()
    const original = h.db.transaction.bind(h.db)
    let delayed = false
    type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
    const afterTransaction = async <T>(
      work: (tx: Tx) => Promise<T>,
      config?: PgTransactionConfig,
    ): Promise<T> => {
      const result = await original(work, config)
      // Só avançar o relógio depois de outra conexão enxergar a soma confirmada.
      if (!delayed && (await total()) > before) {
        delayed = true
        h.setNow(new Date(h.now().getTime() + 2100))
      }
      return result
    }
    const observer = spyOn(h.db, 'transaction').mockImplementation(afterTransaction)
    try {
      const response = await h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${id}/measurements`,
        {
          items: [{ kind: 'time', afterCompletion: false, stepId: projectStep, seconds: 7 }],
        },
      )
      expect(delayed).toBe(true)
      expect(await total()).toBe(before + 7)
      expect(response.status).toBe(200)
      expect(response.body).toEqual({ recorded: 1 })
    } finally {
      observer.mockRestore()
      h.setNow(new Date())
    }
  })

  for (const timing of ['before_insert', 'deferred_insert'] as const) {
    test(`janela original encerra durante ${timing}: rollback sem medição`, async () => {
      h.setNow(new Date())
      const kid = h.child()
      const attemptId = await attemptFor(kid)
      const sql = h.database.connection.sql
      const before =
        await sql`select coalesce(sum(rounds),0)::text as rounds from members.activity_measurements`
      await sql`create function members.measurement_review_delay() returns trigger language plpgsql as $$ begin perform pg_sleep(2.15); return new; end $$`
      if (timing === 'before_insert')
        await sql`create trigger measurement_review_delay before insert on members.activity_measurements for each row execute function members.measurement_review_delay()`
      else
        await sql`create constraint trigger measurement_review_delay after insert or update on members.activity_measurements deferrable initially deferred for each row execute function members.measurement_review_delay()`
      try {
        const result = await h.call(
          h.studentHeaders(kid),
          'POST',
          `/members/activity-attempts/${attemptId}/measurements`,
          {
            items: [
              {
                kind: 'round',
                afterCompletion: false,
                stepId: playStep,
                correct: true,
                firstTry: false,
              },
            ],
          },
        )
        const after =
          await sql`select coalesce(sum(rounds),0)::text as rounds from members.activity_measurements`
        expect(after[0]?.rounds).toBe(before[0]?.rounds)
        expect(result.status).toBe(503)
      } finally {
        await sql`drop trigger measurement_review_delay on members.activity_measurements`
        await sql`drop function members.measurement_review_delay()`
        h.setNow(new Date())
      }
    }, 10000)
  }

  test('soma de 90 dias não estreita contadores válidos para int32', async () => {
    const variantId = randomUUID(),
      stepId = randomUUID()
    const days = [1, 2].map((daysAgo) =>
      new Date(h.now().getTime() - daysAgo * 86400000).toISOString().slice(0, 10),
    )
    await h.db.insert(activityMeasurements).values(
      days.map((day) => ({
        activityId: published.activity.revision.activityId,
        revisionId: published.activity.revision.id,
        variantId,
        stepId,
        day,
        stage: 'create',
        afterCompletion: false,
        rounds: 0,
        correctRounds: 0,
        firstTryRounds: 0,
        seconds: 1_200_000_000,
        timeReports: 1_200_000,
      })),
    )
    const result = await h.call(
      team,
      'GET',
      `/members/admin/library-activities/${published.activity.revision.activityId}/measurements`,
    )
    expect(result.status).toBe(200)
    const report = ActivityMeasurementReportSchema.parse(result.body)
    expect(report.rows.find((row) => row.stepId === stepId)?.seconds).toBe(2_400_000_000)
  })
})
