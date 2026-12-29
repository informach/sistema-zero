import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FamilyShowcaseRosterV2Request } from '@sistemazero/core/family-membership'
import type { HubSubjectSnapshot } from '@sistemazero/core/hub-moderation-delivery'
import { createLogger } from '@sistemazero/core/logging'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { AdultAuthorNames } from '../../src/application/adult-author-names'
import { FamilyShowcaseService } from '../../src/application/showcase/family-showcase.service'
import { readFamilyShowcase } from '../../src/infrastructure/persistence/drizzle/family-showcase.reader'
import { threads } from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyShowcaseRoutes } from '../../src/interfaces/http/routes/family-showcase.routes'
import {
  adultSubject,
  childSubject,
  familyRosterFrame,
  familyShowcaseHubFixture,
} from '../support/family-showcase-v2-fixture'

const base = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
let fixture: Awaited<ReturnType<typeof familyShowcaseHubFixture>>
const viewer = randomUUID(),
  actor = {
    userId: viewer,
    sessionId: randomUUID(),
    sessionExpiresAt: '2099-01-01T00:00:00.000Z',
  }
const ids: string[] = []
let rosterReads = 0
const service = () =>
  new FamilyShowcaseService({
    roster: {
      async read(request) {
        rosterReads++
        return familyRosterFrame(request, [adultSubject(viewer)])
      },
    },
    threads: {
      listFamilyShowcase: (context, limit, cursor) =>
        readFamilyShowcase(fixture.connection.db, context, limit, cursor),
    },
    adultNames: new AdultAuthorNames(),
    members: {
      async getPublicProfileIdentities() {
        return new Map()
      },
    },
  })
function scoped(
  _id: string,
  subjects: () => readonly HubSubjectSnapshot[],
  clock?: () => Date,
  afterNames?: () => void,
  onRequest?: (request: FamilyShowcaseRosterV2Request) => void,
) {
  return new FamilyShowcaseService({
    clock,
    roster: {
      async read(request) {
        onRequest?.(request)
        return familyRosterFrame(request, subjects())
      },
    },
    threads: {
      listFamilyShowcase: (context, limit, cursor) =>
        readFamilyShowcase(fixture.connection.db, context, limit, cursor),
    },
    adultNames: new AdultAuthorNames({
      async read() {
        afterNames?.()
        return new Map()
      },
    }),
    members: {
      async getPublicProfileIdentities() {
        return new Map()
      },
    },
  })
}
const actorOf = (id: string) => ({ ...actor, userId: id, sessionId: randomUUID() })
function httpRead(
  service: FamilyShowcaseService,
  current: Parameters<FamilyShowcaseService['execute']>[0],
  query: Record<string, string> = {},
) {
  const token = 'fam90-local-test-internal-token'
  const logger = createLogger({ level: 'error' })
  const app = new Elysia()
    .onError(({ code, error, set }) => {
      const failure = buildErrorResponse({ code, error, logger })
      set.status = failure.status
      return failure.body
    })
    .use(familyShowcaseRoutes({ service, internalToken: token }))
  return app.handle(
    new Request(`http://fixture/hub/showcase/family?${new URLSearchParams(query)}`, {
      headers: {
        'x-internal-token': token,
        'x-auth-user-id': current.userId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        [REGULAR_SESSION_HEADER]: current.sessionId,
        [SESSION_EXPIRATION_HEADER]: current.sessionExpiresAt,
      },
    }),
  )
}
async function rejection(work: Promise<unknown>) {
  try {
    await work
    return 'success'
  } catch (error) {
    return typeof error === 'object' && error !== null && 'code' in error
      ? error.code
      : 'unexpected'
  }
}

beforeAll(async () => {
  if (!base) return
  fixture = await familyShowcaseHubFixture(base)
  for (let i = 0; i < 49; i++) ids.push(await fixture.publish(adultSubject(viewer), 'adult'))
}, 30000)
afterAll(async () => {
  await fixture?.close()
}, 30000)

test.skipIf(!base)(
  'FAM90: a 49ª publicação é alcançável em páginas limitadas, com roster atual a cada ação',
  async () => {
    const reader = service()
    const first = await reader.execute(actor, { limit: 20 })
    expect(first.items).toHaveLength(20)
    expect(first.hasMore).toBe(true)
    const second = await reader.execute(actor, {
      limit: 20,
      after: JSON.stringify(first.nextCursor),
    })
    const third = await reader.execute(actor, {
      limit: 20,
      after: JSON.stringify(second.nextCursor),
    })
    expect([second.items.length, third.items.length]).toEqual([20, 9])
    expect(third.hasMore).toBe(false)
    expect(third.nextCursor).toBeNull()
    expect(
      new Set([...first.items, ...second.items, ...third.items].map((item) => item.playId)).size,
    ).toBe(49)
    expect(rosterReads).toBe(3)
  },
  10000,
)

test.skipIf(!base)(
  'FAM90: cem republicações de um jogo não escondem os outros antes do LIMIT',
  async () => {
    const id = ids[0]
    if (!id) throw new Error('Missing seed')
    const [source] = await fixture.connection.db
      .select({ playId: threads.playId })
      .from(threads)
      .where(eq(threads.id, id))
    if (!source?.playId) throw new Error('Missing play')
    for (let i = 0; i < 100; i++) {
      const duplicate = await fixture.publish(adultSubject(viewer), 'adult')
      await fixture.connection.db
        .update(threads)
        .set({ playId: source.playId })
        .where(eq(threads.id, duplicate))
    }
    const first = await service().execute(actor)
    expect(first.items).toHaveLength(48)
    expect(first.hasMore).toBe(true)
    const second = await service().execute(actor, { after: JSON.stringify(first.nextCursor) })
    expect(second.items).toHaveLength(1)
    expect(new Set([...first.items, ...second.items].map((item) => item.playId)).size).toBe(49)
  },
  15000,
)

test.skipIf(!base)(
  'FAM90: UTC6 e empate por UUID atravessam páginas sem arredondar nem repetir',
  async () => {
    const id = randomUUID(),
      subject = adultSubject(id),
      rows: string[] = []
    for (let i = 0; i < 5; i++) rows.push(await fixture.publish(subject, 'adult'))
    for (const [index, row] of rows.entries())
      await fixture.connection.sql`
    update hub.threads set created_at=${index < 2 ? `2026-12-05T01:00:00.12345${index + 1}Z` : '2026-12-05T01:00:00.123456Z'}::timestamptz where id=${row}`
    const reader = scoped(id, () => [subject]),
      current = actorOf(id)
    const expected = [...rows.slice(2)].sort().reverse().concat(rows.slice(0, 2).reverse())
    const actual: string[] = []
    let after: string | undefined
    for (let i = 0; i < 5; i++) {
      const page = await reader.execute(current, { limit: 1, ...(after ? { after } : {}) })
      const item = page.items[0]
      if (!item) throw new Error('Missing item')
      actual.push(item.threadId)
      if (i === 0) expect(page.nextCursor?.createdAt).toBe('2026-12-05T01:00:00.123456Z')
      after = page.nextCursor ? JSON.stringify(page.nextCursor) : undefined
    }
    expect(actual).toEqual(expected)
    expect(after).toBeUndefined()
  },
)

test.skipIf(!base)(
  'FAM90: cursor de outro viewer, malformado ou ampliado não concede acesso',
  async () => {
    const reader = service(),
      first = await reader.execute(actor, { limit: 1 })
    if (!first.nextCursor) throw new Error('Missing cursor')
    for (const query of [
      { limit: 49 },
      { after: 'no-json' },
      { after: JSON.stringify({ ...first.nextCursor, viewerId: randomUUID() }) },
      { after: JSON.stringify({ ...first.nextCursor, createdAt: '2026-12-05T00:00:00.000Z' }) },
      { after: JSON.stringify({ ...first.nextCursor, extra: true }) },
    ])
      await expect(reader.execute(actor, query)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
  },
)

test.skipIf(!base)(
  'FAM90: retirar P invalida continuação mesmo com âncora adulta própria; reload não reintroduz P',
  async () => {
    const id = randomUUID(),
      adult = adultSubject(id),
      child = childSubject(randomUUID(), randomUUID())
    let subjects = [adult, child]
    const older = await fixture.publish(adult, 'adult'),
      anchor = await fixture.publish(adult, 'adult'),
      privateGame = await fixture.publish(child)
    for (const [index, row] of [older, anchor, privateGame].entries())
      await fixture.connection.sql`
    update hub.threads set created_at=${`2026-12-05T03:00:0${index}.123456Z`}::timestamptz where id=${row}`
    const reader = scoped(id, () => subjects),
      current = actorOf(id),
      first = await reader.execute(current, { limit: 2 })
    expect(first.items.map((item) => item.threadId)).toEqual([privateGame, anchor])
    expect(first.nextCursor?.threadId).toBe(anchor)
    subjects = [adult]
    await expect(
      reader.execute(current, { limit: 2, after: JSON.stringify(first.nextCursor) }),
    ).rejects.toMatchObject({ code: 'FAMILY_SHOWCASE_CHANGED' })
    const conflict = await httpRead(reader, current, {
      limit: '2',
      after: JSON.stringify(first.nextCursor),
    })
    expect(conflict.status).toBe(409)
    expect(await conflict.json()).toEqual({
      error: { code: 'FAMILY_SHOWCASE_CHANGED', message: expect.any(String) },
    })
    const fresh = await reader.execute(current)
    expect(fresh.items.map((item) => item.threadId)).toEqual([anchor, older])
  },
)

test.skipIf(!base)(
  'FAM90: hash ignora ordem/nonce/clock e a janela original alcança nomes e próxima ação',
  async () => {
    const id = randomUUID(),
      subject = adultSubject(id),
      child = childSubject(randomUUID()),
      time = { now: Date.now() }
    await fixture.publish(subject, 'adult')
    await fixture.publish(subject, 'adult')
    let reverse = false
    const reader = scoped(id, () => (reverse ? [child, subject] : [subject, child]))
    const first = await reader.execute(actorOf(id), { limit: 1 })
    reverse = true
    expect(
      (await reader.execute(actorOf(id), { limit: 1, after: JSON.stringify(first.nextCursor) }))
        .items,
    ).toHaveLength(1)
    const expiring = { ...actorOf(id), sessionExpiresAt: new Date(time.now + 1500).toISOString() }
    const clock = () => new Date(time.now)
    let namesRead = 0
    const windows: FamilyShowcaseRosterV2Request['window'][] = []
    const originalAt = new Date(time.now).toISOString()
    const late = scoped(
      id,
      () => [subject],
      clock,
      () => {
        namesRead++
        time.now += 1501
      },
      (request) => windows.push(request.window),
    )
    const response = await httpRead(late, expiring, { limit: '1' })
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      error: { code: 'ACCESS_UNAVAILABLE', message: expect.any(String) },
    })
    expect(namesRead).toBe(1)
    expect(windows).toEqual([
      {
        checkedAt: originalAt,
        validUntil: expiring.sessionExpiresAt,
        sessionExpiresAt: expiring.sessionExpiresAt,
      },
    ])
    expect(
      await rejection(
        late.execute(expiring, { limit: 1, after: JSON.stringify(first.nextCursor) }),
      ),
    ).toBe('ACCESS_UNAVAILABLE')
  },
)
