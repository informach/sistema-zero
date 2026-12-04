import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalTeamOperationAuthority,
  TEAM_OPERATION_AUTHORITY_PATH,
  TeamOperationAuthorityRequestSchema,
  TeamOperationAuthoritySchema,
} from '@sistemazero/core/team-operations/authority'
import { Elysia } from 'elysia'
import { ReadTeamOperationAuthorityService } from '../src/application/internal/read-team-operation-authority.service'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { teamOperationAuthorityRoutes } from '../src/interfaces/http/routes/team-operation-authority.routes'

const logger = { debug() {}, info() {}, warn() {}, error() {} }
function fixture(token: string | undefined = 'team-private-test-token') {
  const at = Date.now(),
    input = TeamOperationAuthorityRequestSchema.parse({
      purpose: 'team_operation_authority_v1',
      operationId: randomUUID(),
      actor: { userId: randomUUID(), sessionId: randomUUID() },
      candidateIds: [randomUUID()],
      window: {
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
        sessionExpiresAt: new Date(at + 3600000).toISOString(),
      },
    })
  let calls = 0
  const app = new Elysia()
    .onError(({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger })
      set.status = result.status
      return result.body
    })
    .use(
      teamOperationAuthorityRoutes({
        internalToken: token,
        service: new ReadTeamOperationAuthorityService({
          read: async (request) => {
            calls++
            const payload = {
              source: 'auth-team-operation-authority-v1',
              request,
              operator: { state: 'denied' },
              candidates: [],
              checkedAt: request.window.checkedAt,
              validUntil: request.window.validUntil,
            }
            return TeamOperationAuthoritySchema.parse({
              ...payload,
              snapshotHash: sha256Hex(canonicalTeamOperationAuthority(payload)),
            })
          },
        }),
      }),
    )
  const send = (headers: Record<string, string> = {}, suffix = '', body: unknown = input) =>
    app.handle(
      new Request(`http://auth.test${TEAM_OPERATION_AUTHORITY_PATH}${suffix}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'team-private-test-token',
          'x-consumer-id': 'helpdesk',
          ...headers,
        },
        body: JSON.stringify(body),
      }),
    )
  return { send, input, calls: () => calls }
}
test('fonte privada: no-store antes de parse e somente Helpdesk autenticado, sem identidade humana', async () => {
  const f = fixture()
  for (const [headers, suffix] of [
    [{ 'x-internal-token': 'errado' }, ''],
    [{ 'x-consumer-id': 'admin-bff' }, ''],
    [{ authorization: 'Bearer humano' }, ''],
    [{ 'x-auth-user-role': 'admin' }, ''],
    [{ cookie: 'session=humana' }, ''],
    [{}, '?role=admin'],
  ] as const) {
    const response = await f.send(headers, suffix)
    expect(response.status).toBe(401)
    expect(response.headers.get('cache-control')).toContain('no-store')
  }
  expect(f.calls()).toBe(0)
  expect((await fixture('').send()).status).toBe(401)
  const response = await f.send()
  expect(response.status).toBe(200)
  expect(TeamOperationAuthoritySchema.parse(await response.json()).operator.state).toBe('denied')
  expect(f.calls()).toBe(1)
})
test('contrato estrito recusa campos humanos/candidatos repetidos e janela renovada', async () => {
  const f = fixture()
  for (const body of [
    { ...f.input, role: 'admin' },
    { ...f.input, candidateIds: [...f.input.candidateIds, ...f.input.candidateIds] },
    {
      ...f.input,
      window: {
        ...f.input.window,
        validUntil: new Date(Date.parse(f.input.window.checkedAt) + 2001).toISOString(),
      },
    },
  ])
    expect((await f.send({}, '', body)).status).toBe(400)
  expect(f.calls()).toBe(0)
})
