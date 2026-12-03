/** HTTP composition is real; report service is an explicit sentinel, not Auth/SQL evidence. */
import { expect, test } from 'bun:test'
import {
  canonicalParentReportCommand,
  PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
  PARENT_REPORT_COMMAND_MAX_BODY_BYTES,
  type ParentReportAcceptanceAuthorityRequest,
  ParentReportAcceptanceAuthorityRequestSchema,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { sha256Hex } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { parentReportAcceptanceFixture } from '../../../core/tests/fixtures/parent-report-acceptance'
import { parentReportAcceptanceRoutes } from '../../src/interfaces/http/routes/parent-report-acceptance.routes'
import { buildApp } from '../helpers'

const token = 'only-test-weekly-report-source-token',
  headers = {
    'content-type': 'application/json',
    'x-internal-token': token,
    'x-consumer-id': 'messaging',
  }
function requestFixture() {
  const base = parentReportAcceptanceFixture()
  return ParentReportAcceptanceAuthorityRequestSchema.parse({
    ...base,
    purpose: 'weekly_parent_report_acceptance_authorization_v1',
    fingerprint: sha256Hex(canonicalParentReportCommand(base.command)),
  })
}
function fixture(ready = true) {
  const calls: ParentReportAcceptanceAuthorityRequest[] = []
  const ctx = buildApp({
    internalToken: token,
    parentReportAcceptance: {
      internalToken: token,
      service: ready
        ? {
            async execute(request) {
              calls.push(request)
              return {
                source: 'members-weekly-parent-report-acceptance-v1',
                request,
                result: { state: 'denied' },
                validUntil: request.window.validUntil,
              }
            },
          }
        : undefined,
    },
  })
  const send = (body: string, patch: Record<string, string> = {}, suffix = '') =>
    ctx.app.handle(
      new Request(`http://members.test${PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH}${suffix}`, {
        method: 'POST',
        headers: { ...headers, ...patch },
        body,
      }),
    )
  return { ...ctx, calls, send }
}
test('fonte privada exige produtor autenticado e não aceita sessão humana nem query', async () => {
  const f = fixture(),
    raw = JSON.stringify(requestFixture())
  const patches: Record<string, string>[] = [
    { 'x-internal-token': 'bad' },
    { 'x-consumer-id': 'members' },
    { authorization: 'Bearer untrusted' },
    { 'x-auth-user-id': crypto.randomUUID() },
  ]
  for (const patch of patches) {
    const response = await f.send(raw, patch)
    expect(response.status).toBe(401)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect((await f.send(raw, {}, '?extra=1')).status).toBe(401)
  expect(f.calls).toHaveLength(0)
  expect((await f.send(raw)).status).toBe(200)
  expect(f.calls).toHaveLength(1)
})
test('corpo válido acima de64KB passa; declarado/chunked acima de1MiB não chega ao serviço', async () => {
  const f = fixture(),
    base = requestFixture()
  const command = {
    ...base.command,
    variables: { ...base.command.variables, resumo: '📚'.repeat(16000) },
  }
  const raw = JSON.stringify({
    ...base,
    command,
    fingerprint: sha256Hex(canonicalParentReportCommand(command)),
  })
  expect(Buffer.byteLength(raw)).toBeGreaterThan(64000)
  expect((await f.send(raw)).status).toBe(200)
  const oversized = JSON.stringify({ junk: 'x'.repeat(PARENT_REPORT_COMMAND_MAX_BODY_BYTES) })
  expect((await f.send(oversized)).status).toBe(413)
  expect(
    (await f.send('{}', { 'content-length': String(PARENT_REPORT_COMMAND_MAX_BODY_BYTES + 1) }))
      .status,
  ).toBe(413)
  expect(f.calls).toHaveLength(1)
})
test('fonte ausente, JSON inválido e rota pública preservam cache e indisponibilidade', async () => {
  const f = fixture(false)
  const unavailable = await f.send(JSON.stringify(requestFixture()))
  expect(unavailable.status).toBe(503)
  expect(await unavailable.json()).toMatchObject({
    error: { code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE' },
  })
  const malformed = await f.send('{')
  expect(malformed.status).toBe(400)
  expect(malformed.headers.get('cache-control')).toBe('private, no-store')
  // Other legacy plugins in createServer already force no-store on health. Isolate this hook.
  const publicApp = new Elysia()
    .use(parentReportAcceptanceRoutes({ internalToken: token, service: undefined }))
    .get('/public', () => 'public')
  const publicResponse = await publicApp.handle(new Request('http://members.test/public'))
  expect(publicResponse.status).toBe(200)
  expect(publicResponse.headers.get('cache-control')).not.toBe('private, no-store')
  expect((await f.send(JSON.stringify(requestFixture()), {}, '/')).status).toBe(404)
})
