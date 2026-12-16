import { describe, expect, it } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  buildTestApp,
  CUSTOMER_USER_ID,
  customerHeaders,
  json,
  makeTicket,
  request,
} from '../helpers'

// Mesa da família, lote 6 (16/12/2026): os três cartões "Falar com a equipe" da Ajuda adulta.
describe('filas do cliente no portal', () => {
  async function create(body: Record<string, unknown>) {
    const { app } = buildTestApp()
    return request(app, 'POST', '/helpdesk/portal/tickets', {
      headers: customerHeaders(),
      body: {
        subject: 'Preciso de ajuda',
        body: 'Conto o que aconteceu.',
        ...body,
      },
    })
  }

  it('acesso sem categoria vira atendimento de acesso a curso, com a fila na resposta', async () => {
    const res = await create({ queue: 'acesso_conta_compra' })
    expect(res.status).toBe(201)
    const { ticket } = await json(res)
    expect(ticket).toMatchObject({
      purpose: 'support',
      category: 'curso_acesso',
      queue: 'acesso_conta_compra',
    })
  })

  it('acesso com a categoria de pagamento vira cobrança', async () => {
    const res = await create({ queue: 'acesso_conta_compra', category: 'pagamento_reembolso' })
    expect(res.status).toBe(201)
    expect((await json(res)).ticket).toMatchObject({
      purpose: 'financial',
      category: 'pagamento_reembolso',
      queue: 'acesso_conta_compra',
    })
  })

  it('acesso com o canal de cobrança e sem categoria escolhe pagamento', async () => {
    const res = await create({ queue: 'acesso_conta_compra', purpose: 'financial' })
    expect(res.status).toBe(201)
    expect((await json(res)).ticket).toMatchObject({
      purpose: 'financial',
      category: 'pagamento_reembolso',
    })
  })

  it('denúncia vira caso protegido (safety) sem categoria', async () => {
    const { app, repos } = buildTestApp()
    const res = await request(app, 'POST', '/helpdesk/portal/tickets', {
      headers: customerHeaders(),
      body: { subject: 'Algo na comunidade', body: 'Vi uma coisa.', queue: 'denuncia_comunidade' },
    })
    expect(res.status).toBe(201)
    const { ticket } = await json(res)
    expect(ticket).toMatchObject({
      purpose: 'safety',
      category: null,
      queue: 'denuncia_comunidade',
    })
    const stored = repos.tickets.rows.get(ticket.id)
    expect(stored?.protection).toBe('protected')
    expect(stored?.aiStatus).toBe('skipped')
  })

  it('incidente vira atendimento de problema técnico', async () => {
    const res = await create({ queue: 'incidente_tecnico' })
    expect(res.status).toBe(201)
    expect((await json(res)).ticket).toMatchObject({
      purpose: 'support',
      category: 'problema_tecnico',
      queue: 'incidente_tecnico',
    })
  })

  it('fila com canal ou categoria divergente é 400', async () => {
    for (const body of [
      { queue: 'incidente_tecnico', purpose: 'safety' },
      { queue: 'incidente_tecnico', category: 'pagamento_reembolso' },
      { queue: 'denuncia_comunidade', purpose: 'support' },
      { queue: 'denuncia_comunidade', category: 'outro' },
      { queue: 'acesso_conta_compra', purpose: 'privacy' },
    ]) {
      const res = await create(body)
      expect(res.status).toBe(400)
      expect((await json(res)).error.code).toBe('CUSTOMER_TICKET_QUEUE_MISMATCH')
    }
  })

  it('fila desconhecida é recusada na borda', async () => {
    const res = await create({ queue: 'privacidade' })
    expect(res.status).toBe(400)
  })

  it('fila junto do par certo é aceita (purpose e category explícitos)', async () => {
    const res = await create({
      queue: 'incidente_tecnico',
      purpose: 'support',
      category: 'studio',
    })
    expect(res.status).toBe(201)
    expect((await json(res)).ticket).toMatchObject({
      category: 'studio',
      queue: 'incidente_tecnico',
    })
  })

  it('sem queue, o chamado de privacidade continua igual e fica sem fila', async () => {
    const res = await create({ purpose: 'privacy' })
    expect(res.status).toBe(201)
    expect((await json(res)).ticket).toMatchObject({ purpose: 'privacy', queue: null })
  })

  it('replay com a mesma chave e a mesma fila devolve o mesmo chamado', async () => {
    const { app } = buildTestApp()
    const idempotencyKey = randomUUID()
    const body = {
      idempotencyKey,
      subject: 'Não consigo entrar',
      body: 'A senha não funciona.',
      queue: 'acesso_conta_compra',
    }
    const first = await request(app, 'POST', '/helpdesk/portal/tickets', {
      headers: customerHeaders(),
      body,
    })
    const second = await request(app, 'POST', '/helpdesk/portal/tickets', {
      headers: customerHeaders(),
      body,
    })
    expect(first.status).toBe(201)
    expect(second.status).toBe(201)
    expect((await json(second)).ticket.id).toBe((await json(first)).ticket.id)
    const other = await request(app, 'POST', '/helpdesk/portal/tickets', {
      headers: customerHeaders(),
      body: { ...body, queue: 'incidente_tecnico' },
    })
    expect(other.status).toBe(409)
  })

  it('filtra a lista própria por fila, com o total da fila', async () => {
    const { app, repos } = buildTestApp()
    const own = { requesterAccountId: CUSTOMER_USER_ID, requesterEmail: 'maria@example.com' }
    const acesso = makeTicket({ ...own, purpose: 'support', category: 'curso_acesso' })
    const cobranca = makeTicket({
      ...own,
      purpose: 'financial',
      category: 'pagamento_reembolso',
    })
    const incidente = makeTicket({ ...own, purpose: 'support', category: 'problema_tecnico' })
    const privacidade = makeTicket({
      ...own,
      purpose: 'privacy',
      protection: 'protected',
      category: null,
    })
    const alheio = makeTicket({
      requesterAccountId: '33333333-3333-4333-8333-333333333333',
      requesterEmail: 'outra@example.com',
      purpose: 'support',
      category: 'curso_acesso',
    })
    for (const ticket of [acesso, cobranca, incidente, privacidade, alheio]) {
      await repos.tickets.create(ticket)
    }

    const res = await request(app, 'GET', '/helpdesk/portal/tickets?queue=acesso_conta_compra', {
      headers: customerHeaders(),
    })
    expect(res.status).toBe(200)
    const page = await json(res)
    expect(page.items.map((item: { id: string }) => item.id).sort()).toEqual(
      [acesso.id, cobranca.id].sort(),
    )
    expect(page.total).toBe(2)
    expect(
      page.items.every((item: { queue: string }) => item.queue === 'acesso_conta_compra'),
    ).toBe(true)

    const all = await json(
      await request(app, 'GET', '/helpdesk/portal/tickets', { headers: customerHeaders() }),
    )
    expect(all.total).toBe(4)
    const byId = new Map(
      all.items.map((item: { id: string; queue: string | null }) => [item.id, item.queue]),
    )
    expect(byId.get(incidente.id)).toBe('incidente_tecnico')
    expect(byId.get(privacidade.id)).toBeNull()

    const invalid = await request(app, 'GET', '/helpdesk/portal/tickets?queue=privacy', {
      headers: customerHeaders(),
    })
    expect(invalid.status).toBe(400)
  })
})
