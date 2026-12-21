import { describe, expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { SUBJECT_STANDING_PATH } from '@sistemazero/core/multiplayer/subject-standing'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { subjectStandingRoutes } from '../../src/interfaces/http/routes/subject-standing.routes'

const token = 'token-interno-de-teste'
const account = '22222222-2222-4222-8222-222222222222'
const profile = '33333333-3333-4333-8333-333333333333'
const body = { accountId: account, profileId: profile, audience: 'kids' }

/** Multiplayer 5.5: a condição do autor da sala, pela rota privada do Auth. */
describe(`POST ${SUBJECT_STANDING_PATH}`, () => {
  function app(configured = true) {
    const seen: unknown[] = []
    const logger = createLogger({ level: 'error' })
    const server = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        subjectStandingRoutes({
          service: {
            async execute(input: unknown) {
              seen.push(input)
              return { request: input, state: 'active', checkedAt: '2027-01-10T00:00:00.000Z' }
            },
          } as never,
          internalToken: configured ? token : undefined,
        }),
      )
    return { server, seen }
  }
  const post = (
    server: { handle(request: Request): Promise<Response> },
    headers: Record<string, string>,
    payload: unknown,
  ) =>
    server.handle(
      new Request(`http://auth.test${SUBJECT_STANDING_PATH}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(payload),
      }),
    )

  test('token obrigatório, sem identidade de usuário, corpo estrito e sem cache', async () => {
    const ok = app()
    const response = await post(ok.server, { 'x-internal-token': token }, body)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(ok.seen).toEqual([body])
    const standing = (await response.json()) as { state?: unknown }
    expect(standing.state).toBe('active')

    expect((await post(app().server, {}, body)).status).toBe(401)
    expect((await post(app().server, { 'x-internal-token': 'outro' }, body)).status).toBe(401)
    expect((await post(app(false).server, { 'x-internal-token': token }, body)).status).toBe(401)
    // A identidade vinda de fora (como se fosse da borda) não vale nesta rota.
    const forged = app()
    expect(
      (await post(forged.server, { 'x-internal-token': token, 'x-auth-user-id': account }, body))
        .status,
    ).toBe(401)
    expect(forged.seen).toEqual([])
    // Campo a mais, público fora da lista ou id fora do formato: recusado antes do serviço.
    const strict = app()
    for (const payload of [
      { ...body, sessionId: profile },
      { ...body, audience: 'school' },
      { ...body, profileId: 'nao-e-uuid' },
    ])
      expect((await post(strict.server, { 'x-internal-token': token }, payload)).status).toBe(400)
    expect(strict.seen).toEqual([])
  })
})
