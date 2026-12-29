import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityDemoNoticeRecipientSchema,
  type ActivityDemoNoticeRequest,
} from '@sistemazero/core/activity-demo-notice'
import { eq, sql } from 'drizzle-orm'
import { DrizzleActivityDemoNoticeRecipientReader } from '../../src/infrastructure/persistence/drizzle/activity-demo-notice-recipient.reader'
import {
  accountDeletionPreparations,
  userDeletionReceipts,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activityDemoNoticeRecipientRoutes } from '../../src/interfaces/http/routes/activity-demo-notice-recipient.routes'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'

const url = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
let fixture: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
const request = (accountId: string): ActivityDemoNoticeRequest => ({
  purpose: 'demo_retention_notice_v1',
  operationId: randomUUID(),
  accountId,
  demoId: randomUUID(),
  coverageEndedAt: '2025-01-01T00:00:00.000Z',
  retentionEligibleAt: '2026-01-01T00:00:00.000Z',
})
const token = 'synthetic-demo-notice-internal-token'
const post = (body: unknown, key: string | null = token) =>
  new Request('http://auth/auth/internal/activity-demo-retention-recipient', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(key ? { 'x-internal-token': key } : {}) },
    body: JSON.stringify(body),
  })

describe.skipIf(!url)('adult demo notice: real Auth SQL + native private HTTP route', () => {
  beforeAll(async () => {
    if (!url) throw new Error('URL ausente')
    fixture = await familyShowcaseAuthFixture(url)
  }, 30000)
  afterAll(async () => {
    await fixture?.close()
  })

  test('returns only the exact active owner, original request, UTC6 and bounded window', async () => {
    const owner = await fixture.account(),
      other = await fixture.account()
    await fixture.connection.db.execute(
      sql`update ${users} set created_at = '2026-01-01T00:00:00.123456Z'::timestamptz where id = ${owner.id}`,
    )
    const command = request(owner.id)
    const service = new DrizzleActivityDemoNoticeRecipientReader(fixture.connection.db)
    const app = activityDemoNoticeRecipientRoutes({ reader: service, internalToken: token })
    const response = await app.handle(post(command))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const result = ActivityDemoNoticeRecipientSchema.parse(await response.json())
    expect(result.request).toEqual(command)
    expect(result.state).toBe('resolved')
    if (result.state !== 'resolved') throw new Error('Current recipient was not resolved')
    expect(result.accountCreatedAt).toBe('2026-01-01T00:00:00.123456Z')
    expect(result.userVersion).toBe(0)
    expect(result.recipient.email).toBe(owner.email)
    expect(JSON.stringify(result)).not.toContain(other.email)
    expect(Date.parse(result.validUntil) - Date.parse(result.checkedAt)).toBe(2000)
    expect(Object.keys(result.recipient).sort()).toEqual(['email', 'name'])
  })

  test('never falls back to another family/account for a missing owner', async () => {
    await fixture.account()
    const command = request(randomUUID())
    const result = await new DrizzleActivityDemoNoticeRecipientReader(fixture.connection.db).read(
      command,
    )
    expect(result).toEqual({ state: 'denied', request: command })
    expect(JSON.stringify(result)).not.toContain('email')
  })

  test('blocked owner, durable deletion preparation and final receipt each deny recipient', async () => {
    const blocked = await fixture.account(),
      preparing = await fixture.account(),
      removed = await fixture.account()
    const db = fixture.connection.db
    await db.update(users).set({ status: 'blocked' }).where(eq(users.id, blocked.id))
    await db.insert(accountDeletionPreparations).values({ userId: preparing.id, profileIds: [] })
    await db.insert(userDeletionReceipts).values({ userId: removed.id, profileIds: [] })
    const reader = new DrizzleActivityDemoNoticeRecipientReader(db)
    for (const account of [blocked, preparing, removed]) {
      const command = request(account.id)
      expect(await reader.read(command)).toEqual({ state: 'denied', request: command })
    }
  })

  test('private route refuses absent token and additional fields without executing reader', async () => {
    let reads = 0
    const app = activityDemoNoticeRecipientRoutes({
      reader: {
        read: async (command) => {
          reads++
          return { state: 'denied', request: command }
        },
      },
      internalToken: token,
    })
    const command = request(randomUUID())
    expect((await app.handle(post(command, null))).ok).toBe(false)
    expect(
      (await app.handle(post({ ...command, recipient: 'untrusted@example.invalid' }))).status,
    ).toBe(400)
    expect((await app.handle(post({ ...command, purpose: 'another_purpose' }))).status).toBe(400)
    expect(reads).toBe(0)
  })

  test('native SQL lock consumes the original budget and discloses no query or recipient', async () => {
    const owner = await fixture.account()
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = fixture.connection.db.transaction(async (tx) => {
      await tx.execute(sql`lock table ${users} in access exclusive mode`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    try {
      const app = activityDemoNoticeRecipientRoutes({
        reader: new DrizzleActivityDemoNoticeRecipientReader(fixture.connection.db),
        internalToken: token,
      })
      const response = await app.handle(post(request(owner.id)))
      expect(response.status).toBe(503)
      expect(await response.json()).toEqual({
        error: { code: 'DEMO_NOTICE_RECIPIENT_UNAVAILABLE', message: 'Destinatário indisponível.' },
      })
    } finally {
      release.resolve()
      await holder
    }
    expect(
      (
        await new DrizzleActivityDemoNoticeRecipientReader(fixture.connection.db).read(
          request(owner.id),
        )
      ).state,
    ).toBe('resolved')
  }, 10000)
})
