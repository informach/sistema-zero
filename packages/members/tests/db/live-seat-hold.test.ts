import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { LiveService } from '../../src/application/live/live.service'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLiveRepository } from '../../src/infrastructure/persistence/drizzle/live.repository'
import { liveEnrollments } from '../../src/infrastructure/persistence/drizzle/schema'
import { InMemoryLiveCourses } from '../fakes/live-in-memory'
import { persistLiveCourse } from './live-course-rows'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_live_test')
if (!databaseUrl)
  console.warn('[tests/db] Postgres indisponível: vaga reservada não verificada em banco real.')

describe.skipIf(!databaseUrl)('Vaga reservada na compra no PostgreSQL (0261)', () => {
  let connection: DbConnection
  const liveCourses = new InMemoryLiveCourses((course, blocks) =>
    persistLiveCourse(connection, course, blocks),
  )
  beforeAll(() => {
    connection = createDbConnection(databaseUrl!)
  })
  afterAll(async () => {
    await connection?.close()
  })

  async function setup(capacity: number) {
    let now = new Date('2026-11-07T12:00:00.000Z')
    const repository = new DrizzleLiveRepository(connection.db)
    const live = new LiveService(
      repository,
      () => now,
      { assertOwnership: async () => ({ name: 'Bia' }) },
      { mediaReady: true, courses: liveCourses },
    )
    const admin: LiveActor = {
      id: randomUUID(),
      accountId: randomUUID(),
      name: 'Clara',
      staff: true,
      admin: true,
    }
    const { course } = liveCourses.add({ lessons: 1 })
    const { cohort, sessions } = await live.createCohort(admin, course.id, {
      title: 'Turma teste',
      timeZone: 'America/Sao_Paulo',
      capacity,
      accessDays: 30,
      teacherIds: [admin.id],
      sale: { occurrencePriceCents: 8990, groupOccurrencePriceCents: 39900 },
      schedule: [{ startsAt: '2026-11-14T17:00:00.000Z', endsAt: '2026-11-14T18:00:00.000Z' }],
    })
    await live.updateCohort(admin, cohort.id, { status: 'open' })
    return {
      live,
      repository,
      cohort,
      occurrenceIds: sessions.map((session) => session.occurrenceId),
      setTime: (value: string) => {
        now = new Date(value)
      },
    }
  }

  test('reserva gravada como held, idempotente pela operação, contada na lotação e liberada ao vencer', async () => {
    const f = await setup(1)
    const operationId = randomUUID()
    const input = {
      operationId,
      cohortId: f.cohort.id,
      accountId: randomUUID(),
      learnerId: randomUUID(),
    }
    const held = await f.live.holdSeat(input)
    expect((await f.live.holdSeat(input)).holdId).toBe(held.holdId)
    const [row] = await connection.db
      .select({ status: liveEnrollments.status })
      .from(liveEnrollments)
      .where(eq(liveEnrollments.id, held.holdId))
    expect(row?.status).toBe('held')
    // O índice único impede duas reservas com a mesma operação, mesmo fora do serviço.
    // (postgres.js: o erro é capturado à mão; `expect(consulta).rejects` trava.)
    const duplicate = await connection.sql`
        insert into members.live_enrollments (id, cohort_id, account_id, learner_id, status, document)
        values (${randomUUID()}, ${f.cohort.id}, ${input.accountId}, ${randomUUID()}, 'held',
          ${JSON.stringify({ hold: { operationId, expiresAt: '2026-11-07T13:00:00.000Z' } })}::jsonb)`.then(
      () => null,
      (error: unknown) => error,
    )
    expect(duplicate instanceof Error).toBe(true)
    const full = await f.live
      .holdSeat({ ...input, operationId: randomUUID(), learnerId: randomUUID() })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(full instanceof Error && full.message.includes('completa')).toBe(true)
    expect(
      await f.repository.cohortsWithExpiredHolds(new Date('2026-11-07T12:10:00.000Z')),
    ).not.toContain(f.cohort.id)
    f.setTime('2026-11-07T13:00:00.000Z')
    expect(
      await f.repository.cohortsWithExpiredHolds(new Date('2026-11-07T13:00:00.000Z')),
    ).toContain(f.cohort.id)
    expect(await f.live.releaseExpiredHolds()).toBeGreaterThanOrEqual(1)
    const [after] = await connection.db
      .select({ status: liveEnrollments.status })
      .from(liveEnrollments)
      .where(eq(liveEnrollments.id, held.holdId))
    expect(after?.status).toBe('released')
  })

  test('o pagamento confirma a vaga com acesso; status desconhecido é recusado pelo banco', async () => {
    const f = await setup(2)
    const held = await f.live.holdSeat({
      operationId: randomUUID(),
      cohortId: f.cohort.id,
      accountId: randomUUID(),
      learnerId: randomUUID(),
    })
    const result = await f.live.confirmPurchasedSeat({
      holdId: held.holdId,
      cohortId: f.cohort.id,
      occurrenceIds: f.occurrenceIds,
      purchase: {
        orderId: randomUUID(),
        componentId: randomUUID(),
        operationId: randomUUID(),
        generation: 1,
        continuationEndsAt: '2026-12-14T18:00:00.000Z',
        exportEndsAt: '2027-02-12T18:00:00.000Z',
      },
    })
    expect(result.kind).toBe('confirmed')
    const [row] = await connection.db
      .select({ status: liveEnrollments.status })
      .from(liveEnrollments)
      .where(eq(liveEnrollments.id, held.holdId))
    expect(row?.status).toBe('active')
    const invalid = await connection.sql`
      update members.live_enrollments set status = 'pending' where id = ${held.holdId}`.then(
      () => null,
      (error: unknown) => error,
    )
    expect(invalid instanceof Error).toBe(true)
  })

  test('turma exclusiva: a reserva no documento da turma, achada pelo comprador e pela varredura', async () => {
    const f = await setup(2)
    const buyer = randomUUID()
    const held = await f.live.holdGroup({
      operationId: randomUUID(),
      cohortId: f.cohort.id,
      accountId: buyer,
    })
    const mine = await f.repository.cohortsWithGroupOf(buyer)
    expect(mine.map((item) => item.cohort.id)).toEqual([f.cohort.id])
    expect(mine[0]?.cohort.group?.slots).toHaveLength(2)
    expect(await f.repository.cohortsWithGroupOf(randomUUID())).toEqual([])
    expect(
      await f.repository.cohortsWithExpiredHolds(new Date('2026-11-07T12:10:00.000Z')),
    ).not.toContain(f.cohort.id)
    f.setTime('2026-11-07T13:00:00.000Z')
    expect(
      await f.repository.cohortsWithExpiredHolds(new Date('2026-11-07T13:00:00.000Z')),
    ).toContain(f.cohort.id)
    expect(await f.live.releaseExpiredHolds()).toBeGreaterThanOrEqual(1)
    const stored = await f.repository.findCohort(f.cohort.id)
    expect(stored?.cohort.group).toMatchObject({ id: held.groupBookingId, status: 'released' })
  })

  test('formação: a busca acha só a turma aberta com mínimo ainda formando', async () => {
    const f = await setup(2)
    // A turma do preparo não tem mínimo: não entra.
    expect(await f.repository.cohortsForming()).not.toContain(f.cohort.id)
    const admin: LiveActor = {
      id: randomUUID(),
      accountId: randomUUID(),
      name: 'Clara',
      staff: true,
      admin: true,
    }
    await f.live.updateCohort(admin, f.cohort.id, {
      sale: { occurrencePriceCents: 8990, minimumPaidSeats: 2 },
    })
    expect(await f.repository.cohortsForming()).toContain(f.cohort.id)
    // Depois do prazo (72 h antes de 14/11, 17h) e da folga de 10 minutos, sem as duas pagas:
    // cancelada e fora da busca.
    f.setTime('2026-11-11T17:10:00.000Z')
    expect(await f.live.reconcileFormations()).toBeGreaterThanOrEqual(1)
    expect(await f.repository.cohortsForming()).not.toContain(f.cohort.id)
    const stored = await f.repository.findCohort(f.cohort.id)
    expect(stored?.cohort.formation?.state).toBe('canceled')
  })

  test('E-5: a turma da escola gravada e a pessoa ocupada em outra turma (só sim ou não)', async () => {
    const f = await setup(4)
    const repository = f.repository
    const teacher = (await repository.findCohort(f.cohort.id))!.cohort.teacherIds[0]!
    const cruza = [{ startsAt: '2026-11-14T17:30:00.000Z', endsAt: '2026-11-14T18:30:00.000Z' }]
    const encosta = [{ startsAt: '2026-11-14T18:00:00.000Z', endsAt: '2026-11-14T19:00:00.000Z' }]
    expect(await repository.teacherBusy([teacher], cruza, randomUUID())).toBe(true)
    expect(await repository.teacherBusy([teacher], encosta, randomUUID())).toBe(false)
    expect(await repository.teacherBusy([randomUUID()], cruza, randomUUID())).toBe(false)
    // A própria turma não conta.
    expect(await repository.teacherBusy([teacher], cruza, f.cohort.id)).toBe(false)
    // A turma da escola nasce com o dono e a vaga da escola, no Postgres.
    const escola = randomUUID()
    const aluno = randomUUID()
    const root = randomUUID()
    const { course } = liveCourses.add({ lessons: 1 })
    const live = new LiveService(
      repository,
      () => new Date('2026-11-07T12:00:00.000Z'),
      { assertOwnership: async () => ({ name: 'Bia' }) },
      {
        mediaReady: true,
        courses: liveCourses,
        schoolSeats: { seatInstitutions: async () => [escola] },
      },
    )
    const result = await live.materializeSchoolWorkshop({
      institutionId: escola,
      classId: randomUUID(),
      offeringId: randomUUID(),
      rootScheduleId: root,
      scheduleId: root,
      scheduleVersion: 1,
      courseId: course.id,
      title: 'Oficina da escola',
      format: 'classroom',
      conductors: [
        { userId: randomUUID(), name: 'Paula', role: 'professor', actions: ['conduct'] },
      ],
      encounters: [
        {
          lessonId: course.lessons[0]!.id,
          startsAt: '2026-11-20T16:00:00.000Z',
          endsAt: '2026-11-20T17:00:00.000Z',
        },
      ],
      participants: [{ profileId: aluno, name: 'Bia' }],
    })
    if (result.kind !== 'materialized') throw new Error(JSON.stringify(result))
    const gravada = await repository.findCohort(result.cohortId)
    expect(gravada?.cohort).toMatchObject({
      deliveryMode: 'online_live',
      capacity: 40,
      owner: { kind: 'institution', institutionId: escola, format: 'classroom' },
    })
    expect(gravada?.enrollments).toEqual([
      expect.objectContaining({ accountId: escola, learnerId: aluno, source: 'institution' }),
    ])
  })
})
