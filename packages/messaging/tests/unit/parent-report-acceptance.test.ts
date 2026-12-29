import { expect, test } from 'bun:test'
import { parentReportServiceFixture } from '../support/parent-report-fixture'

async function failure(task: Promise<unknown>) {
  try {
    await task
    return null
  } catch (error) {
    return error
  }
}

test('aceite não é envio; replay antecede fonte/preparo e preserva payload com ACK perdido', async () => {
  const f = await parentReportServiceFixture(),
    first = await f.service.execute(f.request)
  expect(first.state).toBe('accepted')
  expect((await f.messages.findById(first.messageId))?.status).toBe('QUEUED')
  f.unavailable()
  f.advance(3000)
  expect(await f.service.execute({ ...f.request, operationId: crypto.randomUUID() })).toEqual(first)
  expect(f.metrics()).toEqual({ sourceCalls: 1, preparations: 1, lookups: 2, creates: 1 })
})
test('payload e escopo divergentes não usam recibo de outro conjunto nem criam segunda mensagem', async () => {
  const f = await parentReportServiceFixture()
  await f.service.execute(f.request)
  const command = f.request.command,
    child = command.children[0]
  if (!child) throw new Error('Fixture sem perfil.')
  for (const modified of [
    { ...command, variables: { ...command.variables, resumo: 'Texto diferente' } },
    { ...command, children: [{ ...child, generationCreatedAt: '2026-07-01T12:00:00.654322Z' }] },
  ])
    expect(await failure(f.service.execute({ ...f.request, command: modified }))).toMatchObject({
      code: 'IDEMPOTENCY_CONFLICT',
    })
  expect(f.messages.store.size).toBe(1)
  expect(f.metrics().sourceCalls).toBe(1)
})
test('semana fechada recusa antes de lookup/fonte; status histórico não reenvia', async () => {
  const f = await parentReportServiceFixture()
  f.setAt('2026-12-07T03:00:00.000Z')
  expect(await failure(f.service.execute(f.request))).toMatchObject({
    code: 'PARENT_REPORT_ADMISSION_CLOSED',
  })
  expect(f.metrics()).toEqual({ sourceCalls: 0, preparations: 0, lookups: 0, creates: 0 })
  expect(
    await f.service.status({
      guardian: f.request.command.guardian,
      weekKey: f.request.command.weekKey,
    }),
  ).toEqual({
    state: 'history_unavailable',
    admissionExpiresAt: '2026-12-07T03:00:00.000Z',
  })
  expect(f.messages.store.size).toBe(0)
})
test('preparo, fonte indisponível, revogação e expiração nunca deixam mensagem parcial', async () => {
  for (const setup of [
    'unavailable',
    'deny',
    'expireDuringSource',
    'expireDuringPreparation',
  ] as const) {
    const f = await parentReportServiceFixture()
    f[setup]()
    expect(await failure(f.service.execute(f.request))).toMatchObject({
      code:
        setup === 'deny'
          ? 'PARENT_REPORT_ACCEPTANCE_DENIED'
          : 'PARENT_REPORT_ACCEPTANCE_UNAVAILABLE',
    })
    expect(f.messages.store.size).toBe(0)
    expect(f.receipts.size).toBe(0)
  }
})

test('fonte não pode alterar o request por referência para validar eco de outra geração', async () => {
  const f = await parentReportServiceFixture()
  f.changeEchoGeneration()
  expect(await failure(f.service.execute(f.request))).toMatchObject({
    code: 'PARENT_REPORT_ACCEPTANCE_UNAVAILABLE',
  })
  expect(f.messages.store.size).toBe(0)
})

test('apósfechamento sóstatus pode reconhecer histórico retido; expurgo nunca reabre admissão', async () => {
  const f = await parentReportServiceFixture(),
    first = await f.service.execute(f.request)
  const locator = { guardian: f.request.command.guardian, weekKey: f.request.command.weekKey }
  f.setAt('2026-12-07T03:00:00.000Z')
  f.unavailable()
  expect(await f.service.status(locator)).toEqual(first)
  const reads = f.metrics().lookups
  expect(await failure(f.service.execute(f.request))).toMatchObject({
    code: 'PARENT_REPORT_ADMISSION_CLOSED',
  })
  expect(f.metrics().lookups).toBe(reads)
  f.receipts.clear()
  expect(await f.service.status(locator)).toEqual({
    state: 'history_unavailable',
    admissionExpiresAt: '2026-12-07T03:00:00.000Z',
  })
  expect(await failure(f.service.execute(f.request))).toMatchObject({
    code: 'PARENT_REPORT_ADMISSION_CLOSED',
  })
  expect(f.metrics().creates).toBe(1)
  expect(f.metrics().sourceCalls).toBe(1)
})
