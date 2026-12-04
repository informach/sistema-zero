import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleTeamRepository } from '../../src/infrastructure/persistence/drizzle/team.repository'
import { DrizzleTeamHoursRepository } from '../../src/infrastructure/persistence/drizzle/team-hours.repository'
import { DrizzleWeeklyReviewRepository } from '../../src/infrastructure/persistence/drizzle/weekly-review.repository'
import { openProtectedChannelsApp } from '../support/protected-channels-app'

const databaseUrl = process.env.HELPDESK_TEST_DATABASE_URL
const integration = databaseUrl ? describe : describe.skip

if (databaseUrl && !/helpdesk_test/i.test(databaseUrl)) {
  throw new Error('HELPDESK_TEST_DATABASE_URL deve apontar para um banco descartável helpdesk_test')
}

const HELENA = { userId: '11111111-1111-4111-8111-111111111111', name: 'Helena' }
const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
const AT = '2026-03-03T13:00:00.000Z'

/** Materializa o thenable antes do matcher; a falha precisa ser a restrição real. */
async function rejectedConstraint(operation: PromiseLike<unknown>) {
  const [result] = await Promise.allSettled([operation])
  expect(result).toMatchObject({ status: 'rejected', reason: { code: '23514' } })
}

integration('DrizzleTeamRepository', () => {
  let connection: DbConnection
  let repository: DrizzleTeamRepository
  let isolated: Awaited<ReturnType<typeof openProtectedChannelsApp>>

  beforeAll(async () => {
    isolated = await openProtectedChannelsApp()
    connection = isolated.connection
    repository = new DrizzleTeamRepository(connection.db)
  }, 120_000)

  beforeEach(async () => {
    await connection.sql`truncate table helpdesk.team_members, helpdesk.team_queues, helpdesk.team_absences, helpdesk.team_item_assignments, helpdesk.team_settings, helpdesk.weekly_reviews, helpdesk.weekly_agreements, helpdesk.weekly_learnings, helpdesk.team_hours, helpdesk.team_week_capacity`
  })

  afterAll(async () => {
    await isolated?.close()
  })

  it('cadastro da equipe: grava, troca e lista por nome', async () => {
    const base = {
      active: true,
      plannedHours: 24,
      reserveHours: 6,
      updatedBy: HELENA,
      updatedAt: AT,
    }
    await repository.saveMember({ userId: JULIO.userId, name: 'Júlio', ...base })
    await repository.saveMember({ userId: HELENA.userId, name: 'Helena', ...base })
    await repository.saveMember({ userId: JULIO.userId, name: 'Júlio', ...base, active: false })
    const members = await repository.listMembers()
    expect(members.map((m) => [m.name, m.active])).toEqual([
      ['Helena', true],
      ['Júlio', false],
    ])
    await rejectedConstraint(
      connection.sql`insert into helpdesk.team_members (user_id, name, active, planned_hours, reserve_hours, updated_by, updated_by_name, updated_at)
        values (${randomUUID()}, 'X', true, 99, 0, ${HELENA.userId}, 'Helena', now())`,
    )
  })

  it('grava e troca a configuração de uma fila', async () => {
    await repository.saveQueue({
      key: 'recados',
      label: 'Recados',
      owner: JULIO,
      substitute: HELENA,
      deadlineHours: 48,
      updatedBy: HELENA,
      updatedAt: AT,
    })
    await repository.saveQueue({
      key: 'recados',
      label: 'Recados',
      owner: HELENA,
      substitute: null,
      deadlineHours: 24,
      updatedBy: HELENA,
      updatedAt: AT,
    })
    const queues = await repository.listQueues()
    expect(queues).toEqual([
      {
        key: 'recados',
        label: 'Recados',
        owner: HELENA,
        substitute: null,
        deadlineHours: 24,
        updatedBy: HELENA,
        updatedAt: AT,
      },
    ])
  })

  it('o banco recusa dono igual ao substituto, prazo fora da faixa e fila desconhecida', async () => {
    await rejectedConstraint(
      connection.sql`insert into helpdesk.team_queues (key, owner_user_id, owner_name, substitute_user_id, substitute_name, deadline_hours, updated_by, updated_by_name, updated_at)
        values ('ajuda', ${JULIO.userId}, 'Júlio', ${JULIO.userId}, 'Júlio', 24, ${HELENA.userId}, 'Helena', now())`,
    )
    await rejectedConstraint(
      connection.sql`insert into helpdesk.team_queues (key, deadline_hours, updated_by, updated_by_name, updated_at)
        values ('ajuda', 0, ${HELENA.userId}, 'Helena', now())`,
    )
    await rejectedConstraint(
      connection.sql`insert into helpdesk.team_queues (key, deadline_hours, updated_by, updated_by_name, updated_at)
        values ('outra', 24, ${HELENA.userId}, 'Helena', now())`,
    )
  })

  it('ausências: lista só as que ainda valem e remove pelo id', async () => {
    const id = randomUUID()
    await repository.addAbsence({
      id,
      person: JULIO,
      startsOn: '2026-03-03',
      endsOn: '2026-03-04',
      coveredBy: HELENA,
      note: 'Folga',
      createdBy: HELENA,
      createdAt: AT,
    })
    expect((await repository.listAbsences('2026-03-04')).map((a) => a.id)).toEqual([id])
    expect(await repository.listAbsences('2026-03-05')).toEqual([])
    expect((await repository.getAbsence(id))?.coveredBy).toEqual(HELENA)
    expect(await repository.removeAbsence(id)).toBe(true)
    expect(await repository.removeAbsence(id)).toBe(false)
    await rejectedConstraint(
      connection.sql`insert into helpdesk.team_absences (id, user_id, user_name, starts_on, ends_on, created_by, created_by_name, created_at)
        values (${randomUUID()}, ${JULIO.userId}, 'Júlio', '2026-03-05', '2026-03-04', ${HELENA.userId}, 'Helena', now())`,
    )
  })

  it('"Passar para": uma pessoa por item, consulta por chave e desfaz', async () => {
    const itemKey = 'projetos:studio:b1:a2'
    await repository.saveAssignment({
      itemKey,
      queue: 'projetos',
      assignee: JULIO,
      assignedBy: HELENA,
      assignedAt: AT,
    })
    await repository.saveAssignment({
      itemKey,
      queue: 'projetos',
      assignee: HELENA,
      assignedBy: HELENA,
      assignedAt: AT,
    })
    const found = await repository.lookupAssignments([itemKey, 'ajuda:ticket:x'])
    expect(found.map((a) => a.assignee)).toEqual([HELENA])
    expect(await repository.clearAssignment(itemKey)).toBe(true)
    expect(await repository.getAssignment(itemKey)).toBeNull()
  })

  it('cotação do dólar: uma linha só, troca no lugar e o banco recusa fora da faixa', async () => {
    expect(await repository.getSettings()).toBeNull()
    await repository.saveSettings({ usdBrlRateCents: 540, updatedBy: HELENA, updatedAt: AT })
    await repository.saveSettings({ usdBrlRateCents: 565, updatedBy: JULIO, updatedAt: AT })
    expect(await repository.getSettings()).toEqual({
      usdBrlRateCents: 565,
      updatedBy: JULIO,
      updatedAt: AT,
    })
    await rejectedConstraint(
      connection.sql`insert into helpdesk.team_settings (key, usd_brl_rate_cents, updated_by, updated_by_name, updated_at)
        values ('outra', 540, ${HELENA.userId}, 'Helena', now())`,
    )
    await rejectedConstraint(
      connection.sql`update helpdesk.team_settings set usd_brl_rate_cents = 99`,
    )
  })

  it('Revisão da semana: fecha uma vez, combinados em aberto seguem e o banco recusa dia que não é segunda', async () => {
    const weekly = new DrizzleWeeklyReviewRepository(connection.db)
    const signals = {
      activeFamilies: 20,
      monthlyRevenueCents: 594_000,
      exits: null,
      openRecoveryCases: 0,
      parentActivationRate: 0.6,
      childMinutes: null,
      questions: 4,
      waitingItems: 3,
      overdueItems: 0,
      familyCostCents: null,
      teamHours: null,
      topics: [],
      missing: ['custo'],
    }
    expect(await weekly.closedWeek('2026-03-02')).toBeNull()
    const week = { weekStart: '2026-03-02', signals, closedBy: HELENA, closedAt: AT }
    expect(await weekly.closeWeek(week)).toBe(true)
    expect(await weekly.closeWeek({ ...week, closedBy: JULIO })).toBe(false)
    expect(await weekly.closedWeek('2026-03-02')).toEqual(week)
    const agreement = {
      id: randomUUID(),
      weekStart: '2026-02-23',
      text: 'Gravar a explicação do laço',
      owner: JULIO,
      dueOn: '2026-03-06',
      state: 'aberto' as const,
      createdBy: HELENA,
      createdAt: AT,
      updatedBy: HELENA,
      updatedAt: AT,
    }
    expect(await weekly.addAgreement(agreement, 200)).toBe('ok')
    // Semana fechada não recebe; semana cheia também não.
    expect(
      await weekly.addAgreement({ ...agreement, id: randomUUID(), weekStart: '2026-03-02' }, 200),
    ).toBe('fechada')
    expect(await weekly.addAgreement({ ...agreement, id: randomUUID() }, 1)).toBe('cheia')
    expect(await weekly.openAgreementsBefore('2026-03-02', 10)).toEqual([agreement])
    expect(await weekly.agreementsOfWeek('2026-02-23')).toEqual([agreement])
    const done = await weekly.setAgreementState(agreement.id, 'feito', JULIO, AT)
    expect(done).toMatchObject({ state: 'feito', updatedBy: JULIO })
    expect(await weekly.openAgreementsBefore('2026-03-02', 10)).toEqual([])
    expect(await weekly.setAgreementState(randomUUID(), 'feito', JULIO, AT)).toBeNull()
    const learning = {
      id: randomUUID(),
      weekStart: '2026-02-23',
      text: 'O vídeo novo reduziu as dúvidas',
      createdBy: HELENA,
      createdAt: AT,
    }
    expect(await weekly.addLearning(learning, 200)).toBe('ok')
    expect(
      await weekly.addLearning({ ...learning, id: randomUUID(), weekStart: '2026-03-02' }, 200),
    ).toBe('fechada')
    expect((await weekly.learningsOfWeek('2026-02-23')).map((item) => item.text)).toEqual([
      'O vídeo novo reduziu as dúvidas',
    ])
    await rejectedConstraint(
      connection.sql`insert into helpdesk.weekly_learnings (id, week_start, text, created_by, created_by_name, created_at)
        values (${randomUUID()}, '2026-03-03', 'Terça não é semana', ${HELENA.userId}, 'Helena', now())`,
    )
  })

  it('horas da equipe: troca as da pessoa na semana, soma por semana e o banco recusa frente desconhecida', async () => {
    const hours = new DrizzleTeamHoursRepository(connection.db)
    await hours.replaceMine(
      HELENA,
      '2026-03-02',
      [
        { front: 'caixa', hours: 10.5 },
        { front: 'outros', hours: 0 },
      ],
      AT,
    )
    await hours.replaceMine(JULIO, '2026-03-02', [{ front: 'conteudo', hours: 8 }], AT)
    await hours.replaceMine(HELENA, '2026-02-23', [{ front: 'gestao', hours: 3 }], AT)
    expect(await hours.entriesOfWeek('2026-03-02')).toEqual([
      { person: HELENA, front: 'caixa', hours: 10.5 },
      { person: HELENA, front: 'outros', hours: 0 },
      { person: JULIO, front: 'conteudo', hours: 8 },
    ])
    await hours.replaceMine(HELENA, '2026-03-02', [{ front: 'gravacao', hours: 4 }], AT)
    const totals = await hours.weeklyTotals('2026-02-23', '2026-03-02')
    expect(totals.sort((a, b) => a.weekStart.localeCompare(b.weekStart))).toEqual([
      { weekStart: '2026-02-23', hours: 3, submittedUserIds: [HELENA.userId] },
      {
        weekStart: '2026-03-02',
        hours: 12,
        submittedUserIds: [HELENA.userId, JULIO.userId].sort(),
      },
    ])
    await rejectedConstraint(
      connection.sql`insert into helpdesk.team_hours (user_id, user_name, week_start, front, hours_tenths, updated_at)
        values (${HELENA.userId}, 'Helena', '2026-03-02', 'ferias', 10, now())`,
    )
  })
})
