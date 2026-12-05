/** Real Members SQL and migration upgrade; original Auth facts are explicit synthetic fixtures. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  InstitutionalLearnerStorageIdentitySchema,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { lockCanonicalLearnerProfile } from '../../src/infrastructure/persistence/drizzle/canonical-learner-profile'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import {
  withLearningStorageRead,
  withLearningStorageWrite,
} from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { canonicalLearnerProfiles } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2026-12-05T13:00:00Z'),
  birth = '2026-12-05T12:00:00.123456Z'
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!accessRightsDatabaseUrl)('origem canônica escolar, sem conta substituta', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const legacyId = randomUUID(),
    legacyCreator = randomUUID()
  beforeAll(async () => {
    database = await openAccessRightsDatabase(accessRightsDatabaseUrl, async (connection) => {
      await connection.sql`insert into members.canonical_learner_profiles(profile_id, creator_account_snapshot_id, created_at)
        values (${legacyId},${legacyCreator},${new Date(base).toISOString()})`
    })
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })
  const db = () => database.connection.db
  const identity = () =>
    InstitutionalLearnerStorageIdentitySchema.parse({
      kind: 'learner_profile',
      profileId: randomUUID(),
      creatorAccountSnapshotId: null,
      provenance: {
        kind: 'institution',
        institutionId: randomUUID(),
        registrationId: randomUUID(),
      },
    })
  const register = (value: ReturnType<typeof identity>, at = birth) =>
    db().transaction((tx) =>
      lockCanonicalLearnerProfile(tx, { ...value, authCreatedAtUTC6: at }, new Date(base)),
    )
  test('upgrade conserva o criador antigo e não classifica sua origem como escolar', async () => {
    const [row] = await db()
      .select()
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, legacyId))
    expect(row?.creatorAccountSnapshotId).toBe(legacyCreator)
    expect(row?.institutionOriginSha256).toBeNull()
    expect(row?.originInstitutionId).toBeNull()
    expect(await failure(register({ ...identity(), profileId: legacyId }))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
  })
  test('a mesma origem é repetível; outra matrícula ou geração não assume o registro', async () => {
    const value = identity()
    await register(value)
    await register(value)
    const [row] = await db()
      .select()
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, value.profileId))
    const expected = institutionalProfileProvenance(value, birth)
    expect(row).toMatchObject({
      creatorAccountSnapshotId: null,
      originInstitutionId: expected.originInstitutionId,
      originRegistrationId: expected.originRegistrationId,
      institutionOriginSha256: expected.institutionOriginSha256,
    })
    const [stored] = await database.connection
      .sql`select to_char(origin_auth_created_at at time zone 'UTC',
      'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth from members.canonical_learner_profiles where profile_id=${value.profileId}`
    expect(stored?.birth).toBe(birth)
    expect(
      await failure(
        register({ ...value, provenance: { ...value.provenance, registrationId: randomUUID() } }),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(await failure(register(value, '2026-12-05T12:00:00.123457Z'))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    await db()
      .update(canonicalLearnerProfiles)
      .set({ deletedAt: new Date(base) })
      .where(eq(canonicalLearnerProfiles.profileId, value.profileId))
    expect(await failure(register(value))).toBeInstanceOf(LearnerProfileConflictError)
  })
  test('o banco recusa origem incompleta, conta misturada e fingerprint forjada', async () => {
    const value = identity(),
      origin = institutionalProfileProvenance(value, birth)
    for (const row of [
      { profileId: randomUUID(), creatorAccountSnapshotId: null, createdAt: new Date(base) },
      {
        profileId: randomUUID(),
        creatorAccountSnapshotId: randomUUID(),
        ...origin,
        createdAt: new Date(base),
      },
      {
        profileId: randomUUID(),
        creatorAccountSnapshotId: null,
        ...origin,
        institutionOriginSha256: 'a'.repeat(64),
        createdAt: new Date(base),
      },
    ])
      expect(await failure(db().insert(canonicalLearnerProfiles).values(row))).not.toBeNull()
  })
  test('o contexto compartilhado conserva origem e geração institucional ao ler e escrever', async () => {
    const value = identity(),
      userId = randomUUID(),
      sessionId = randomUUID()
    // Transport fixture for a claimed profile; SQL below is real. No assertion of Auth custody.
    const context = LearningStorageContextSchema.parse({
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor: { userId, sessionId, profileId: value.profileId },
        verifiedActor: {
          kind: 'learner',
          actorId: userId,
          sessionId,
          effectiveProfileId: value.profileId,
          familyId: randomUUID(),
          supportCaseId: null,
          authorizationVersion: 1,
        },
        identity: value,
        authCreatedAtUTC6: birth,
        authorizationVersion: 1,
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      },
    })
    const clock = () => new Date(base)
    await withLearningStorageWrite(db(), context, clock, async (_tx, accepted) => {
      expect(accepted).toEqual(value)
    })
    await withLearningStorageRead(db(), context, clock, async (_tx, accepted) => {
      expect(accepted).toEqual(value)
    })
    if (context.kind !== 'learner_profile') throw new Error('Expected learner fixture')
    for (const scope of [
      { ...context.scope, authCreatedAtUTC6: '2026-12-05T12:00:00.123457Z' },
      {
        ...context.scope,
        identity: { ...value, provenance: { ...value.provenance, registrationId: randomUUID() } },
      },
    ]) {
      let touched = false
      expect(
        await failure(
          withLearningStorageRead(db(), { ...context, scope }, clock, async () => {
            touched = true
          }),
        ),
      ).toBeInstanceOf(LearnerProfileConflictError)
      expect(touched).toBe(false)
    }
    expect(
      LearningStorageContextSchema.safeParse({
        ...context,
        scope: { ...context.scope, authCreatedAtUTC6: undefined },
      }).success,
    ).toBe(false)
  })
})
