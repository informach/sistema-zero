import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleNativeOwnGamificationRepository } from '../../src/infrastructure/persistence/drizzle/native-own-gamification.repository'
import { DrizzleUsageTimeRepository } from '../../src/infrastructure/persistence/drizzle/usage-time.repository'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

test.skipIf(!accessRightsDatabaseUrl)(
  'Primeiro batimento vincula a criação ao perfil confirmado antes de gerar histórico',
  async () => {
    const local = await openAccessRightsDatabase()
    try {
      const { db, sql } = local.connection
      const clock = () => new Date()
      const accountId = randomUUID(),
        userId = randomUUID(),
        familyId = randomUUID()
      const contexto = (profileId = userId, authCreatedAtUTC6 = '2026-01-01T00:00:00.000000Z') =>
        learningCreationContextFixture({
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId: accountId,
          authorizerAccountId: accountId,
          financialOriginAccountId: null,
          familyId,
          clock,
          authCreatedAtUTC6,
        })
      const me = new DrizzleNativeOwnGamificationRepository(db, clock, {
        observeTools() {},
        observeRecordedCourse() {},
      })
      const beat = (id: string, firstClock: () => Promise<ReturnType<typeof contexto>>) =>
        new DrizzleUsageTimeRepository(db, clock).beat({
          userId: id,
          accountId,
          now: clock(),
          action: 'beat',
          tabId: randomUUID(),
          firstClock,
        })
      await expect(
        new DrizzleUsageTimeRepository(db).beat({
          userId,
          accountId,
          now: clock(),
          action: 'beat',
          tabId: randomUUID(),
        }),
      ).rejects.toThrow()
      await expect(beat(userId, async () => contexto(randomUUID()))).rejects.toThrow()
      expect(
        await sql`select 1 from members.usage_time_clocks where user_id=${userId}`,
      ).toHaveLength(0)
      await Promise.all([
        beat(userId, async () => contexto()),
        beat(userId, async () => contexto()),
      ])
      expect(
        await sql`select 1 from members.creation_subject_generations where subject_id=${userId} and creator_account_snapshot_id=${accountId}`,
      ).toHaveLength(1)
      expect(
        await sql`select 1 from members.subject_domain_origins where subject_id=${userId} and domain='usage_time'`,
      ).toHaveLength(1)
      expect(
        await beat(userId, async () => {
          throw Error('Não deve consultar o Auth para cada batimento')
        }),
      ).toBeGreaterThanOrEqual(0)
      expect(await me.me(contexto())).toBeDefined()
      await expect(me.me(contexto(userId, '2026-01-02T00:00:00.000000Z'))).rejects.toThrow()
      const outro = randomUUID()
      await sql`insert into members.usage_time_days(user_id,account_id,day,seconds,updated_at) values(${outro},${randomUUID()},current_date,43,now())`
      await expect(beat(outro, async () => contexto(outro))).rejects.toThrow()
      expect(
        await sql`select 1 from members.creation_subject_generations where subject_id=${outro}`,
      ).toHaveLength(0)
      expect(
        await sql`select 1 from members.usage_time_clocks where user_id=${outro}`,
      ).toHaveLength(0)
    } finally {
      await local.close()
    }
  },
  60000,
)
