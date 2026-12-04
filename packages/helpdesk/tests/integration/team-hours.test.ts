import { describe, expect, test } from 'bun:test'
import { shiftWeek, weekStartOf } from '@sistemazero/core/team-operations'
import { buildTestApp, json, request, STAFF_USER_ID, staffHeaders } from '../helpers'

const ADMIN_ID = '99999999-9999-4999-8999-999999999999'
const admin = () => staffHeaders({ 'x-auth-user-id': ADMIN_ID, 'x-auth-user-role': 'admin' })
const THIS_WEEK = weekStartOf(new Date())

/** Helena (a sessão padrão dos testes) e a administração no cadastro, com 24 + 32 horas planejadas. */
async function appComEquipe() {
  const built = buildTestApp()
  for (const [userId, name, plannedHours] of [
    [STAFF_USER_ID, 'Helena', 24],
    [ADMIN_ID, 'Júlio', 32],
  ] as const) {
    const res = await request(built.app, 'PUT', `/helpdesk/team/members/${userId}`, {
      headers: admin(),
      body: { name, active: true, plannedHours, reserveHours: 6 },
    })
    expect(res.status).toBe(200)
  }
  return built
}

describe('horas da equipe', () => {
  test('uma submissão parcial não confirma que a equipe inteira está dentro das horas', async () => {
    const { app } = await appComEquipe()
    const result = await request(app, 'PUT', `/helpdesk/team/hours/${THIS_WEEK}`, {
      body: { entries: [{ front: 'caixa', hours: 10 }] },
    })
    const view = await json(result)
    expect(view.reinforcement).toBe('indisponivel')
    expect(view.weeks.at(-1).complete).toBe(false)
  })

  test('a primeira submissão congela a capacidade e zero explícito completa a coorte', async () => {
    const { app } = await appComEquipe()
    await request(app, 'PUT', `/helpdesk/team/hours/${THIS_WEEK}`, {
      body: { entries: [{ front: 'caixa', hours: 10 }] },
    })
    const changed = await request(app, 'PUT', `/helpdesk/team/members/${ADMIN_ID}`, {
      headers: admin(),
      body: { name: 'Júlio', active: true, plannedHours: 60, reserveHours: 6 },
    })
    expect(changed.status).toBe(200)
    const submitted = await request(app, 'PUT', `/helpdesk/team/hours/${THIS_WEEK}`, {
      headers: admin(),
      body: { entries: [] },
    })
    const view = await json(submitted)
    expect(view.weeks.at(-1)).toMatchObject({
      hours: 10,
      planned: 56,
      complete: true,
      recorded: true,
    })
    expect(view.mine).toEqual([{ front: 'outros', hours: 0 }])
  })

  test('registrar horas passadas não fabrica capacidade histórica com o cadastro de hoje', async () => {
    const { app } = await appComEquipe()
    const week = shiftWeek(THIS_WEEK, -1)
    const result = await request(app, 'PUT', `/helpdesk/team/hours/${week}`, {
      body: { entries: [{ front: 'caixa', hours: 10 }] },
    })
    expect((await json(result)).weeks.at(-1)).toMatchObject({
      hours: 10,
      recorded: true,
      planned: null,
      complete: false,
    })
  })

  test('cada pessoa registra as próprias horas; a leitura soma por semana contra o planejado', async () => {
    const { app } = await appComEquipe()
    const saved = await request(app, 'PUT', `/helpdesk/team/hours/${THIS_WEEK}`, {
      body: {
        entries: [
          { front: 'caixa', hours: 10.5 },
          { front: 'conteudo', hours: 8 },
          { front: 'outros', hours: 0 },
        ],
      },
    })
    expect(saved.status).toBe(200)
    const view = await json(saved)
    expect(view.mine).toEqual([
      { front: 'caixa', hours: 10.5 },
      { front: 'conteudo', hours: 8 },
      { front: 'outros', hours: 0 },
    ])
    expect(view.weeks).toHaveLength(8)
    expect(view.weeks.at(-1)).toEqual({
      weekStart: THIS_WEEK,
      hours: 18.5,
      recorded: true,
      planned: 56,
      complete: false,
    })
    expect(view.weeks[0]).toMatchObject({ hours: 0, recorded: false })
    expect(view.canLog).toBe(true)
    expect(view.reinforcement).toBe('indisponivel')
    // Registrar de novo troca as horas da pessoa na semana.
    await request(app, 'PUT', `/helpdesk/team/hours/${THIS_WEEK}`, {
      body: { entries: [{ front: 'gestao', hours: 2 }] },
    })
    const read = await json(await request(app, 'GET', '/helpdesk/team/hours'))
    expect(read.entries).toEqual([
      { person: { userId: STAFF_USER_ID, name: 'Helena' }, front: 'gestao', hours: 2 },
    ])
  })

  test('semanas antigas sem capacidade capturada não recebem reforço inferido pelo cadastro atual', async () => {
    const { app } = await appComEquipe()
    for (const week of [shiftWeek(THIS_WEEK, -2), shiftWeek(THIS_WEEK, -1)]) {
      for (const headers of [staffHeaders(), admin()])
        await request(app, 'PUT', `/helpdesk/team/hours/${week}`, {
          headers,
          body: { entries: [{ front: 'caixa', hours: 25 }] },
        })
    }
    const view = await json(await request(app, 'GET', '/helpdesk/team/hours'))
    // 50 horas contra 80% de 56 (44,8): duas semanas acima.
    expect(view.reinforcement).toBe('indisponivel')
  })

  test('semana futura, longe demais, horas erradas e quem não está no cadastro são recusados', async () => {
    const { app } = await appComEquipe()
    const put = (week: string, body: unknown, headers = staffHeaders()) =>
      request(app, 'PUT', `/helpdesk/team/hours/${week}`, { headers, body })
    expect((await put(shiftWeek(THIS_WEEK, 1), { entries: [] })).status).toBe(400)
    expect((await put(shiftWeek(THIS_WEEK, -9), { entries: [] })).status).toBe(400)
    expect((await put(THIS_WEEK, { entries: [{ front: 'caixa', hours: 2.25 }] })).status).toBe(400)
    expect(
      (
        await put(THIS_WEEK, {
          entries: [
            { front: 'caixa', hours: 2 },
            { front: 'caixa', hours: 3 },
          ],
        })
      ).status,
    ).toBe(400)
    const outsider = staffHeaders({ 'x-auth-user-id': '77777777-7777-4777-8777-777777777777' })
    expect((await put(THIS_WEEK, { entries: [] }, outsider)).status).toBe(400)
    expect((await request(app, 'GET', '/helpdesk/team/hours?week=2026-12-01')).status).toBe(400)
  })
})
