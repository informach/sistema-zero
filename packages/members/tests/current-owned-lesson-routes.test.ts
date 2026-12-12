import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATION_LIMITS, creationStorageKey } from '@sistemazero/core/creations'
import { currentOwnedLessonPath } from '@sistemazero/core/creations/current-owned-lesson'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { CurrentOwnedLessonService } from '../src/application/creations/current-owned-lesson.service'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { currentOwnedLessonRoutes } from '../src/interfaces/http/routes/current-owned-lesson.routes'
import { InMemoryCreationsRepository } from './fakes/creations-in-memory'
import { buildApp } from './helpers'
import { currentOwnedLessonFixture } from './support/current-owned-lesson-fixture'

function fixture(options: Parameters<typeof currentOwnedLessonFixture>[0] = {}) {
  const f = currentOwnedLessonFixture(options),
    store = new InMemoryCreationsRepository(options.profile ? 'kids' : 'adult'),
    service = new CurrentOwnedLessonService({ ...f, store: () => store }),
    app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = mapped.status
        return mapped.body
      })
      .use(currentOwnedLessonRoutes({ internalToken: 'synthetic-fam115', service }))
      .get('/public', () => 'public')
  const send = (
    operation: Parameters<typeof currentOwnedLessonPath>[0],
    body: unknown,
    headers: Record<string, string> = {},
    query = '',
  ) =>
    app.handle(
      new Request(`http://members${currentOwnedLessonPath(operation)}${query}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'synthetic-fam115',
          'x-consumer-id': 'member-shell',
          ...headers,
        },
        body: JSON.stringify(body),
      }),
    )
  return { ...f, store, service, app, send }
}

test('regular owner preserves the historical profile namespace and creator through reserve, read and removal', async () => {
  const accountId = randomUUID(),
    profile = { id: randomUUID(), creatorAccountId: randomUUID() },
    f = fixture({ accountId, profile }),
    item = { tool: 'lesson-molda' as const, itemId: f.blockId }
  const reserved = await f.send(
    'reserve',
    f.command({
      ...item,
      name: 'Histórico preservado',
      kind: 'model',
      itemUpdatedAt: f.clock().toISOString(),
      bytes: 12,
      baseRevision: 0,
    }),
  )
  expect(reserved.status).toBe(200)
  const reply = await reserved.json()
  expect(reply.identity).toEqual({
    kind: 'learner_profile',
    profileId: profile.id,
    creatorAccountSnapshotId: profile.creatorAccountId,
  })
  expect(reply.receipt.authority).toMatchObject({
    actor: { userId: accountId, sessionId: f.actor.sessionId },
    subject: { kind: 'learner_profile', profileId: profile.id },
    sessionKind: 'regular_profile',
  })
  expect(reply.result.storageKey).toBe(
    creationStorageKey(profile.id, item.tool, item.itemId, 1, 'kids'),
  )
  const prepared = await f.send('confirm-prepare', f.command({ ...item, revision: 1 }))
  expect(prepared.status).toBe(200)
  expect((await prepared.json()).result.storageKey).toBe(reply.result.storageKey)
  expect((await f.send('confirm', f.command({ ...item, revision: 1 }))).status).toBe(200)
  const listed = await f.send('list', f.command({ tool: item.tool }))
  expect(listed.status).toBe(200)
  expect((await listed.json()).result.items).toHaveLength(1)
  const downloaded = await f.send('download', f.command(item))
  expect(downloaded.status).toBe(200)
  expect((await downloaded.json()).result.storageKey).toBe(reply.result.storageKey)
  const row = await f.store.get(profile.id, item.tool, item.itemId)
  expect(row?.accountId).toBe(profile.creatorAccountId)
  expect(await f.store.get(accountId, item.tool, item.itemId)).toBeNull()
  expect((await f.send('remove', f.command({ ...item, baseRevision: 1 }))).status).toBe(200)
  f.revoke()
  expect((await f.send('list', f.command({ tool: item.tool }))).status).toBe(403)
})
test('private adult facade uses the existing reserve/prepare/commit/list/delete shapes and keys', async () => {
  const f = fixture(),
    input = { tool: 'lesson-molda', itemId: f.blockId },
    reserve = await f.send(
      'reserve',
      f.command({
        ...input,
        name: 'Meu modelo',
        kind: 'model',
        itemUpdatedAt: f.clock().toISOString(),
        bytes: 12,
        baseRevision: 0,
      }),
    )
  expect(reserve.status).toBe(200)
  const prepared = await f.send('confirm-prepare', f.command({ ...input, revision: 1 }))
  expect(prepared.status).toBe(200)
  const confirmed = await f.send('confirm', f.command({ ...input, revision: 1 }))
  expect(confirmed.status).toBe(200)
  const replay = await f.send('confirm', f.command({ ...input, revision: 1 }))
  expect(replay.status).toBe(200)
  const list = await f.send('list', f.command({ tool: input.tool }))
  expect(list.status).toBe(200)
  expect(list.headers.get('cache-control')).toBe('private, no-store')
  expect((await f.send('download', f.command(input))).status).toBe(200)
  expect((await f.send('remove', f.command({ ...input, baseRevision: 1 }))).status).toBe(200)
  expect(
    (await f.app.handle(new Request('http://members/public'))).headers.get('cache-control'),
  ).toBeNull()
})
test('revocation of the ORIGINAL SID denies reads and effects; no legacy fallback', async () => {
  const f = fixture()
  f.revoke()
  for (const [operation, input] of [
    ['list', { tool: 'lesson-molda' }],
    [
      'reserve',
      {
        tool: 'lesson-molda',
        itemId: f.blockId,
        name: 'Own',
        kind: 'model',
        itemUpdatedAt: f.clock().toISOString(),
        bytes: 12,
      },
    ],
    ['confirm', { tool: 'lesson-molda', itemId: f.blockId, revision: 1 }],
  ] as const) {
    const response = await f.send(operation, f.command(input))
    expect(response.status).toBe(403)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(f.store.rows.size).toBe(0)
})
test('S2S rejects human headers, other consumer, query, aliases and a same-UUID Study actor', async () => {
  const f = fixture(),
    body = f.command({ tool: 'lesson-molda' })
  const headers: Record<string, string>[] = [
    { authorization: 'Bearer synthetic' },
    { 'x-auth-user-id': f.actor.accountId },
    { 'x-consumer-id': 'other' },
  ]
  for (const header of headers) expect((await f.send('list', body, header)).status).toBe(401)
  expect((await f.send('list', body, {}, '?audience=adult')).status).toBe(400)
  expect((await f.send('list', { ...body, privileged: true })).status).toBe(400)
  expect(
    (
      await f.send('list', {
        ...body,
        actor: {
          kind: 'learner_profile',
          actor: {
            userId: f.actor.accountId,
            profileId: f.actor.accountId,
            sessionId: f.actor.sessionId,
          },
          sessionExpiresAt: f.actor.sessionExpiresAt,
        },
      })
    ).status,
  ).toBe(400)
  expect(f.calls()).toBe(0)
})
test('old adult lesson JWT and Pinta seal routes cannot bypass the current private facade', async () => {
  const f = fixture(),
    env = buildApp({ internalToken: 'synthetic-legacy-closed' }),
    id = f.actor.accountId,
    headers = {
      'content-type': 'application/json',
      'x-internal-token': 'synthetic-legacy-closed',
      'x-auth-user-id': id,
      'x-auth-account-id': id,
      'x-auth-regular-session-id': f.actor.sessionId,
    },
    metadata = { name: 'Own', kind: 'model', itemUpdatedAt: f.clock().toISOString(), bytes: 12 }
  for (const tool of ['lesson-studio', 'lesson-molda', 'lesson-pinta']) {
    const path = `/members/creations/${tool}/${f.blockId}`
    for (const [method, url, body] of [
      ['GET', `/members/creations/${tool}?audience=adult`, undefined],
      ['POST', `${path}/upload?audience=adult`, metadata],
      ['POST', `${path}/commit?audience=adult`, { revision: 1 }],
      ['GET', `${path}/download?audience=adult`, undefined],
      ['DELETE', `${path}?audience=adult`, { baseRevision: 0 }],
    ] as const)
      expect(
        (
          await env.app.handle(
            new Request(`http://members${url}`, {
              method,
              headers,
              ...(body ? { body: JSON.stringify(body) } : {}),
            }),
          )
        ).status,
      ).toBe(403)
  }
  expect(
    (
      await env.app.handle(
        new Request(
          `http://members/members/creations/lesson-pinta/${f.blockId}/lesson-seal-prepare?audience=adult`,
          { method: 'POST', headers, body: JSON.stringify({ revision: 1 }) },
        ),
      )
    ).status,
  ).toBe(403)
  const internalHeaders = {
    'content-type': 'application/json',
    'x-internal-token': 'synthetic-legacy-closed',
  }
  expect(
    (
      await env.app.handle(
        new Request(
          `http://members/members/internal/creations/lesson-pinta/${f.blockId}/lesson-seal-commit`,
          {
            method: 'POST',
            headers: { ...internalHeaders, 'x-consumer-id': 'member-shell' },
            body: JSON.stringify({
              actor: { userId: id, accountId: id, privileged: true, subjectKind: 'adult_account' },
              proof: {
                sha256: 'a'.repeat(64),
                ticket: {
                  protocol: 'pinta-lesson-sealed-v1',
                  userId: id,
                  accountId: id,
                  blockId: f.blockId,
                  audience: 'adult',
                  revision: 1,
                  formatVersion: 8,
                  bytes: 12,
                  name: 'Own',
                  kind: 'model',
                  contentFingerprint: `v2:${'a'.repeat(64)}`,
                },
              },
            }),
          },
        ),
      )
    ).status,
  ).toBe(403)
  expect(env.creations.rows.size).toBe(0)
})
test('legacy regular adult cannot select Kids lesson data by omitting audience or setting kids; same UUID child stays valid', async () => {
  const f = fixture(),
    env = buildApp(),
    id = f.actor.accountId,
    tool = 'lesson-molda',
    itemId = f.blockId,
    at = f.clock(),
    input = {
      userId: id,
      accountId: id,
      tool,
      itemId,
      name: 'Child private',
      kind: 'model',
      itemUpdatedAt: at,
      bytes: 12,
      thumb: null,
      now: at,
      limits: CREATION_LIMITS,
    } as const
  await env.creations.reserveUpload(input)
  await env.creations.commit({
    userId: id,
    tool,
    itemId,
    revision: 1,
    storageRef: creationStorageKey(id, tool, itemId, 1),
    now: at,
    limits: CREATION_LIMITS,
  })
  await env.creations.reserveUpload({ ...input, name: 'Child pending' })
  const headers = {
    'content-type': 'application/json',
    'x-auth-user-id': id,
    'x-auth-regular-session-id': f.actor.sessionId,
  }
  for (const query of ['', '?audience=kids']) {
    for (const [method, path, body] of [
      ['GET', `/members/creations/${tool}`, undefined],
      ['GET', `/members/creations/${tool}/${itemId}/download`, undefined],
      ['POST', `/members/creations/${tool}/${itemId}/commit`, { revision: 2 }],
      ['DELETE', `/members/creations/${tool}/${itemId}`, { baseRevision: 1 }],
      ['POST', `/members/creations/lesson-pinta/${itemId}/lesson-seal-prepare`, { revision: 1 }],
    ] as const)
      expect(
        (
          await env.app.handle(
            new Request(`http://members${path}${query}`, {
              method,
              headers,
              ...(body ? { body: JSON.stringify(body) } : {}),
            }),
          )
        ).status,
      ).toBe(403)
  }
  expect((await env.creations.get(id, tool, itemId))?.revision).toBe(1)
  expect((await env.creations.get(id, tool, itemId))?.pending?.revision).toBe(2)
  const childHeaders = {
    'content-type': 'application/json',
    'x-auth-user-id': id,
    'x-auth-account-id': id,
  }
  expect(
    (
      await env.app.handle(
        new Request(`http://members/members/creations/${tool}?audience=kids`, {
          headers: childHeaders,
        }),
      )
    ).status,
  ).toBe(200)
  expect(
    (
      await env.app.handle(
        new Request(`http://members/members/creations/${tool}/${itemId}/download?audience=kids`, {
          headers: childHeaders,
        }),
      )
    ).status,
  ).toBe(200)
  expect(
    (
      await env.app.handle(
        new Request(`http://members/members/creations/${tool}/${itemId}/commit?audience=kids`, {
          method: 'POST',
          headers: childHeaders,
          body: JSON.stringify({ revision: 2 }),
        }),
      )
    ).status,
  ).toBe(200)
})
