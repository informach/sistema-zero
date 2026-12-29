/** Revisão independente: apenas claim SQL; não executa remoção no R2. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationPartStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import {
  learningCreations,
  learningStudioSealedObjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('revisão: parte numerada ainda referenciada', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  test('claim não autoriza retirar parte Studio {hash,rev} presente no manifesto vivo', async () => {
    const db = database.connection.db,
      now = new Date('2027-02-03T12:00:00.000Z'),
      accountId = randomUUID(),
      hash = 'a'.repeat(64),
      subject = { kind: 'adult_account' as const, accountId }
    const objectKey = canonicalCreationObjectKey(
      subject,
      creationPartStorageKey(accountId, 'studio', 'obra', hash, 1, 'adult'),
    )
    await insertCreationSubjectGenerationFixture(db, {
      identity: subject,
      authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
      acceptedAt: now,
    })
    await db.insert(learningStudioSealedObjects).values({
      id: randomUUID(),
      subjectKind: 'adult_account',
      userId: accountId,
      accountId,
      audience: 'adult',
      itemId: 'obra',
      objectKey,
      notBefore: new Date(now.getTime() - 1000),
    })
    await db.insert(learningCreations).values({
      id: randomUUID(),
      subjectKind: 'adult_account',
      userId: accountId,
      accountId,
      audience: 'adult',
      tool: 'studio',
      itemId: 'obra',
      name: 'Referência numerada QA',
      kind: 'game',
      revision: 2,
      formatVersion: 1,
      bytes: 1,
      storageRef: canonicalCreationObjectKey(
        subject,
        `creations/adult/${accountId}/studio/obra/2.json.gz`,
      ),
      parts: [{ hash, bytes: 1, rev: 1 }],
      itemUpdatedAt: now,
      createdAt: now,
      syncedAt: now,
    })
    const result = await new DrizzleCanonicalCreationRetirementRepository(db, () => now).claim(
      now,
      new Date(now.getTime() - 600_000),
    )
    expect(result === null).toBe(true)
  })
})
