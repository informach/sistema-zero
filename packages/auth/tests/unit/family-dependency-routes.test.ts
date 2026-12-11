import { expect, test } from 'bun:test'
import {
  FAMILY_DEPENDENCY_FACTS_PATH,
  FamilyDependencyFactsRequestSchema,
  FamilyDependencyFactsSchema,
} from '@sistemazero/core/family-continuity'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyDependencyFactsRoutes } from '../../src/interfaces/http/routes/family-dependency-facts.routes'

const token = 'dependency-protocol-test-only'
const profileId = '11111111-1111-4111-8111-111111111111'
const body = {
  purpose: 'family_dependency_facts_v1',
  profileIds: [profileId],
  window: { checkedAt: '2026-12-10T12:00:00.000Z', validUntil: '2026-12-10T12:00:02.000Z' },
}

function fixture(configured = true) {
  let calls = 0
  const logger = createLogger({ level: 'error' })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger })
      set.status = result.status
      return result.body
    })
    .use(
      familyDependencyFactsRoutes({
        internalToken: configured ? token : undefined,
        reader: {
          async read(input) {
            calls++
            const request = FamilyDependencyFactsRequestSchema.parse(input)
            return {
              source: 'auth-family-dependency-facts-v1',
              request,
              records: [{ state: 'unknown', profileId }],
              checkedAt: request.window.checkedAt,
              validUntil: request.window.validUntil,
            }
          },
        },
      }),
    )
  const post = (headers: Record<string, string>) =>
    server.handle(
      new Request(`http://auth.test${FAMILY_DEPENDENCY_FACTS_PATH}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    )
  return { post, calls: () => calls }
}

test('o Members lê fatos privados sem identidade humana e com resposta não armazenável', async () => {
  const f = fixture()
  const response = await f.post({ 'x-internal-token': token, 'x-consumer-id': 'members' })
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(FamilyDependencyFactsSchema.parse(await response.json()).records).toEqual([
    { state: 'unknown', profileId },
  ])
  expect(f.calls()).toBe(1)
})

test('token, consumidor e ausência de identidade humana são exigidos antes da consulta', async () => {
  const f = fixture()
  const valid = { 'x-internal-token': token, 'x-consumer-id': 'members' }
  for (const headers of [
    {},
    { ...valid, 'x-internal-token': 'wrong' },
    { ...valid, 'x-consumer-id': 'member-shell' },
    { ...valid, authorization: 'Bearer test-only' },
    { ...valid, 'x-auth-user-id': profileId },
    { ...valid, 'x-auth-kids-context': 'student' },
  ])
    expect((await f.post(headers)).status).toBe(401)
  expect(f.calls()).toBe(0)
})

test('configuração ausente não herda o bypass de desenvolvimento das rotas genéricas', async () => {
  const f = fixture(false)
  expect((await f.post({ 'x-internal-token': token, 'x-consumer-id': 'members' })).status).toBe(401)
  expect(f.calls()).toBe(0)
})
