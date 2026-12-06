import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { eq, sql } from 'drizzle-orm'
import { JourneyReviewApplySchema } from '../../src/domain/gamification/journey-history-review'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { DrizzleNativeOwnGamificationRepository } from '../../src/infrastructure/persistence/drizzle/native-own-gamification.repository'
import { DrizzleNativeOwnPersonaRepository } from '../../src/infrastructure/persistence/drizzle/native-own-persona.repository'
import {
  coinEvents,
  gamificationProfiles,
  subjectDomainOrigins,
  subjectDomainReviewReceipts,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { journeyHistoryReviewFixture } from '../support/journey-history-review-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

describe.skipIf(!accessRightsDatabaseUrl)(
  'revisão explícita da Jornada histórica, PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      await publishKidsSeedForTest(database.connection.db)
    }, 60000)
    afterAll(async () => {
      await database?.close()
    }, 20000)
    async function setup() {
      const f = journeyHistoryReviewFixture()
      const db = database.connection.db
      await db.insert(gamificationProfiles).values({
        id: randomUUID(),
        userId: f.id,
        accountId: f.id,
        audience: 'adult',
        xp: 10,
        coinBalance: 7,
        createdAt: f.clock(),
        updatedAt: f.clock(),
      })
      await db.insert(xpEvents).values({
        id: randomUUID(),
        userId: f.id,
        audience: 'adult',
        sourceType: 'lesson_complete',
        sourceId: randomUUID(),
        amount: 10,
        createdAt: f.clock(),
      })
      await db.insert(coinEvents).values({
        id: randomUUID(),
        userId: f.id,
        audience: 'adult',
        sourceType: 'lesson_complete',
        sourceId: randomUUID(),
        amount: 7,
        balanceAfter: 7,
        createdAt: f.clock(),
      })
      const repository = new DrizzleJourneyHistoryReviewRepository(db, f.clock)
      const creation = () =>
        learningCreationContextFixture({
          kind: 'adult_account',
          accountId: f.id,
          role: 'customer',
          clock: f.clock,
          authCreatedAtUTC6: f.birth,
        })
      const gamification = new DrizzleNativeOwnGamificationRepository(db, f.clock, {
        observeTools() {},
        observeRecordedCourse() {},
      })
      const preview = await repository.preview(f.context(), f.selection)
      const command = JourneyReviewApplySchema.parse({
        ...f.selection,
        confirmPreservedHistory: true,
        expectedSnapshots: preview.expectedSnapshots,
      })
      return { f, db, repository, creation, gamification, preview, command }
    }
    test('histórico recusado passa após revisão, sem reescrever XP/moedas; replay é imutável', async () => {
      const s = await setup()
      await expect(s.gamification.me(s.creation())).rejects.toThrow()
      const before = canonicalJson(s.preview.snapshots)
      const applied = await s.repository.apply(s.f.context(), s.command)
      expect(applied.state).toBe('applied')
      expect(applied.receipts.length).toBe(2)
      expect(
        canonicalJson((await s.repository.preview(s.f.context(), s.f.selection)).snapshots),
      ).toBe(before)
      const me = await s.gamification.me(s.creation())
      expect(me.xp).toBe(10)
      expect(me.coins.balance).toBe(7)
      const replay = await s.repository.apply(s.f.context(), s.command)
      expect(replay.state).toBe('replayed')
      expect(replay.receipts).toEqual(applied.receipts)
    })
    test('a revisão da Jornada não adota o domínio persona', async () => {
      const s = await setup()
      await s.repository.apply(s.f.context(), s.command)
      await expect(
        new DrizzleNativeOwnPersonaRepository(s.db, s.f.clock).avatar(s.creation()),
      ).rejects.toThrow()
    })
    test('mudança de snapshot exige nova conferência e não deixa recibos ou âncora', async () => {
      const s = await setup()
      await s.db
        .update(gamificationProfiles)
        .set({ xp: 11 })
        .where(eq(gamificationProfiles.userId, s.f.id))
      await expect(s.repository.apply(s.f.context(), s.command)).rejects.toThrow()
      expect(
        (
          await s.db
            .select()
            .from(subjectDomainReviewReceipts)
            .where(eq(subjectDomainReviewReceipts.subjectId, s.f.id))
        ).length,
      ).toBe(0)
      const rows = await s.db.execute<{ n: number }>(
        sql`select count(*)::integer as n from members.creation_subject_generations where subject_id=${s.f.id}::uuid`,
      )
      expect(rows[0]!.n).toBe(0)
    })
    test('prazo vencido recusa tudo antes de gravar', async () => {
      const s = await setup()
      const context = s.f.context()
      s.f.advance(2001)
      await expect(s.repository.apply(context, s.command)).rejects.toThrow()
      expect(
        (
          await s.db
            .select()
            .from(subjectDomainOrigins)
            .where(eq(subjectDomainOrigins.subjectId, s.f.id))
        ).length,
      ).toBe(0)
    })
    test('nonce repetido com outra captura não altera a revisão aceita', async () => {
      const s = await setup()
      const applied = await s.repository.apply(s.f.context(), s.command)
      const changed = structuredClone(s.command)
      changed.expectedSnapshots[0]!.snapshotHash = '0'.repeat(64)
      await expect(s.repository.apply(s.f.context(), changed)).rejects.toThrow()
      expect((await s.repository.apply(s.f.context(), s.command)).receipts).toEqual(
        applied.receipts,
      )
    })
  },
)
