import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalFamilyShowcaseRosterV2,
  type FamilyShowcaseRosterV2Request,
  FamilyShowcaseRosterV2Schema,
} from '@sistemazero/core/family-membership'
import type { HubSubjectSnapshot } from '@sistemazero/core/hub-moderation-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  channels,
  generalContentSubjects,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
/** Dublê de protocolo explícito; não afirma autoridade Auth. */
export function familyRosterFrame(
  request: FamilyShowcaseRosterV2Request,
  subjects: readonly HubSubjectSnapshot[],
) {
  const payload = {
    source: 'auth-family-showcase-roster-v2' as const,
    request,
    decision: { state: 'resolved' as const, subjects },
    checkedAt: request.window.checkedAt,
    validUntil: request.window.validUntil,
  }
  return FamilyShowcaseRosterV2Schema.parse({
    ...payload,
    snapshotHash: sha256Hex(canonicalFamilyShowcaseRosterV2(payload)),
  })
}
export const adultSubject = (id: string): HubSubjectSnapshot => ({
  subjectKind: 'adult_account',
  subjectId: id,
  creatorAccountSnapshotId: id,
  subjectCreatedAt: null,
})
export const childSubject = (id: string, creator = id): HubSubjectSnapshot => ({
  subjectKind: 'learner_profile',
  subjectId: id,
  creatorAccountSnapshotId: creator,
  subjectCreatedAt: '2026-01-01T00:00:00.123456Z',
})

/** Banco Hub real; as identidades deste helper são somente fixtures explicitamente fornecidas. */
export async function familyShowcaseHubFixture(baseUrl: string) {
  const url = new URL(baseUrl)
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    throw new Error('Banco deve ser local.')
  url.pathname = '/postgres'
  const admin = postgres(url.toString(), { max: 1, onnotice: () => {} }),
    name = `family_hub_${randomUUID().replaceAll('-', '')}`
  await admin.unsafe(`create database "${name}"`)
  url.pathname = `/${name}`
  const connection = createDbConnection(url.toString(), { max: 5 })
  try {
    await migrate(connection.db, {
      migrationsFolder: path.resolve(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  } catch (error) {
    await connection.close()
    await admin.unsafe(`drop database "${name}"`)
    await admin.end()
    throw error
  }
  async function publish(
    subject: HubSubjectSnapshot,
    audience: 'kids' | 'adult' = 'kids',
    bind = true,
  ) {
    const now = new Date(),
      spaceId = randomUUID(),
      channelId = randomUUID(),
      id = randomUUID(),
      db = connection.db
    await db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Fixture Mural',
      audience,
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Fixture Mural',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(threads).values({
      id,
      channelId,
      authorId: subject.subjectId,
      authorAccountId: subject.creatorAccountSnapshotId,
      title: 'Jogo de prova',
      slug: id,
      body: '',
      status: 'visible',
      isShowcase: true,
      playId: randomUUID(),
      createdAt: now,
      lastActivityAt: now,
    })
    if (bind)
      await db.insert(generalContentSubjects).values({
        targetKind: 'thread',
        targetId: id,
        ...subject,
        subjectHash: sha256Hex(canonicalJson(subject)),
        acceptedAt: now,
      })
    return id
  }
  return {
    connection,
    publish,
    async close() {
      await connection.close()
      await admin.unsafe(`drop database "${name}"`)
      await admin.end({ timeout: 2 })
    },
  }
}
