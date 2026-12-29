import { expect, test } from 'bun:test'
import { teamOwnHoursViewSchema, weekStartOf } from '@sistemazero/core/team-operations'
import { buildTestApp, request, STAFF_USER_ID, staffHeaders } from '../helpers'

const professor = '99999999-9999-4999-8999-999999999999'
const headers = (extra: Record<string, string> = {}) =>
  staffHeaders({ 'x-auth-user-id': professor, 'x-auth-user-role': 'professor', ...extra })
function fixture() {
  const built = buildTestApp()
  for (const [userId, name, plannedHours] of [
    [professor, 'Vivi', 8],
    [STAFF_USER_ID, 'Helena', 24],
  ] as const)
    built.repos.team.members.set(userId, {
      userId,
      name,
      active: true,
      plannedHours,
      reserveHours: 2,
      updatedBy: { userId: STAFF_USER_ID, name: 'Helena' },
      updatedAt: new Date().toISOString(),
    })
  return built
}

test('Professor cadastrado registra só as próprias horas e recebe exclusivamente o DTO pessoal', async () => {
  const { app, repos } = fixture()
  const week = weekStartOf(new Date())
  await request(app, 'PUT', `/helpdesk/team/hours/${week}`, {
    body: { entries: [{ front: 'caixa', hours: 20 }] },
  })
  const response = await request(app, 'PUT', `/helpdesk/team/hours/mine/${week}`, {
    headers: headers(),
    body: { entries: [{ front: 'conteudo', hours: 10 }] },
  })
  expect(response.status).toBe(200)
  const own = teamOwnHoursViewSchema.parse(await response.json())
  expect(own).toEqual({
    weekStart: week,
    mine: [{ front: 'conteudo', hours: 10 }],
    canLog: true,
    submitted: true,
    plannedHours: 8,
    reserveHours: 2,
  })
  expect(
    (await repos.hours.entriesOfWeek(week)).filter((row) => row.person.userId === STAFF_USER_ID),
  ).toEqual([{ person: { userId: STAFF_USER_ID, name: 'Helena' }, front: 'caixa', hours: 20 }])
  const forged = await request(app, 'PUT', `/helpdesk/team/hours/mine/${week}`, {
    headers: headers(),
    body: { userId: STAFF_USER_ID, entries: [] },
  })
  expect(forged.status).toBe(400)
})

test('Professor não alcança a operação coletiva e cadastro ausente não vira sucesso de gravação', async () => {
  const { app, repos } = fixture()
  for (const path of ['hours', 'members', 'queues', 'settings', 'absences'])
    expect(
      (await request(app, 'GET', `/helpdesk/team/${path}`, { headers: headers() })).status,
    ).toBe(403)
  expect(
    (await request(app, 'PUT', '/helpdesk/team/assignments', { headers: headers(), body: {} }))
      .status,
  ).toBe(403)
  repos.team.members.delete(professor)
  const response = await request(app, 'GET', '/helpdesk/team/hours/mine', { headers: headers() })
  expect(response.status).toBe(200)
  expect(teamOwnHoursViewSchema.parse(await response.json()).canLog).toBe(false)
  expect(
    (
      await request(app, 'PUT', `/helpdesk/team/hours/mine/${weekStartOf(new Date())}`, {
        headers: headers(),
        body: { entries: [] },
      })
    ).status,
  ).toBe(400)
})

test('sessão inativa, estudante ou conta associada nunca assume o registro pessoal adulto', async () => {
  const { app } = fixture()
  const cases: Record<string, string>[] = [
    { 'x-auth-user-status': 'blocked' },
    { 'x-auth-kids-context': 'student' },
    { 'x-auth-kids-context': 'parent' },
    { 'x-auth-account-id': STAFF_USER_ID },
  ]
  for (const extra of cases)
    expect(
      (await request(app, 'GET', '/helpdesk/team/hours/mine', { headers: headers(extra) })).status,
    ).toBe(403)
})
