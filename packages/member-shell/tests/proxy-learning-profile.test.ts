/** Actual Next request/response overrides; authentication is outside this public pass-through case. */
import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'

mock.module('server-only', () => ({}))
const { createMemberProxy } = await import('../src/server/proxy')
const proxy = createMemberProxy({
  cookies: { accessCookie: 'selection-at', refreshCookie: 'selection-rt' },
  protectedPrefixes: [],
  isRootProtected: false,
  learningProfileSelection: true,
})

test('a page selects only through its own URL and forwards normalized intent to the render', async () => {
  const profileId = randomUUID(),
    response = await proxy(
      new NextRequest(`https://family.test/aprender?perfilDeEstudo=${profileId}`, {
        headers: { 'x-learning-profile-id': randomUUID() },
      }),
    )
  expect(response.status).toBe(200)
  expect(response.headers.get('x-middleware-request-x-learning-profile-id')).toBe(profileId)
  const noSelection = await proxy(
    new NextRequest('https://family.test/aprender', {
      headers: { 'x-learning-profile-id': profileId },
    }),
  )
  expect(noSelection.headers.get('x-middleware-request-x-learning-profile-id')).toBeNull()
  expect(noSelection.headers.get('x-middleware-override-headers')).not.toBeNull()
})

test('API document intent is preserved and contradictory or duplicated selections fail before routing', async () => {
  const profileId = randomUUID(),
    api = await proxy(
      new NextRequest('https://family.test/api/cursos', {
        headers: { 'x-learning-profile-id': profileId },
      }),
    )
  expect(api.headers.get('x-middleware-request-x-learning-profile-id')).toBe(profileId)
  for (const url of [
    '/aprender?perfilDeEstudo=invalid',
    `/aprender?perfilDeEstudo=${profileId}&perfilDeEstudo=${profileId}`,
    `/api/cursos?perfilDeEstudo=${randomUUID()}`,
  ]) {
    const response = await proxy(
      new NextRequest(`https://family.test${url}`, {
        headers: { 'x-learning-profile-id': profileId },
      }),
    )
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: { code: 'INVALID_LEARNING_PROFILE' } })
  }
})
