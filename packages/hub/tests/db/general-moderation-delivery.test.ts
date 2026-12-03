/** Ledger e HTTP reais; aceites sem sessão aqui são fixtures SQL, não prova de autoridade Auth. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalHubModerationDeliverySource,
  HubModerationDeliveryReceiptSchema,
} from '@sistemazero/core/hub-moderation-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { DeliverGeneralModerationService } from '../../src/application/moderation/deliver-general-moderation.service'
import { HubGeneralStorageUnavailableError } from '../../src/domain/identity/hub-general-context'
import { DrizzleGeneralModerationDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/general-moderation-delivery.repository'
import {
  generalModerationDecisions as decisions,
  generalModerationOutbox as outbox,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { generalModerationDeliveryRoutes } from '../../src/interfaces/http/routes/general-moderation-delivery.routes'
import { openHubDatabase } from '../support/hub-database'

const databaseUrl = process.env.HUB_GENERAL_TEST_DATABASE_URL
describe.skipIf(!databaseUrl)('outbox de moderação por aceite e sujeito', () => {
  let database: Awaited<ReturnType<typeof openHubDatabase>>
  const now = new Date('2027-02-03T12:00:00.000Z'),
    clock = () => now
  beforeAll(async () => {
    if (!databaseUrl) throw new Error('Database required')
    database = await openHubDatabase(databaseUrl)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  const repo = () => new DrizzleGeneralModerationDeliveryRepository(database.connection.db, clock)
  const failure = (promise: Promise<unknown>) =>
    promise.then(
      () => null,
      (error: unknown) => error,
    )
  async function seed() {
    const decisionId = randomUUID(),
      deliveryId = randomUUID(),
      contentId = randomUUID(),
      subject = {
        subjectKind: 'learner_profile' as const,
        subjectId: randomUUID(),
        creatorAccountSnapshotId: randomUUID(),
        subjectCreatedAt: '2020-01-01T00:00:00.123456Z',
      },
      effect = {
        kind: 'community_contribution' as const,
        subject,
        contentId,
        channelId: randomUUID(),
        transitionId: decisionId,
        contribution: 'thread' as const,
      },
      payloadHash = sha256Hex(canonicalJson(effect))
    await database.connection.db.insert(decisions).values({
      id: decisionId,
      moderatorId: randomUUID(),
      targetType: 'thread',
      targetId: contentId,
      expectedVersion: 1,
      action: 'approve',
      subject,
      legacyState: 'known',
      commandHash: 'a'.repeat(64),
      result: {
        legacyState: 'known',
        operationId: decisionId,
        targetType: 'thread',
        targetId: contentId,
        status: 'visible',
        version: 2,
      },
      createdAt: new Date(now.getTime() - 1000),
    })
    await database.connection.db.insert(outbox).values({
      id: deliveryId,
      decisionId,
      decisionAction: 'approve',
      subject,
      payload: effect,
      payloadHash,
      nextAttemptAt: now,
    })
    return {
      request: { purpose: 'hub_moderation_delivery_v1' as const, deliveryId, payloadHash },
      subject,
    }
  }
  test('claim concorrente é exclusivo; fonte privada conserva origem e geração depois do ACK', async () => {
    const f = await seed(),
      claims = await Promise.all([repo().claim(now), repo().claim(now)]),
      claim = claims.find(Boolean)
    expect(claims.filter(Boolean)).toHaveLength(1)
    if (!claim) throw new Error('Claim missing')
    expect(claim.sourceHash).toBe(sha256Hex(canonicalHubModerationDeliverySource(claim)))
    const purpose = await repo().purpose(f.request)
    expect(purpose.effect.subject).toEqual(f.subject)
    const receipt = HubModerationDeliveryReceiptSchema.parse({
      purpose: 'hub_moderation_delivery_receipt_v1',
      request: f.request,
      sourceHash: purpose.sourceHash,
      decisionId: purpose.decisionId,
      subject: f.subject,
      state: 'applied',
      completedAt: now.toISOString(),
    })
    await repo().acknowledge(receipt, now)
    await repo().acknowledge(receipt, now)
    expect((await repo().purpose(f.request)).sourceHash).toBe(purpose.sourceHash)
    expect(await repo().claim(now)).toBe(null)
    expect(
      await failure(
        repo().acknowledge(
          {
            ...receipt,
            subject: { ...f.subject, subjectCreatedAt: '2020-01-01T00:00:00.123457Z' },
          },
          now,
        ),
      ),
    ).toBeInstanceOf(HubGeneralStorageUnavailableError)
  })
  test('payload adulterado e hash de outro pedido não provam a intenção aceita', async () => {
    const f = await seed()
    expect(
      await failure(repo().purpose({ ...f.request, payloadHash: 'f'.repeat(64) })),
    ).toBeInstanceOf(HubGeneralStorageUnavailableError)
    const [row] = await database.connection.db
      .select()
      .from(outbox)
      .where(eq(outbox.id, f.request.deliveryId))
    if (!row) throw new Error('Outbox missing')
    await database.connection.db
      .update(outbox)
      .set({ payload: { ...row.payload, contentId: randomUUID() } })
      .where(eq(outbox.id, row.id))
    const error = await failure(repo().purpose(f.request))
    expect(error).toBeInstanceOf(HubGeneralStorageUnavailableError)
    expect(JSON.stringify(error)).not.toContain('query')
    // Retira só a fixture corrompida, para o próximo caso não consumir esse erro intencional.
    await database.connection.db.delete(outbox).where(eq(outbox.id, row.id))
  })
  test('fonte HTTP não aceita identidade de usuário; ACK perdido mantém retry sem declarar entregue', async () => {
    const f = await seed(),
      app = new Elysia().use(
        generalModerationDeliveryRoutes({ repository: repo(), internalToken: 'test-private' }),
      )
    const send = (headers: Record<string, string>) =>
      app.handle(
        new Request('http://hub.test/hub/internal/moderation-deliveries/purpose', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify(f.request),
        }),
      )
    expect(
      (
        await send({
          'x-internal-token': 'test-private',
          'x-consumer-id': 'members',
          'x-auth-user-id': randomUUID(),
        })
      ).status,
    ).not.toBe(200)
    const source = await send({ 'x-internal-token': 'test-private', 'x-consumer-id': 'members' })
    expect(source.status).toBe(200)
    expect(source.headers.get('cache-control')).toBe('private, no-store')
    expect(
      await failure(
        new DeliverGeneralModerationService(
          repo(),
          {
            apply: async () => {
              throw new Error('Lost response')
            },
          },
          clock,
        ).execute(),
      ),
    ).toBeInstanceOf(Error)
    const [pending] = await database.connection.db
      .select()
      .from(outbox)
      .where(eq(outbox.id, f.request.deliveryId))
    expect(pending?.deliveredAt).toBe(null)
    expect(pending?.attempts).toBe(1)
  })
  test('um registro inválido conserva retry e não bloqueia as próximas entregas válidas', async () => {
    const bad = await seed(),
      good = await seed(),
      db = database.connection.db
    const [row] = await db.select().from(outbox).where(eq(outbox.id, bad.request.deliveryId))
    if (!row) throw new Error('Outbox missing')
    await db
      .update(outbox)
      .set({
        payload: { ...row.payload, contentId: randomUUID() },
        nextAttemptAt: new Date(now.getTime() - 1000),
      })
      .where(eq(outbox.id, row.id))
    expect(await failure(repo().claim(now))).toBeInstanceOf(HubGeneralStorageUnavailableError)
    const next = await repo().claim(now)
    expect(next?.request.deliveryId).toBe(good.request.deliveryId)
    const [retained] = await db.select().from(outbox).where(eq(outbox.id, row.id))
    expect(retained?.deliveredAt).toBe(null)
    expect(retained?.attempts).toBe(1)
    expect((retained?.nextAttemptAt.getTime() ?? 0) > now.getTime()).toBe(true)
  })
})
