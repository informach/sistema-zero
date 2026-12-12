import { expect, test } from 'bun:test'
import { PublishedCourseCatalogSchema } from '@sistemazero/core/course/published-catalog'
import { buildApp } from '../helpers'

test('a descrição publicada conserva o gate interno e exige uma conta autenticada', async () => {
  const token = 'published-catalog-test-token'
  const { app } = buildApp({ internalToken: token })
  const path = 'http://localhost/members/catalog/metadata?audience=adult'
  expect((await app.handle(new Request(path))).status).toBe(401)
  expect(
    (await app.handle(new Request(path, { headers: { 'x-internal-token': token } }))).status,
  ).toBe(401)
  const accountId = crypto.randomUUID()
  const response = await app.handle(
    new Request(path, {
      headers: {
        'x-internal-token': token,
        'x-auth-user-id': accountId,
        'x-auth-account-id': accountId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
      },
    }),
  )
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(PublishedCourseCatalogSchema.safeParse(await response.json()).success).toBe(true)
  const child = await app.handle(
    new Request('http://localhost/members/catalog/metadata', {
      headers: {
        'x-internal-token': token,
        'x-auth-user-id': crypto.randomUUID(),
        'x-auth-account-id': accountId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
      },
    }),
  )
  expect(child.status).toBe(403)
})
