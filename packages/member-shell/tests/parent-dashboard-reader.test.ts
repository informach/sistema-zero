import { expect, mock, test } from 'bun:test'
import { parentDashboardFixture } from '../../core/tests/fixtures/parent-dashboard'
import type { ParentReportFailure } from '../src/lib/parent-report-source'

mock.module('server-only', () => ({}))
const { createParentDashboardReader } = await import('../src/server/parent-dashboard')
const profileId = '33333333-3333-4333-8333-333333333333'
const view = parentDashboardFixture(profileId)

test('SSR consulta Gateway readonly por request e valida o mesmo alvo sem cache global', async () => {
  const paths: string[] = []
  let body: unknown = view
  const read = createParentDashboardReader({
    gatewayFetchReadonly: async (path) => {
      paths.push(path)
      return { status: 200, body }
    },
  })
  expect(await read(profileId)).toEqual({ kind: 'ok', value: view })
  body = { ...view, profileId: '44444444-4444-4444-8444-444444444444' }
  expect(await read(profileId)).toEqual({ kind: 'unavailable' })
  expect(paths).toEqual([
    `/members/parents/children/${profileId}/dashboard`,
    `/members/parents/children/${profileId}/dashboard`,
  ])
  expect(await read('invalid')).toEqual({ kind: 'not_found' })
  expect(paths).toHaveLength(2)
})
test('SSR conserva falhas distintas da fonte reautorizada, nunca inventa relatório vazio', async () => {
  const scenarios: readonly { status: number; code: string; expected: ParentReportFailure }[] = [
    { status: 401, code: 'UNAUTHORIZED', expected: 'unauthorized' },
    { status: 403, code: 'FORBIDDEN', expected: 'forbidden' },
    { status: 404, code: 'CONTENT_NOT_FOUND', expected: 'not_found' },
    { status: 404, code: 'NOT_FOUND', expected: 'unavailable' },
    { status: 409, code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED', expected: 'pending' },
    { status: 503, code: 'PARENT_AUTHORITY_UNAVAILABLE', expected: 'unavailable' },
  ]
  for (const item of scenarios) {
    const read = createParentDashboardReader({
      gatewayFetchReadonly: async () => ({
        status: item.status,
        body: { error: { code: item.code } },
      }),
    })
    expect(await read(profileId)).toEqual({ kind: item.expected })
  }
})
test('SSR respeita cancelamento e não entrega leitura atrasada', async () => {
  const controller = new AbortController(),
    ready = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  const read = createParentDashboardReader({
    gatewayFetchReadonly: async () => {
      ready.resolve()
      await release.promise
      return { status: 200, body: view }
    },
  })
  const pending = read(profileId, controller.signal).then(
    () => null,
    (cause) => cause,
  )
  await ready.promise
  controller.abort()
  release.resolve()
  expect(await pending).toBeInstanceOf(Error)
})
