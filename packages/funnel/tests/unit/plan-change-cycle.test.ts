import { describe, expect, test } from 'bun:test'
import type { NewPlanChange } from '../../src/server/member-commerce-store'
import {
  PAYING_GIVE_UP_MS,
  runPlanChangeCycle,
  saoPauloHour,
} from '../../src/server/plan-change-cycle'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'
import { createFakePlanChangeStore } from '../fakes/fake-member-commerce-store'

// Lote 15: o ciclo da troca de plano com o relógio na mão (contrato, seção 4.2). A loja falsa é
// fiel à de Postgres (a reivindicação com `lease_until`); o SKIP LOCKED de verdade está no teste
// opt-in `member-commerce-postgres.test.ts`.

const ACCOUNT = '10000000-0000-4000-8000-000000000001'
const SUB = '50000000-0000-4000-8000-0000000000b1'

function scheduledRow(over: Partial<NewPlanChange> = {}): NewPlanChange {
  return {
    accountId: ACCOUNT,
    status: 'scheduled',
    mode: 'scheduled',
    reason: 'downgrade',
    fromSku: 'comunidade-dos-criadores',
    toSku: 'plano-familia-codigo',
    fromOfferSlug: 'comunidade-dos-criadores-mensal',
    toOfferSlug: 'plano-familia-codigo-mensal',
    toOfferId: '20000000-0000-4000-8000-0000000000c1',
    fromKind: 'subscription',
    fromSubscriptionId: SUB,
    fromLeadId: null,
    fromPaidPaymentId: null,
    fromPaidUntil: new Date('2026-10-03T03:00:00.000Z'),
    toPriceCents: 6990,
    creditCents: 0,
    firstChargeCents: null,
    availableOn: '2026-10-03',
    oldCancel: 'confirmed',
    contactName: 'Ana Souza',
    contactEmail: 'ana@example.com',
    ...over,
  }
}

function setup() {
  const fake = createFakePlanChangeStore()
  const state = createFakeRepo()
  const gw = createFakeGateway()
  const logs: string[] = []
  const alerts: Array<{ event: string; meta?: Record<string, unknown> }> = []
  const deps = {
    planChanges: fake.planChanges,
    repo: state.repo,
    gateway: gw.gateway,
    kidsCommunityUrl: 'https://kids.example',
    familiaUrl: 'https://familia.example',
    log: (event: string) => logs.push(event),
    alert: (event: string, meta?: Record<string, unknown>) => alerts.push({ event, meta }),
  }
  /** Grava a linha com o `updated_at` (o relógio das esperas) no instante pedido. */
  const insert = (values: NewPlanChange, updatedAt: string) => {
    const row = fake.insert(values)
    if (!row) throw new Error('não gravou')
    const stored = fake.rows.get(row.id)
    if (stored) {
      stored.updatedAt = new Date(updatedAt)
      stored.createdAt = new Date(updatedAt)
    }
    return row.id
  }
  const run = (at: string) => runPlanChangeCycle(deps, new Date(at))
  return {
    fake,
    state,
    gw,
    logs,
    alerts,
    deps,
    insert,
    run,
    row: (id: string) => fake.rows.get(id),
  }
}

describe('lote 15: o ciclo da troca de plano', () => {
  test('a hora de São Paulo', () => {
    expect(saoPauloHour(new Date('2026-10-03T10:59:00.000Z'))).toBe(7)
    expect(saoPauloHour(new Date('2026-10-03T11:00:00.000Z'))).toBe(8)
    expect(saoPauloHour(new Date('2026-10-04T02:30:00.000Z'))).toBe(23)
  })

  test('o e-mail sai no dia a partir das 8 h, uma vez; o lembrete 2 dias depois; falha de envio repete', async () => {
    const ctx = setup()
    const id = ctx.insert(scheduledRow(), '2026-09-10T15:00:00.000Z')
    await ctx.run('2026-10-02T15:00:00.000Z')
    await ctx.run('2026-10-03T10:30:00.000Z')
    expect(ctx.gw.calls.messages).toHaveLength(0)
    ctx.gw.setSendMessageStatus(500)
    await ctx.run('2026-10-03T11:30:00.000Z')
    expect(ctx.row(id)?.notifiedAt).toBeNull()
    ctx.gw.setSendMessageStatus(202)
    // A reivindicação da volta anterior foi solta: a seguinte manda.
    await ctx.run('2026-10-03T11:40:00.000Z')
    await ctx.run('2026-10-03T18:00:00.000Z')
    expect(ctx.gw.calls.messages.map((m) => m.idempotencyKey)).toEqual([
      `plan-change-ready:${id}:1`,
      `plan-change-ready:${id}:1`,
    ])
    expect(ctx.row(id)?.notifiedAt?.toISOString()).toBe('2026-10-03T11:40:00.000Z')
    expect(ctx.gw.calls.messages[0]?.input.variables).toEqual({
      nome: 'Ana',
      plano: 'plano pelo código',
      data: '3 de outubro',
      // A troca de plano mora na Conta do Família (corte da área dos pais, fase 2).
      link: 'https://familia.example/conta/compras',
    })
    // O dia seguinte não lembra; 2 dias depois (São Paulo), sim, e uma vez só.
    await ctx.run('2026-10-04T23:00:00.000Z')
    expect(ctx.gw.calls.messages).toHaveLength(2)
    await ctx.run('2026-10-05T11:30:00.000Z')
    await ctx.run('2026-10-06T11:30:00.000Z')
    expect(ctx.gw.calls.messages.map((m) => m.idempotencyKey).at(-1)).toBe(
      `plan-change-ready:${id}:2`,
    )
    expect(ctx.gw.calls.messages).toHaveLength(3)
  })

  test('o pedido guardado sem compra vence 30 dias depois do dia (e o e-mail não sai mais)', async () => {
    const ctx = setup()
    const id = ctx.insert(
      scheduledRow({
        notifiedAt: new Date('2026-10-03T11:00:00.000Z'),
        remindedAt: new Date('2026-10-05T11:00:00.000Z'),
      }),
      '2026-09-10T15:00:00.000Z',
    )
    await ctx.run('2026-11-02T15:00:00.000Z')
    expect(ctx.row(id)?.status).toBe('scheduled')
    const report = await ctx.run('2026-11-03T15:00:00.000Z')
    expect(report.expired).toBe(1)
    expect(ctx.row(id)?.status).toBe('expired')
  })

  test('scheduling parado há mais de 2 min: o ciclo repete o cancelamento e põe em scheduled; o recente fica', async () => {
    const ctx = setup()
    const stale = ctx.insert(
      scheduledRow({ status: 'scheduling', oldCancel: 'pending' }),
      '2026-09-10T15:00:00.000Z',
    )
    await ctx.run('2026-09-10T15:01:00.000Z')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(0)
    await ctx.run('2026-09-10T15:03:00.000Z')
    expect(ctx.gw.calls.planChangeCancels).toEqual([
      { id: SUB, input: { accountId: ACCOUNT, planChangeId: stale } },
    ])
    expect(ctx.row(stale)).toMatchObject({
      status: 'scheduled',
      oldCancel: 'confirmed',
      cancelAttempts: 1,
    })
  })

  test('scheduling parado com falha definitiva ao cancelar: o pedido é fechado (a antiga continua renovando)', async () => {
    const ctx = setup()
    ctx.gw.setPlanChangeCancelResult({
      status: 404,
      body: { error: { code: 'SUBSCRIPTION_NOT_FOUND', message: '' } },
    })
    const id = ctx.insert(
      scheduledRow({ status: 'scheduling', oldCancel: 'pending' }),
      '2026-09-10T15:00:00.000Z',
    )
    await ctx.run('2026-09-10T15:03:00.000Z')
    expect(ctx.row(id)).toMatchObject({ status: 'canceled', oldCancel: 'failed' })
    expect(ctx.alerts.at(-1)).toMatchObject({
      event: 'funnel.plan_change.old_cancel_failed',
      meta: { changeId: id, closed: 'canceled' },
    })
  })

  test('o cancelamento pendente repete com espera crescente e vira failed depois de 48 h, com o erro alertável', async () => {
    const ctx = setup()
    ctx.gw.setPlanChangeCancelResult({ status: 502, body: null })
    const id = ctx.insert(scheduledRow({ oldCancel: 'pending' }), '2026-09-10T15:00:00.000Z')
    await ctx.run('2026-09-10T15:00:30.000Z')
    expect(ctx.row(id)).toMatchObject({ oldCancel: 'pending', cancelAttempts: 1 })
    // 1ª espera: 10 min.
    await ctx.run('2026-09-10T15:05:00.000Z')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(1)
    await ctx.run('2026-09-10T15:11:00.000Z')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(2)
    // 2ª espera: 20 min.
    await ctx.run('2026-09-10T15:25:00.000Z')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(2)
    await ctx.run('2026-09-10T15:32:00.000Z')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(3)
    expect(
      ctx.alerts.every((a) => a.event === 'funnel.plan_change.old_cancel_attempt_failed'),
    ).toBe(true)
    // Passadas 48 h desde o pedido: failed, sem chamar de novo.
    await ctx.run('2026-09-12T15:01:00.000Z')
    expect(ctx.row(id)?.oldCancel).toBe('failed')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(3)
    expect(ctx.alerts.at(-1)).toMatchObject({
      event: 'funnel.plan_change.old_cancel_failed',
      meta: { changeId: id, accountId: ACCOUNT, subscriptionId: SUB },
    })
  })

  test('a troca na hora ainda em paying NUNCA tem a antiga cancelada pelo ciclo', async () => {
    const ctx = setup()
    const id = ctx.insert(
      scheduledRow({
        status: 'paying',
        mode: 'now',
        reason: 'upgrade',
        availableOn: null,
        firstChargeCents: 2710,
        creditCents: 6990,
        toPriceCents: 9700,
        oldCancel: 'pending',
        newLeadId: '60000000-0000-4000-8000-000000000001',
      }),
      '2026-09-03T15:00:00.000Z',
    )
    await ctx.run('2026-09-03T15:40:00.000Z')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(0)
    expect(ctx.row(id)?.status).toBe('paying')
  })

  test('paying com o pagamento encerrado: a troca na hora fecha (canceled) e o pedido guardado volta a scheduled', async () => {
    const ctx = setup()
    const nowLead = await ctx.state.repo.createLead('kids/member-commerce')
    await ctx.state.repo.updateLead(nowLead.id, { paymentId: 'pay-1', buyerUserId: ACCOUNT })
    const scheduledLead = await ctx.state.repo.createLead('kids/member-commerce')
    await ctx.state.repo.updateLead(scheduledLead.id, { paymentId: 'pay-1', buyerUserId: ACCOUNT })
    ctx.gw.setStatus('FAILED')
    const now = ctx.insert(
      scheduledRow({
        status: 'paying',
        mode: 'now',
        reason: 'upgrade',
        availableOn: null,
        firstChargeCents: 2710,
        creditCents: 6990,
        toPriceCents: 9700,
        oldCancel: 'pending',
        newLeadId: nowLead.id,
      }),
      '2026-09-03T15:00:00.000Z',
    )
    const scheduled = setup()
    await ctx.run('2026-09-03T15:20:00.000Z')
    expect(ctx.row(now)?.status).toBe('paying')
    await ctx.run('2026-09-03T15:40:00.000Z')
    expect(ctx.row(now)).toMatchObject({
      status: 'canceled',
      oldCancel: 'not-needed',
      newLeadId: nowLead.id,
    })
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(0)

    const lead = await scheduled.state.repo.createLead('kids/member-commerce')
    await scheduled.state.repo.updateLead(lead.id, { paymentId: 'pay-1', buyerUserId: ACCOUNT })
    scheduled.gw.setStatus('EXPIRED')
    const back = scheduled.insert(
      scheduledRow({ status: 'paying', newLeadId: lead.id }),
      '2026-10-03T13:00:00.000Z',
    )
    await scheduled.run('2026-10-03T13:40:00.000Z')
    expect(scheduled.row(back)).toMatchObject({ status: 'scheduled', oldCancel: 'confirmed' })
  })

  test('paying sem confirmar: fica até 26 h; depois, devolvido; pago e esperando o grant, fica', async () => {
    const ctx = setup()
    const lead = await ctx.state.repo.createLead('kids/member-commerce')
    await ctx.state.repo.updateLead(lead.id, { paymentId: 'pay-1', buyerUserId: ACCOUNT })
    ctx.gw.setStatus('PENDING')
    const id = ctx.insert(
      scheduledRow({ status: 'paying', newLeadId: lead.id }),
      '2026-10-03T13:00:00.000Z',
    )
    const start = Date.parse('2026-10-03T13:00:00.000Z')
    await ctx.run(new Date(start + PAYING_GIVE_UP_MS - 60_000).toISOString())
    expect(ctx.row(id)?.status).toBe('paying')
    await ctx.run(new Date(start + PAYING_GIVE_UP_MS + 10 * 60_000).toISOString())
    expect(ctx.row(id)?.status).toBe('scheduled')

    const paid = setup()
    const paidLead = await paid.state.repo.createLead('kids/member-commerce')
    await paid.state.repo.updateLead(paidLead.id, {
      paymentId: 'pay-1',
      buyerUserId: ACCOUNT,
      paidAt: new Date('2026-10-03T13:05:00.000Z'),
    })
    const waiting = paid.insert(
      scheduledRow({ status: 'paying', newLeadId: paidLead.id }),
      '2026-10-03T13:00:00.000Z',
    )
    await paid.run('2026-10-05T13:00:00.000Z')
    expect(paid.row(waiting)?.status).toBe('paying')
  })

  test('duas réplicas ao mesmo tempo: a reivindicação deixa um cancelamento só', async () => {
    const ctx = setup()
    ctx.insert(scheduledRow({ oldCancel: 'pending' }), '2026-09-10T15:00:00.000Z')
    await Promise.all([ctx.run('2026-09-10T15:03:00.000Z'), ctx.run('2026-09-10T15:03:00.000Z')])
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(1)
  })
})
