import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { showcasePublicationFact } from '@sistemazero/core/hub-showcase-delivery'
import { and, eq, sql } from 'drizzle-orm'
import {
  AcceptedShowcasePublicationScope,
  ShowcasePublicationDeliveryConflictError,
} from '../../src/domain/learning/showcase-publication-delivery'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import {
  canonicalLearnerProfiles,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleShowcasePublicationRepository } from '../../src/infrastructure/persistence/drizzle/showcase-publication-delivery.repository'
import { showcasePublicationReceipts } from '../../src/infrastructure/persistence/drizzle/showcase-publication-delivery.schema'
import { showcasePublicationFixture } from '../support/showcase-publication-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

describe.skipIf(!accessRightsDatabaseUrl)(
  'fato de publicaÃ§Ã£o: origem institucional, atomicidade e reenvio no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      await publishKidsSeedForTest(database.connection.db)
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    const db = () => database.connection.db
    async function prepared() {
      const f = showcasePublicationFixture()
      await db()
        .insert(canonicalLearnerProfiles)
        .values({
          profileId: f.identity.profileId,
          creatorAccountSnapshotId: null,
          ...institutionalProfileProvenance(f.identity, f.birth),
          createdAt: f.clock(),
        })
      return { ...f, repo: new DrizzleShowcasePublicationRepository(db()) }
    }
    test('duas entregas simultÃ¢neas registram um marco no perfil, sem conta substituta', async () => {
      const f = await prepared()
      const results = await Promise.all([f.repo.apply(f.scope()), f.repo.apply(f.scope())])
      expect(results.map((r) => r.state).join(',')).toBe('applied,applied')
      const rows = await db()
        .select()
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.userId, f.identity.profileId),
            eq(xpEvents.sourceType, 'course_showcased'),
          ),
        )
      expect(rows.length).toBe(1)
      expect(rows[0]?.audience).toBe('kids')
      const receipts = await db()
        .select()
        .from(showcasePublicationReceipts)
        .where(eq(showcasePublicationReceipts.threadId, f.fact.threadId))
      expect(receipts.length).toBe(1)
      expect(receipts[0]?.creatorAccountSnapshotId).toBeNull()
      expect(receipts[0]?.institutionOriginSha256).toBe(
        institutionalProfileProvenance(f.identity, f.birth).institutionOriginSha256,
      )
    })
    test('reusar o id publicado com outro curso nÃ£o muda nem repete o fato', async () => {
      const f = await prepared()
      await f.repo.apply(f.scope())
      const { factHash: _hash, ...body } = f.fact
      const changed = showcasePublicationFact({ ...body, courseId: randomUUID() })
      const scope = AcceptedShowcasePublicationScope.capture(
        changed,
        f.lifecycle,
        f.clock().getTime(),
        f.clock,
      )
      await expect(f.repo.apply(scope)).rejects.toBeInstanceOf(
        ShowcasePublicationDeliveryConflictError,
      )
    })
    test('sem admissÃ£o local ou com prazo vencido a notificaÃ§Ã£o nÃ£o fabrica perfil nem premia', async () => {
      const f = showcasePublicationFixture(),
        repo = new DrizzleShowcasePublicationRepository(db())
      await expect(repo.apply(f.scope())).rejects.toBeInstanceOf(Error)
      expect(
        (
          await db()
            .select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, f.identity.profileId))
        ).length,
      ).toBe(0)
      const scope = f.scope()
      f.advance(2000)
      await expect(repo.apply(scope)).rejects.toBeInstanceOf(Error)
      expect(
        (await db().select().from(xpEvents).where(eq(xpEvents.userId, f.identity.profileId)))
          .length,
      ).toBe(0)
    })
    test('falha ao gravar recibo reverte tambÃ©m o marco e deixa a entrega repetÃ­vel', async () => {
      const f = await prepared()
      await db().execute(
        sql`create function members.qa_showcase_receipt_failure() returns trigger language plpgsql as $$ begin raise exception 'qa-showcase-atomic-rollback'; end $$`,
      )
      await db().execute(
        sql`create trigger qa_showcase_receipt_failure before insert on members.showcase_publication_receipts for each row execute function members.qa_showcase_receipt_failure()`,
      )
      try {
        await expect(f.repo.apply(f.scope())).rejects.toBeInstanceOf(Error)
        expect(
          (await db().select().from(xpEvents).where(eq(xpEvents.userId, f.identity.profileId)))
            .length,
        ).toBe(0)
        expect(
          (
            await db()
              .select()
              .from(showcasePublicationReceipts)
              .where(eq(showcasePublicationReceipts.threadId, f.fact.threadId))
          ).length,
        ).toBe(0)
      } finally {
        await db().execute(
          sql`drop trigger qa_showcase_receipt_failure on members.showcase_publication_receipts`,
        )
        await db().execute(sql`drop function members.qa_showcase_receipt_failure()`)
      }
      expect((await f.repo.apply(f.scope())).state).toBe('applied')
    })
  },
)
