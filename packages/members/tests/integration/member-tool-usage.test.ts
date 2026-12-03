import { expect, test } from 'bun:test'
import { SubjectToolUsageSchema } from '@sistemazero/core/learning-identity/tool-usage'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import type { AdminLearningInspectionRequest } from '../../src/domain/learning/admin-learning-inspection'
import { buildApp } from '../helpers'

const id = '10000000-0000-4000-8000-000000000001',
  operator = '10000000-0000-4000-8000-000000000002',
  sid = '10000000-0000-4000-8000-000000000003'
const headers = {
  'x-internal-token': 'usage-internal-test',
  'x-auth-user-id': operator,
  'x-auth-user-role': 'admin',
  'x-auth-user-status': 'active',
  [REGULAR_SESSION_HEADER]: sid,
  [SESSION_EXPIRATION_HEADER]: '2027-01-01T00:00:00.000Z',
}
function fixture() {
  const calls: AdminLearningInspectionRequest[] = []
  const { app } = buildApp({
    internalToken: headers['x-internal-token'],
    requireAdmin: true,
    getMemberToolUsage: {
      execute: async (request) => {
        calls.push(request)
        return SubjectToolUsageSchema.parse({
          subject: request.subject,
          pensa: null,
          pinta: { drawings: 2, deliveries: 1, lastActivityAt: null },
          estudio: null,
          molda: null,
          clube: null,
          mural: null,
          states: {
            pensa: 'classification_pending',
            pinta: 'known',
            estudio: 'classification_pending',
            molda: 'classification_pending',
            clube: 'unavailable',
            mural: 'unavailable',
          },
        })
      },
    },
  })
  const get = (path: string, changes: Record<string, string> = {}) =>
    app.handle(new Request(`http://members.test${path}`, { headers: { ...headers, ...changes } }))
  return { calls, get }
}
test('a rota produtiva seleciona conta e perfil de UUID igual sem coorte financeira', async () => {
  const f = fixture()
  for (const kind of ['adult_account', 'learner_profile']) {
    const response = await f.get(`/members/admin/learners/${kind}/${id}/tool-usage`)
    expect(response.status).toBe(200)
    expect(SubjectToolUsageSchema.safeParse(await response.json()).success).toBe(true)
  }
  expect(f.calls.map((call) => call.subject)).toEqual([
    { kind: 'adult_account', accountId: id },
    { kind: 'learner_profile', profileId: id },
  ])
  expect(
    f.calls.every((call) => call.actor.userId === operator && call.actor.sessionId === sid),
  ).toBe(true)
})
test('consulta financeira antiga e selector por profileIds não são fallback', async () => {
  const f = fixture()
  expect((await f.get(`/members/admin/members/${id}/tool-usage?profileIds=${sid}`)).status).toBe(
    404,
  )
  expect(
    (await f.get(`/members/admin/learners/learner_profile/${id}/tool-usage?profileIds=${sid}`))
      .status,
  ).toBe(400)
  expect(f.calls).toHaveLength(0)
})
test('Study, área parental e impersonação não substituem a sessão administrativa própria', async () => {
  const f = fixture(),
    path = `/members/admin/learners/learner_profile/${id}/tool-usage`
  const cases: Record<string, string>[] = [
    { 'x-auth-account-id': operator },
    { 'x-auth-kids-context': 'parent' },
    { 'x-auth-impersonator-id': sid },
    { 'x-auth-user-role': 'customer' },
  ]
  for (const changes of cases)
    expect((await f.get(path, changes)).status).toBe(403)
  expect(f.calls).toHaveLength(0)
})
test('token, SID e namespace inválidos são recusados antes do serviço', async () => {
  const f = fixture(),
    path = `/members/admin/learners/learner_profile/${id}/tool-usage`
  expect((await f.get(path, { 'x-internal-token': 'wrong' })).status).toBe(401)
  expect((await f.get(path, { [REGULAR_SESSION_HEADER]: '' })).status).toBe(401)
  expect((await f.get(path, { [SESSION_EXPIRATION_HEADER]: '' })).status).toBe(401)
  const malformed = await f.get(`/members/admin/learners/unknown/${id}/tool-usage`)
  expect(malformed.status >= 400).toBe(true)
  expect(f.calls).toHaveLength(0)
})
