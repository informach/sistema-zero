import { expect, test } from 'bun:test'
import {
  ParentReportAcceptanceReceiptSchema,
  ParentReportAcceptRequestSchema,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { buildApp, postJson } from '../helpers'
import { parentReportServiceFixture } from '../support/parent-report-fixture'

const token = 'parent-report-acceptance-http-token',
  headers = { 'x-internal-token': token, 'x-consumer-id': 'members' }
test('HTTP aceita comrecibo próprio privado e status não repete autoridade ou envio', async () => {
  const f = await parentReportServiceFixture(),
    ctx = buildApp({ internalToken: token, parentReports: f.service })
  const res = await ctx.app.handle(postJson('/messaging/parent-reports/accept', f.request, headers))
  expect(res.status).toBe(202)
  expect(res.headers.get('cache-control')).toBe('private, no-store')
  const receipt = ParentReportAcceptanceReceiptSchema.parse(await res.json())
  expect(receipt.state).toBe('accepted')
  expect(receipt).not.toHaveProperty('recipient')
  expect(receipt).not.toHaveProperty('authorizationSnapshotHash')
  f.unavailable()
  const status = await ctx.app.handle(
    postJson(
      '/messaging/parent-reports/status',
      { guardian: f.request.command.guardian, weekKey: f.request.command.weekKey },
      headers,
    ),
  )
  expect(status.status).toBe(200)
  expect(await status.json()).toEqual(receipt)
  expect(f.metrics().sourceCalls).toBe(1)
})
test('origem inválida, fonte ausente ou semana fechada não criam envio', async () => {
  const f = await parentReportServiceFixture(),
    ctx = buildApp({ internalToken: token, parentReports: f.service })
  for (const patch of [
    { 'x-internal-token': 'wrong' },
    { 'x-consumer-id': 'auth' },
    { 'x-consumer-id': '' },
  ]) {
    expect(
      (
        await ctx.app.handle(
          postJson('/messaging/parent-reports/accept', f.request, { ...headers, ...patch }),
        )
      ).status,
    ).toBe(401)
  }
  expect(f.metrics().lookups).toBe(0)
  const absent = buildApp({ internalToken: token })
  expect(
    (await absent.app.handle(postJson('/messaging/parent-reports/accept', f.request, headers)))
      .status,
  ).toBe(503)
  f.setAt('2026-12-07T03:00:00.000Z')
  expect(
    (await ctx.app.handle(postJson('/messaging/parent-reports/accept', f.request, headers))).status,
  ).toBe(410)
  expect(f.metrics().lookups).toBe(0)
  expect(f.messages.store.size).toBe(0)
})
test('corpo válido grande cabe na rota exclusiva; generic conserva64KiB e excesso chunked/declarado é413', async () => {
  const f = await parentReportServiceFixture(),
    ctx = buildApp({ internalToken: token, parentReports: f.service })
  const children = Array.from({ length: 100 }, (_, index) => ({
    identity: {
      kind: 'learner_profile',
      profileId: `${(index + 1).toString(16).padStart(8, '0')}-0000-4000-8000-000000000001`,
      creatorAccountSnapshotId: '40000000-0000-4000-8000-000000000001',
    },
    generationCreatedAt: '2026-07-01T12:00:00.654321Z',
    name: '漢'.repeat(200),
    authorizationVersion: 3,
    basis: 'guardian',
  }))
  const request = ParentReportAcceptRequestSchema.parse({
    ...f.request,
    command: {
      ...f.request.command,
      children,
      variables: {
        ...f.request.command.variables,
        criancas: children.map((child) => child.name).join(', '),
        resumo: '漢'.repeat(40000),
      },
    },
  })
  const bytes = new TextEncoder().encode(JSON.stringify(request)).length
  expect(bytes).toBeGreaterThan(64 * 1024)
  expect(bytes).toBeLessThan(1024 * 1024)
  const response = await ctx.app.handle(
    postJson('/messaging/parent-reports/accept', request, headers),
  )
  expect(response.status).toBe(202)
  const generic = await ctx.app.handle(
    postJson(
      '/messaging/send',
      {
        channel: 'email',
        templateKey: 'welcome',
        recipient: request.command.recipient,
        variables: { resumo: request.command.variables.resumo },
      },
      headers,
    ),
  )
  expect(generic.status).toBe(413)
  const excessive = { ...request, padding: 'x'.repeat(1024 * 1024) }
  const chunked = await ctx.app.handle(
    postJson('/messaging/parent-reports/accept', excessive, headers),
  )
  expect(chunked.status).toBe(413)
  const declared = await ctx.app.handle(
    postJson('/messaging/parent-reports/accept', f.request, {
      ...headers,
      'content-length': String(1024 * 1024 + 1),
    }),
  )
  expect(declared.status).toBe(413)
  expect(f.metrics().creates).toBe(1)
})

test('hooks ficam nos dois caminhos: sessão/query recusadas, parse/auth privados e rota alheia intacta', async () => {
  const f = await parentReportServiceFixture(),
    ctx = buildApp({ internalToken: token, parentReports: f.service })
  ctx.app.get('/unrelated-public', () => ({ ok: true }))
  const other = await ctx.app.handle(new Request('http://localhost/unrelated-public'))
  expect(other.status).toBe(200)
  expect(other.headers.get('cache-control')).toBeNull()
  const malformed = await ctx.app.handle(
    new Request('http://localhost/messaging/parent-reports/accept', {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: '{',
    }),
  )
  expect(malformed.status).toBe(400)
  expect(malformed.headers.get('cache-control')).toBe('private, no-store')
  const patches: Record<string, string>[] = [
    { authorization: 'Bearer synthetic' },
    { 'x-auth-user-id': crypto.randomUUID() },
    { 'x-auth-kids-session-id': crypto.randomUUID() },
    { 'x-consumer-id': 'wrong' },
  ]
  for (const patch of patches) {
    const response = await ctx.app.handle(
      postJson('/messaging/parent-reports/accept', f.request, { ...headers, ...patch }),
    )
    expect(response.status).toBe(401)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  const query = await ctx.app.handle(
    postJson('/messaging/parent-reports/accept?accountId=other', f.request, headers),
  )
  expect(query.status).toBe(400)
  expect(query.headers.get('cache-control')).toBe('private, no-store')
  expect(f.metrics().lookups).toBe(0)
  const alias = await ctx.app.handle(
    postJson('/messaging/parent-reports/accept/', f.request, headers),
  )
  expect(alias.status).toBe(404)
})
