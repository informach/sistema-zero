/** PostgreSQL real; fonte Hub e lifecycle são fixtures explícitas. O probe Auth/Hub é separado. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { ApplyHubModerationDeliveryService } from '../../src/application/learning/apply-hub-moderation-delivery.service'
import {
  HubModerationDeliveryConflictError,
  HubModerationDeliveryUnavailableError,
} from '../../src/domain/learning/hub-moderation-delivery'
import { DrizzleHubModerationDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/hub-moderation-delivery.repository'
import { hubModerationDeliveryReceipts } from '../../src/infrastructure/persistence/drizzle/hub-moderation-delivery.schema'
import {
  accountDeletionFences,
  gamificationProfiles,
  learningConversationMessages,
  learningConversations,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { hubModerationDeliveryFixture as fixture } from '../fakes/hub-moderation-delivery-fixture'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'entrega de moderação: efeito e recibo na mesma TX',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const clock = () => new Date()
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      await activateEmptyConversationSourceFixture(database.connection.db, clock)
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })
    const repo = () => new DrizzleHubModerationDeliveryRepository(database.connection.db, clock)
    const failed = (promise: Promise<unknown>) =>
      promise.then(
        () => null,
        (error: unknown) => error,
      )

    test('duas tentativas dão um prêmio só; A cercado e adulto de UUID igual não recebem o efeito', async () => {
      const f = fixture(),
        db = database.connection.db,
        at = clock()
      await db.insert(accountDeletionFences).values({ accountId: f.origin, createdAt: at })
      await db.insert(gamificationProfiles).values({
        id: randomUUID(),
        userId: f.profileId,
        accountId: f.profileId,
        audience: 'adult',
        xp: 100,
        createdAt: at,
        updatedAt: at,
      })
      const receipts = await Promise.all([repo().apply(f.scope()), repo().apply(f.scope())])
      expect(receipts[0]).toEqual(receipts[1])
      expect(receipts[0]?.state).toBe('applied')
      const profiles = await db
        .select()
        .from(gamificationProfiles)
        .where(eq(gamificationProfiles.userId, f.profileId))
      expect(profiles.find((row) => row.audience === 'adult')?.xp).toBe(100)
      expect(profiles.find((row) => row.audience === 'kids')).toMatchObject({
        accountId: f.origin,
        xp: 5,
      })
      expect(await db.select().from(xpEvents).where(eq(xpEvents.userId, f.profileId))).toHaveLength(
        1,
      )
      expect(
        await failed(repo().accepted({ ...f.request, payloadHash: 'f'.repeat(64) })),
      ).toBeInstanceOf(HubModerationDeliveryConflictError)
    })
    test('mudança de geração dá destinação terminal sem prêmio; replay independe de Auth e Hub disponíveis', async () => {
      const f = fixture(false, true),
        accepted = await repo().apply(f.scope())
      expect(accepted.state).toBe('ignored_subject_ended')
      expect(
        await database.connection.db
          .select()
          .from(xpEvents)
          .where(eq(xpEvents.userId, f.profileId)),
      ).toHaveLength(0)
      let upstreamCalls = 0
      const service = new ApplyHubModerationDeliveryService({
        repository: repo(),
        clock,
        source: {
          read: async () => {
            upstreamCalls++
            throw new Error('Hub down')
          },
        },
        lifecycle: {
          read: async () => {
            upstreamCalls++
            throw new Error('Auth down')
          },
        },
      })
      expect(await service.execute(f.request)).toEqual(accepted)
      expect(upstreamCalls).toBe(0)
      expect(JSON.stringify(accepted)).not.toContain('Reveja')
    })
    test('recado é nativo, do autor certo e uma única vez', async () => {
      const f = fixture(true),
        accepted = await repo().apply(f.scope())
      expect(await repo().apply(f.scope())).toEqual(accepted)
      const rows = await database.connection.db
        .select()
        .from(learningConversations)
        .where(eq(learningConversations.subjectId, f.profileId))
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        subjectKind: 'learner_profile',
        creatorAccountSnapshotId: f.origin,
        contextType: 'mural_publication',
        contextRef: f.source.effect.contentId,
        lastMessageSequence: 1,
      })
      const messages = await database.connection.db
        .select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.id, f.request.deliveryId))
      expect(messages).toHaveLength(1)
      expect(messages[0]).toMatchObject({
        authorRole: 'teacher',
        authorId: f.source.moderatorId,
        body: 'Reveja a apresentação do seu jogo.',
      })
      const [receipt] = await database.connection.db
        .select()
        .from(hubModerationDeliveryReceipts)
        .where(eq(hubModerationDeliveryReceipts.deliveryId, f.request.deliveryId))
      expect(JSON.stringify(receipt)).not.toContain('Reveja')
    })
    test('falha ao gravar o recibo reverte recado e conversa; erro SQL privado é sanitizado', async () => {
      const f = fixture(true),
        db = database.connection.db
      await db.execute(
        sql`create function members.qa_mod_receipt_failure() returns trigger language plpgsql as $$ begin raise exception 'private-qa-receipt-failure'; end $$`,
      )
      await db.execute(
        sql`create trigger qa_mod_receipt_failure before insert on members.hub_moderation_delivery_receipts for each row execute function members.qa_mod_receipt_failure()`,
      )
      try {
        const error = await failed(repo().apply(f.scope()))
        expect(error).toBeInstanceOf(HubModerationDeliveryUnavailableError)
        expect(JSON.stringify(error)).not.toContain('private-qa-receipt-failure')
        expect(
          await db
            .select()
            .from(learningConversations)
            .where(eq(learningConversations.subjectId, f.profileId)),
        ).toHaveLength(0)
        expect(await repo().accepted(f.request)).toBe(null)
      } finally {
        await db.execute(
          sql`drop trigger qa_mod_receipt_failure on members.hub_moderation_delivery_receipts`,
        )
        await db.execute(sql`drop function members.qa_mod_receipt_failure()`)
      }
    })
  },
)
