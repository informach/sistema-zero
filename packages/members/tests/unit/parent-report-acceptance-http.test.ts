/** HMAC/HTTP real primitives; JSON upstream is a labeled receipt double except the redirect listeners. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  PARENT_REPORT_ACCEPT_PATH,
  PARENT_REPORT_STATUS_PATH,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { buildParentReportCommand } from '../../src/application/parent-report/parent-report-command'
import { createParentReportAcceptanceHttpGateway } from '../../src/infrastructure/gateways/parent-report-acceptance-http.gateway'
import {
  REPORT_AT,
  REPORT_WEEK,
  reportChild,
  reportFacts,
  reportReceipt,
  reportRecipient,
} from '../support/parent-report-current-fixture'

const failed = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
function fixture() {
  const recipient = reportRecipient(),
    child = reportChild(),
    command = buildParentReportCommand({
      recipient,
      children: [child],
      facts: [reportFacts(child.identity.profileId)],
      observedAt: new Date(REPORT_AT).toISOString(),
      weekKey: REPORT_WEEK,
      kidsUrl: 'https://kids.example.invalid',
    }),
    request = {
      operationId: randomUUID(),
      command,
      window: {
        checkedAt: new Date(REPORT_AT).toISOString(),
        validUntil: new Date(REPORT_AT + 2000).toISOString(),
      },
    },
    locator = { guardian: command.guardian, weekKey: command.weekKey }
  return { request, locator, receipt: reportReceipt(command) }
}
test('assinatura HMAC prende corpo/path reais;202 verifica candidato e status aceita outro vencedor do mesmo locator', async () => {
  const f = fixture(),
    requests: string[] = [],
    secret = 'unit-hmac-secret'
  const gateway = createParentReportAcceptanceHttpGateway({
    gatewayUrl: 'http://gateway.invalid',
    hmacSecret: secret,
    clock: () => new Date(REPORT_AT),
    fetchImpl: async (url, init) => {
      const raw = String(init.body),
        headers = new Headers(init.headers),
        ts = Math.floor(REPORT_AT / 1000)
      expect(headers.get('x-signature')).toBe(
        `t=${ts},v1=${signHmac(secret, canonicalHmacMessage({ method: 'POST', path: url.pathname, body: raw }), ts)}`,
      )
      expect(headers.get('x-consumer-id')).toBe('members')
      expect(headers.has('x-internal-token')).toBe(false)
      expect(headers.has('authorization')).toBe(false)
      expect(init.redirect).toBe('error')
      expect(init.cache).toBe('no-store')
      requests.push(url.pathname)
      return Response.json(
        url.pathname === PARENT_REPORT_ACCEPT_PATH
          ? f.receipt
          : { ...f.receipt, fingerprint: 'b'.repeat(64) },
        { status: url.pathname === PARENT_REPORT_ACCEPT_PATH ? 202 : 200 },
      )
    },
  })
  expect(await gateway.accept(f.request)).toEqual(f.receipt)
  expect((await gateway.status(f.locator)).state).toBe('accepted')
  expect(requests).toEqual([PARENT_REPORT_ACCEPT_PATH, PARENT_REPORT_STATUS_PATH])
})
test('não confunde statusdown/malformado/404 com not_found e valida hash/locator/expiry', async () => {
  const f = fixture()
  for (const reply of [
    Response.json({ state: 'not_found' }),
    Response.json({ state: 'not_found', admissionExpiresAt: '2026-12-14T03:00:00.000Z' }),
    Response.json({
      ...f.receipt,
      intent: { ...f.locator, guardian: { ...f.locator.guardian, accountId: randomUUID() } },
    }),
    Response.json({ error: { code: 'NOT_FOUND', message: 'protected body' } }, { status: 404 }),
  ]) {
    const gateway = createParentReportAcceptanceHttpGateway({
      gatewayUrl: 'http://gateway.invalid',
      hmacSecret: 'secret',
      clock: () => new Date(REPORT_AT),
      fetchImpl: async () => reply,
    })
    const error = await failed(gateway.status(f.locator))
    expect(error).toMatchObject({ reason: 'unavailable' })
    expect(JSON.stringify(error)).not.toContain('protected body')
  }
  const wrong = createParentReportAcceptanceHttpGateway({
    gatewayUrl: 'http://gateway.invalid',
    hmacSecret: 'secret',
    clock: () => new Date(REPORT_AT),
    fetchImpl: async () =>
      Response.json({ ...f.receipt, fingerprint: 'f'.repeat(64) }, { status: 202 }),
  })
  expect(await failed(wrong.accept(f.request))).toMatchObject({ reason: 'unavailable' })
})
test('erros conhecidos são tipados e prazo original/cancelamento limitam chamada sem expor corpo', async () => {
  const f = fixture()
  for (const [status, code, reason] of [
    [403, 'PARENT_REPORT_ACCEPTANCE_DENIED', 'denied'],
    [409, 'IDEMPOTENCY_CONFLICT', 'conflict'],
    [410, 'PARENT_REPORT_ADMISSION_CLOSED', 'closed'],
  ] as const) {
    const gateway = createParentReportAcceptanceHttpGateway({
      gatewayUrl: 'http://gateway.invalid',
      hmacSecret: 'secret',
      clock: () => new Date(REPORT_AT),
      fetchImpl: async () =>
        Response.json({ error: { code, message: 'private recipient and summary' } }, { status }),
    })
    const error = await failed(gateway.accept(f.request))
    expect(error).toMatchObject({ reason })
    expect(JSON.stringify(error)).not.toContain('private recipient')
  }
  const pending = new Set<(response: Response) => void>()
  const stalled = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch: () =>
      new Promise<Response>((resolve) => {
        pending.add(resolve)
      }),
  })
  try {
    const aborted = createParentReportAcceptanceHttpGateway({
      gatewayUrl: stalled.url.href,
      hmacSecret: 'secret',
      clock: () => new Date(REPORT_AT),
    })
    expect(
      await failed(
        aborted.accept({
          ...f.request,
          window: { ...f.request.window, validUntil: new Date(REPORT_AT + 30).toISOString() },
        }),
      ),
    ).toMatchObject({ reason: 'unavailable' })
  } finally {
    for (const resolve of pending) resolve(new Response(null, { status: 503 }))
    await stalled.stop(true)
  }
})
test('307 real não reencaminha corpo assinado ao segundo listener', async () => {
  const f = fixture()
  let targetCalls = 0
  const target = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: () => {
        targetCalls++
        return Response.json({
          state: 'not_found',
          admissionExpiresAt: parentReportWeekBounds(REPORT_WEEK).to,
        })
      },
    }),
    source = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: () => new Response(null, { status: 307, headers: { location: target.url.href } }),
    })
  try {
    const gateway = createParentReportAcceptanceHttpGateway({
      gatewayUrl: source.url.href,
      hmacSecret: 'secret',
      clock: () => new Date(REPORT_AT),
    })
    expect(await failed(gateway.status(f.locator))).toMatchObject({ reason: 'unavailable' })
    expect(targetCalls).toBe(0)
  } finally {
    await source.stop(true)
    await target.stop(true)
  }
})

test('histórico accepted continua legível após fechamento; not_found antigo é fonte inválida, nunca autorização de resend', async () => {
  const f = fixture(),
    end = parentReportWeekBounds(REPORT_WEEK).to,
    after = Date.parse(end) + 100
  let reply: unknown = { state: 'not_found', admissionExpiresAt: end }
  const gateway = createParentReportAcceptanceHttpGateway({
    gatewayUrl: 'http://gateway.invalid',
    hmacSecret: 'secret',
    clock: () => new Date(after),
    fetchImpl: async () => Response.json(reply),
  })
  expect(await failed(gateway.status(f.locator))).toMatchObject({ reason: 'unavailable' })
  reply = { state: 'history_unavailable', admissionExpiresAt: end }
  expect((await gateway.status(f.locator)).state).toBe('history_unavailable')
  reply = f.receipt
  expect(await gateway.status(f.locator)).toEqual(f.receipt)
})
