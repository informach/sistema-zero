import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { shiftWeek, weekStartOf } from '@sistemazero/core/team-operations'
import type { Actor } from '../../src/application/actor'
import { TeamHoursService } from '../../src/application/team/team-hours.service'
import { DrizzleTeamRepository } from '../../src/infrastructure/persistence/drizzle/team.repository'
import { DrizzleTeamHoursRepository } from '../../src/infrastructure/persistence/drizzle/team-hours.repository'
import {
  helpdeskTestDatabaseUrl,
  openProtectedChannelsApp,
} from '../support/protected-channels-app'

describe.skipIf(!helpdeskTestDatabaseUrl)(
  'capacidade e submissões semanais no PostgreSQL real',
  () => {
    let app: Awaited<ReturnType<typeof openProtectedChannelsApp>>
    let repo: DrizzleTeamHoursRepository, team: DrizzleTeamRepository, service: TeamHoursService
    const first = { userId: randomUUID(), name: 'Helena' },
      second = { userId: randomUUID(), name: 'Júlio' }
    const actor = (person: typeof first): Actor => ({
      userId: person.userId,
      displayName: person.name,
      role: 'staff',
      status: 'active',
    })
    const professor = { userId: randomUUID(), name: 'Vivi' }
    let week: string
    const member = (person: typeof first, plannedHours: number) => ({
      ...person,
      active: true,
      plannedHours,
      reserveHours: 6,
      updatedBy: first,
      updatedAt: new Date().toISOString(),
    })
    beforeAll(async () => {
      app = await openProtectedChannelsApp()
      repo = new DrizzleTeamHoursRepository(app.db)
      team = new DrizzleTeamRepository(app.db)
      service = new TeamHoursService(repo, team, () => new Date())
      week = weekStartOf(new Date())
      await team.saveMember(member(first, 24))
      await team.saveMember(member(second, 24))
      await team.saveMember({ ...member(professor, 8), reserveHours: 2 })
    }, 120_000)
    afterAll(async () => {
      await app?.close()
    }, 30_000)

    test('falha nas horas reverte a captura da capacidade na mesma transação', async () => {
      const [result] = await Promise.allSettled([
        repo.replaceMine(first, week, [{ front: 'caixa', hours: 1000 }], new Date().toISOString()),
      ])
      expect(result?.status).toBe('rejected')
      expect(await repo.capacities(week, week)).toEqual([])
      expect(await repo.entriesOfWeek(week)).toEqual([])
    })

    test('duas primeiras submissões concorrentes capturam uma base e conservam zero explícito', async () => {
      await Promise.all([
        service.saveMine(actor(first), week, { entries: [{ front: 'caixa', hours: 20 }] }),
        service.saveMine(actor(second), week, { entries: [] }),
      ])
      const view = await service.get(actor(first), week)
      expect(view.weeks.at(-1)).toMatchObject({
        planned: 56,
        hours: 20,
        complete: false,
        recorded: true,
      })
      const own = await service.saveOwn({ ...actor(professor), role: 'professor' }, week, {
        entries: [{ front: 'conteudo', hours: 10 }],
      })
      expect(own).toEqual({
        weekStart: week,
        mine: [{ front: 'conteudo', hours: 10 }],
        canLog: true,
        submitted: true,
        plannedHours: 8,
        reserveHours: 2,
      })
      expect((await service.get(actor(first), week)).weeks.at(-1)).toMatchObject({
        hours: 30,
        complete: true,
        planned: 56,
      })
      expect(await repo.capacities(week, week)).toHaveLength(1)
      expect((await service.get(actor(second), week)).mine).toEqual([{ front: 'outros', hours: 0 }])
    })

    test('alteração do cadastro não reescreve a capacidade capturada', async () => {
      await team.saveMember(member(second, 60))
      expect((await service.get(actor(first), week)).weeks.at(-1)?.planned).toBe(56)
      const [snapshot] = await repo.capacities(week, week)
      expect(
        snapshot?.members.find((person) => person.userId === second.userId)?.plannedHours,
      ).toBe(24)
    })

    test('o banco recusa alteração, remoção e captura retroativa, inclusive com relógio fornecido', async () => {
      const prior = shiftWeek(week, -1)
      const actions = [
        app.connection
          .sql`update helpdesk.team_week_capacity set captured_at = now() where week_start = ${week}`,
        app.connection.sql`delete from helpdesk.team_week_capacity where week_start = ${week}`,
        app.connection
          .sql`insert into helpdesk.team_week_capacity(week_start, captured_at, members) select ${prior}::date, ${`${prior}T12:00:00Z`}::timestamptz, members from helpdesk.team_week_capacity where week_start = ${week}`,
      ]
      for (const action of actions) {
        const [result] = await Promise.allSettled([action])
        expect(result).toMatchObject({ status: 'rejected', reason: { code: '23514' } })
      }
    })

    test('horas legadas continuam reais sem adotar o cadastro atual como histórico', async () => {
      const prior = shiftWeek(week, -1)
      const view = await service.saveMine(actor(first), prior, {
        entries: [{ front: 'caixa', hours: 50 }],
      })
      expect(view.weeks.at(-1)).toMatchObject({
        hours: 50,
        recorded: true,
        planned: null,
        complete: false,
      })
      expect(view.reinforcement).toBe('indisponivel')
      expect(await repo.capacities(prior, prior)).toEqual([])
    })
  },
)
