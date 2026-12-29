import { describe, expect, test } from 'bun:test'
import { shiftWeek, weekStartOf } from '@sistemazero/core/team-operations'
import { buildTestApp, json, request, STAFF_USER_ID, staffHeaders } from '../helpers'

const ADMIN_ID = '99999999-9999-4999-8999-999999999999'
const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
const admin = () => staffHeaders({ 'x-auth-user-id': ADMIN_ID, 'x-auth-user-role': 'admin' })
const THIS_WEEK = weekStartOf(new Date())
const LAST_WEEK = shiftWeek(THIS_WEEK, -1)

const signals = {
  activeFamilies: 20,
  monthlyRevenueCents: 594_000,
  exits: 1,
  openRecoveryCases: 0,
  parentActivationRate: 0.6,
  childMinutes: 340,
  questions: 4,
  waitingItems: 3,
  overdueItems: 0,
  familyCostCents: 480,
  teamHours: null,
  topics: [
    {
      groupId: '66666666-6666-4666-8666-666666666666',
      subject: 'Por que repete',
      lessonTitle: 'O laço',
      questions: 4,
    },
  ],
  missing: [],
}

async function appComJulio() {
  const built = buildTestApp()
  const res = await request(built.app, 'PUT', `/helpdesk/team/members/${JULIO.userId}`, {
    headers: admin(),
    body: { name: 'Júlio', active: true, plannedHours: 24, reserveHours: 6 },
  })
  expect(res.status).toBe(200)
  return built
}

describe('Revisão da semana', () => {
  test('a semana aberta recebe combinados e aprendizados; fechada, congela os sinais e recusa novos', async () => {
    const { app } = await appComJulio()
    const base = `/helpdesk/team/weekly-reviews/${LAST_WEEK}`
    const open = await json(await request(app, 'GET', base))
    expect(open).toMatchObject({
      weekStart: LAST_WEEK,
      state: 'aberta',
      signals: null,
      carriedTruncated: false,
    })
    const agreement = await request(app, 'POST', `${base}/agreements`, {
      body: { text: 'Responder recados em até 48 horas', owner: { ...JULIO, name: 'Outro nome' } },
    })
    expect(agreement.status).toBe(201)
    // O nome gravado é o do cadastro, nunca o que veio na requisição.
    expect((await json(agreement)).owner).toEqual(JULIO)
    const learning = await request(app, 'POST', `${base}/learnings`, {
      body: { text: 'O vídeo novo reduziu as dúvidas da aula 3' },
    })
    expect(learning.status).toBe(201)
    const closed = await request(app, 'POST', `${base}/close`, {
      headers: staffHeaders({ 'x-consumer-id': 'admin-bff' }),
      body: { signals },
    })
    expect(closed.status).toBe(200)
    const view = await json(closed)
    expect(view).toMatchObject({ state: 'fechada', signals, closedBy: { userId: STAFF_USER_ID } })
    expect(view.agreements).toHaveLength(1)
    expect(view.learnings).toHaveLength(1)
    expect(
      (
        await request(app, 'POST', `${base}/close`, {
          headers: staffHeaders({ 'x-consumer-id': 'admin-bff' }),
          body: { signals },
        })
      ).status,
    ).toBe(409)
    // A semana em curso só fecha depois que termina.
    const current = await request(app, 'POST', `/helpdesk/team/weekly-reviews/${THIS_WEEK}/close`, {
      headers: staffHeaders({ 'x-consumer-id': 'admin-bff' }),
      body: { signals },
    })
    expect(current.status).toBe(400)
    const late = await request(app, 'POST', `${base}/learnings`, {
      body: { text: 'Depois de fechar não entra' },
    })
    expect(late.status).toBe(409)
  })

  test('combinado em aberto segue nas semanas seguintes até ser feito', async () => {
    const { app } = await appComJulio()
    const created = await json(
      await request(app, 'POST', `/helpdesk/team/weekly-reviews/${LAST_WEEK}/agreements`, {
        body: { text: 'Gravar a explicação do laço', owner: JULIO, dueOn: THIS_WEEK },
      }),
    )
    const now = await json(await request(app, 'GET', `/helpdesk/team/weekly-reviews/${THIS_WEEK}`))
    expect(now.carried.map((item: { id: string }) => item.id)).toEqual([created.id])
    const done = await request(app, 'PATCH', `/helpdesk/team/weekly-agreements/${created.id}`, {
      body: { state: 'feito' },
    })
    expect(done.status).toBe(200)
    expect((await json(done)).state).toBe('feito')
    const after = await json(
      await request(app, 'GET', `/helpdesk/team/weekly-reviews/${THIS_WEEK}`),
    )
    expect(after.carried).toEqual([])
  })

  test('dia que não é segunda, semana futura, dono fora do cadastro e sinais fora do contrato são recusados', async () => {
    const { app } = await appComJulio()
    const tuesday = new Date(new Date(`${THIS_WEEK}T12:00:00.000Z`).getTime() + 86_400_000)
      .toISOString()
      .slice(0, 10)
    expect((await request(app, 'GET', `/helpdesk/team/weekly-reviews/${tuesday}`)).status).toBe(400)
    const future = `/helpdesk/team/weekly-reviews/${shiftWeek(THIS_WEEK, 1)}`
    expect((await request(app, 'GET', future)).status).toBe(400)
    const outsider = await request(
      app,
      'POST',
      `/helpdesk/team/weekly-reviews/${THIS_WEEK}/agreements`,
      {
        body: {
          text: 'Combinado de quem não está',
          owner: { userId: '77777777-7777-4777-8777-777777777777', name: 'Fora' },
        },
      },
    )
    expect(outsider.status).toBe(400)
    const extra = await request(app, 'POST', `/helpdesk/team/weekly-reviews/${LAST_WEEK}/close`, {
      headers: staffHeaders({ 'x-consumer-id': 'admin-bff' }),
      body: { signals: { ...signals, porPessoa: [] } },
    })
    expect(extra.status).toBe(400)
    const missing = await request(
      app,
      'PATCH',
      `/helpdesk/team/weekly-agreements/${JULIO.userId}`,
      {
        body: { state: 'feito' },
      },
    )
    expect(missing.status).toBe(404)
  })
})
