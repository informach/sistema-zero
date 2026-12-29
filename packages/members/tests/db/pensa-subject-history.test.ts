import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import {
  type PensaHistoryItem,
  type PensaHistoryKey,
  pensaHistoryKeyText,
  pensaHistoryPageHash,
} from '../../src/domain/pensa/pensa-history'
import {
  readPensaHistoryKeys,
  readPensaHistorySource,
} from '../../src/infrastructure/persistence/drizzle/pensa-history-source'
import {
  aiUsageDaily,
  aiUsageReservations,
  pensaDeletionJobs,
  pensaExecutionEvents,
  pensaProjects,
  pensaProviderUsage,
  privateNarrations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'Pensa — captura física independente no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    test('pagina duas cabeças de UUID físico igual, órfãos e dependências sem adotar namespace ou conta financeira', async () => {
      const db = database.connection.db,
        shared = randomUUID(),
        origin = randomUUID(),
        at = new Date(),
        first = randomUUID(),
        second = randomUUID(),
        gone = randomUUID(),
        eventId = randomUUID(),
        cleanupId = randomUUID(),
        voiceId = 'f'.repeat(64),
        reservationId = randomUUID()
      await db.insert(pensaProjects).values([
        {
          id: first,
          userId: shared,
          accountId: shared,
          audience: 'adult',
          kind: 'game',
          name: 'Adulto físico',
          createdAt: at,
          updatedAt: at,
        },
        {
          id: second,
          userId: shared,
          accountId: origin,
          audience: 'kids',
          kind: 'game',
          name: 'Perfil físico',
          createdAt: at,
          updatedAt: at,
        },
      ])
      await db.insert(pensaExecutionEvents).values({
        id: eventId,
        projectId: null,
        projectKey: gone,
        requestId: randomUUID(),
        requestHash: 'a'.repeat(64),
        profileId: shared,
        accountId: origin,
        kind: 'fixture_orphan',
        data: { privateText: 'Não sair na captura' },
        createdAt: at,
      })
      await db.insert(pensaDeletionJobs).values({
        id: cleanupId,
        profileId: shared,
        accountId: origin,
        prefixes: ['referência física opaca'],
        notBefore: at,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(privateNarrations).values({
        id: voiceId,
        projectId: null,
        profileId: shared,
        accountId: origin,
        chars: 10,
        status: 'ready',
        leaseId: randomUUID(),
        leaseUntil: at,
        createdAt: at,
      })
      await db.insert(aiUsageReservations).values([
        {
          id: reservationId,
          projectId: null,
          profileId: shared,
          accountId: origin,
          feature: 'pensa-help',
          day: '2026-12-03',
          status: 'committed',
          expiresAt: at,
          createdAt: at,
          updatedAt: at,
        },
        {
          id: randomUUID(),
          projectId: null,
          profileId: shared,
          accountId: origin,
          feature: 'studio-chat',
          day: '2026-12-03',
          status: 'committed',
          expiresAt: at,
          createdAt: at,
          updatedAt: at,
        },
      ])
      await db.insert(aiUsageDaily).values([
        { accountId: origin, day: '2026-12-03', feature: 'pensa-help', used: 2, updatedAt: at },
        { accountId: origin, day: '2026-12-03', feature: 'studio-chat', used: 9, updatedAt: at },
      ])
      await db
        .insert(pensaProviderUsage)
        .values({ accountId: origin, day: '2026-12-03', calls: 1, updatedAt: at })
      const all = await readPensaHistorySource(db, { after: null, limit: 200 })
      expect(all.nextCursor).toBeNull()
      expect(all.items).toHaveLength(8)
      expect(
        all.items
          .filter((item) => item.key.source === 'projects')
          .map((item) => item.projectId)
          .sort(),
      ).toEqual([first, second].sort())
      expect(all.items.find((item) => item.key.source === 'events')).toMatchObject({
        projectId: gone,
        projectPresent: false,
        relation: 'project',
      })
      expect(all.items.find((item) => item.key.source === 'narrations')).toMatchObject({
        projectId: null,
        projectPresent: null,
        relation: 'shared_unresolved',
      })
      expect(all.items.filter((item) => item.relation === 'financial_reference')).toHaveLength(3)
      expect(JSON.stringify(all)).not.toContain('Não sair na captura')
      expect(JSON.stringify(all)).not.toContain('subjectKind')
      const paged: PensaHistoryItem[] = []
      let after: PensaHistoryKey | null = null
      for (let page = 0; page < 10; page++) {
        const result = await readPensaHistorySource(db, { after, limit: 2 })
        pensaHistoryPageHash(result.items)
        paged.push(...result.items)
        if (!result.nextCursor) break
        after = result.nextCursor
      }
      expect(paged.map((item) => pensaHistoryKeyText(item.key))).toEqual(
        all.items.map((item) => pensaHistoryKeyText(item.key)),
      )
      expect(
        await readPensaHistoryKeys(
          db,
          all.items.map((item) => item.key),
        ),
      ).toEqual(all.items)
      const event = all.items.find((item) => item.key.source === 'events')
      if (!event) throw new Error('Evento não capturado')
      await db.delete(pensaExecutionEvents).where(eq(pensaExecutionEvents.id, eventId))
      expect(await readPensaHistoryKeys(db, [event.key])).toEqual([])
    })
    test('SHA cobre coluna inteira e microssegundo PostgreSQL, sem serializar Date truncada', async () => {
      const db = database.connection.db,
        id = randomUUID(),
        person = randomUUID(),
        gone = randomUUID()
      await db.execute(sql`insert into members.pensa_execution_events(id,project_key,request_id,request_hash,profile_id,account_id,kind,data,created_at)
      values(${id}::uuid,${gone}::uuid,${randomUUID()}::uuid,${'a'.repeat(64)},${person}::uuid,${person}::uuid,'fixture_micro','{"all":"original"}'::jsonb,'2026-12-03T00:00:00.000001Z'::timestamptz)`)
      const key = { source: 'events', parts: [id] }
      const first = (await readPensaHistorySource(db, { after: null, limit: 200 })).items.find(
        (item) => item.key.source === key.source && item.key.parts[0] === id,
      )
      if (!first) throw new Error('Evento não capturado')
      await db.execute(
        sql`update members.pensa_execution_events set created_at='2026-12-03T00:00:00.000002Z'::timestamptz where id=${id}::uuid`,
      )
      const [second] = await readPensaHistoryKeys(db, [first.key])
      expect(second?.rowSha256).not.toBe(first.rowSha256)
      await db.execute(
        sql`update members.pensa_execution_events set data='{"all":"alterado"}'::jsonb where id=${id}::uuid`,
      )
      const [third] = await readPensaHistoryKeys(db, [first.key])
      expect(third?.rowSha256).not.toBe(second?.rowSha256)
    })
  },
)
