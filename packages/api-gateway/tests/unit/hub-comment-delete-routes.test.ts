import { expect, test } from 'bun:test'
import realConfig from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const id = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'

test('Mesa da família, lote 5: o autor apaga a resposta pela borda, conta ativa e sem papel', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  const route = registry.resolve('DELETE', `/hub/comments/${id}`, 'v1')?.route
  expect(route).toMatchObject({
    id: 'hub-comment-delete',
    service: 'hub',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    rateLimit: { max: 60, by: 'principal' },
  })
  expect(route?.authorize?.roles).toBeUndefined()
  // O token interno do Hub vai igual ao da edição.
  const edit = registry.resolve('PATCH', `/hub/comments/${id}`, 'v1')?.route
  expect(edit?.id).toBe('hub-comment-edit')
  expect(route?.transforms).toEqual(edit?.transforms)
  // As vizinhas continuam onde estavam.
  for (const [method, path, routeId] of [
    ['DELETE', `/hub/comments/${id}/reactions/%F0%9F%91%8D`, 'hub-comment-react-remove'],
    ['POST', `/hub/comments/${id}/report`, 'hub-comment-report'],
    ['GET', `/hub/threads/${id}/comments`, 'hub-thread-comments'],
  ] as const)
    expect(registry.resolve(method, path, 'v1')?.route.id).toBe(routeId)
  // A thread não ganhou DELETE pela mesma porta.
  expect(registry.resolve('DELETE', `/hub/threads/${id}`, 'v1')).toBeUndefined()
})
