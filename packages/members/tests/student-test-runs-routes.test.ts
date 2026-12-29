import { expect, test } from 'bun:test'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import type { StudentTestRunView } from '@sistemazero/core/studio/student-test-runs'
import { Elysia } from 'elysia'
import { studentTestRunsRoutes } from '../src/interfaces/http/routes/student-test-runs.routes'

test('o resultado dos testes é gravado e lido só para o perfil da sessão', async () => {
  const saved: Array<{ subject: unknown; run: unknown }> = []
  const runs = {
    async save(subject: unknown, run: unknown) {
      saved.push({ subject, run })
    },
    async failing(): Promise<StudentTestRunView[]> {
      return []
    },
    async latest(): Promise<StudentTestRunView | null> {
      return null
    },
  }
  const app = new Elysia().use(
    studentTestRunsRoutes({ runs, clock: () => new Date(), internalToken: 'interno' }),
  )
  const profileId = crypto.randomUUID()
  const headers = {
    'x-internal-token': 'interno',
    'x-auth-kids-context': 'student',
    'x-auth-user-id': profileId,
    'x-auth-account-id': crypto.randomUUID(),
    'x-auth-kids-session-id': crypto.randomUUID(),
    [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60_000).toISOString(),
    'content-type': 'application/json',
  }
  const put = (body: unknown) =>
    app.handle(
      new Request('http://localhost/members/studio/student-test-runs', {
        method: 'PUT',
        headers,
        body: JSON.stringify(body),
      }),
    )
  const ok = await put({
    projectId: 'p1',
    projectName: 'Pulo duplo',
    total: 4,
    passed: 2,
    firstFailed: 'Teto baixo',
  })
  expect(ok.status).toBe(200)
  expect(saved[0]?.subject).toMatchObject({ kind: 'learner_profile', actor: { profileId } })
  expect(
    (await put({ projectId: 'p1', projectName: 'x', total: 2, passed: 3, firstFailed: null }))
      .status,
  ).not.toBe(200)
  expect(
    (await put({ projectId: 'p1', projectName: 'x', total: 2, passed: 1, firstFailed: null }))
      .status,
  ).not.toBe(200)
  const lido = await app.handle(
    new Request('http://localhost/members/studio/student-test-runs/projects/p1', { headers }),
  )
  expect(await lido.json()).toEqual({ run: null })
  const semToken = await app.handle(
    new Request('http://localhost/members/studio/student-test-runs/failing', {
      headers: { ...headers, 'x-internal-token': 'outro' },
    }),
  )
  expect(semToken.status).not.toBe(200)
})
