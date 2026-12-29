import { describe, expect, test } from 'bun:test'
import { PreflightUserDataPurgeService } from '../../src/application/admin/purge-user-data/preflight-user-data-purge.service'
import { ConversationSourceUnavailableError } from '../../src/domain/conversations/conversation-source-control'
import { CanonicalAccountRemovalRequiredError } from '../../src/domain/learning/learner-profile.errors'
import { buildApp } from '../helpers'

/**
 * Virada, lote V3b ("exclusão sem trava"): a conferência prévia da purga. O serviço repassa os
 * mesmos alvos da purga (a conta e os perfis, sem repetição) e a recusa sai com o mesmo status e
 * código que a purga daria. A recusa de verdade (o banco) fica em `tests/db/user-data-purge-preflight`.
 */
const ACCOUNT = '11111111-1111-4111-8111-111111111111'
const PROFILE = '22222222-2222-4222-8222-222222222222'
const adminHeaders = { 'x-auth-user-role': 'superadmin', 'x-auth-user-status': 'active' }
const path = (query = '') =>
  `http://localhost/members/admin/users/${ACCOUNT}/data/deletion-preflight${query}`

function app(refusal?: () => Error) {
  const calls: { userIds: string[]; accountId: string }[] = []
  const { app } = buildApp({
    requireAdmin: true,
    preflightUserDataPurge: new PreflightUserDataPurgeService({
      preflightForUser: async (input) => {
        calls.push(input)
        if (refusal) throw refusal()
      },
    }),
  })
  return { app, calls }
}

describe('conferência prévia da exclusão da conta (lote V3b)', () => {
  test('pode seguir: 200 { ready: true }, com a conta e os perfis válidos, sem repetição', async () => {
    const h = app()
    const res = await h.app.handle(
      new Request(path(`?profileIds=${PROFILE},nao-e-uuid,${ACCOUNT}`), { headers: adminHeaders }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ready: true })
    expect(h.calls).toEqual([{ userIds: [ACCOUNT, PROFILE], accountId: ACCOUNT }])
  })

  test('a recusa da purga sai igual: 409 ACCOUNT_REMOVAL_REQUIRED e 503 da fonte de recados', async () => {
    const canonical = app(() => new CanonicalAccountRemovalRequiredError())
    const refused = await canonical.app.handle(new Request(path(), { headers: adminHeaders }))
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { error: { code: string } }).error.code).toBe(
      'ACCOUNT_REMOVAL_REQUIRED',
    )
    expect(canonical.calls).toEqual([{ userIds: [ACCOUNT], accountId: ACCOUNT }])
    const paused = app(() => new ConversationSourceUnavailableError())
    const unavailable = await paused.app.handle(new Request(path(), { headers: adminHeaders }))
    expect(unavailable.status).toBe(503)
    expect(((await unavailable.json()) as { error: { code: string } }).error.code).toBe(
      'CONVERSATION_SOURCE_UNAVAILABLE',
    )
  })

  test('só a equipe administrativa: sem papel 401, cliente 403, e só GET', async () => {
    const h = app()
    expect((await h.app.handle(new Request(path()))).status).toBe(401)
    expect(
      (
        await h.app.handle(
          new Request(path(), {
            headers: { 'x-auth-user-role': 'customer', 'x-auth-user-status': 'active' },
          }),
        )
      ).status,
    ).toBe(403)
    const post = await h.app.handle(new Request(path(), { method: 'POST', headers: adminHeaders }))
    expect(post.status).toBe(404)
    expect(h.calls).toEqual([])
  })
})
