/** Real Members SQL and migration upgrade; original Auth facts are explicit synthetic fixtures. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AccountSessionLearningStorageContextSchema,
  InstitutionalLearnerStorageIdentitySchema,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { MoradaHouseService } from '../../src/application/room/morada-house.service'
import { defaultAvatarConfig } from '../../src/domain/avatar/avatar-config'
import { CreationHistoryUnavailableError } from '../../src/domain/creations/creation-history'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { SchoolLearningContext } from '../../src/domain/learning/school-learning-context'
import { defaultRoomState } from '../../src/domain/room/room-catalog'
import { DrizzleAvatarRepository } from '../../src/infrastructure/persistence/drizzle/avatar.repository'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import { lockCanonicalLearnerProfile } from '../../src/infrastructure/persistence/drizzle/canonical-learner-profile'
import { qualifyCreationSubjectGeneration } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation'
import { readCreationSubjectGenerationOn } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation-sql'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import {
  bindLearningLessonSubject,
  readLearningLessonSubject,
} from '../../src/infrastructure/persistence/drizzle/learning-lesson-subject'
import { DrizzleLearningSavedCourseRepository } from '../../src/infrastructure/persistence/drizzle/learning-saved-course.repository'
import {
  withLearningStorageRead,
  withLearningStorageWrite,
} from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { assertLessonCreationSource } from '../../src/infrastructure/persistence/drizzle/lesson-creation-sql-context'
import { DrizzleMoradaHouseRepository } from '../../src/infrastructure/persistence/drizzle/morada-house.repository'
import { DrizzleRoomRepository } from '../../src/infrastructure/persistence/drizzle/room.repository'
import {
  canonicalLearnerProfiles,
  courses,
  creationInventoryFloors,
  learningLessonSubjects,
  learningMoldaObjects,
  learningSavedCourses,
  lessonNavigation,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  initializeEmptySubjectDomainOn,
  requireSubjectDomainOriginOn,
} from '../../src/infrastructure/persistence/drizzle/subject-domain-origin'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2026-12-05T13:00:00Z'),
  birth = '2026-12-05T12:00:00.123456Z'
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!accessRightsDatabaseUrl)(
  'origem canÃƒÂ´nica escolar, sem conta substituta',
  () => {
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
    test('upgrade conserva o criador antigo e nÃƒÂ£o classifica sua origem como escolar', async () => {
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
    test('a mesma origem ÃƒÂ© repetÃƒÂ­vel; outra matrÃƒÂ­cula ou geraÃƒÂ§ÃƒÂ£o nÃƒÂ£o assume o registro', async () => {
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
    test('o contexto compartilhado conserva origem e geraÃƒÂ§ÃƒÂ£o institucional ao ler e escrever', async () => {
      const value = identity(),
        userId = randomUUID(),
        sessionId = randomUUID()
      // Transport fixture for a claimed profile; SQL below is real. No assertion of Auth custody.
      const context = AccountSessionLearningStorageContextSchema.parse({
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
      const courseId = randomUUID(),
        moduleId = randomUUID(),
        lessonId = randomUUID()
      await db().insert(courses).values({
        id: courseId,
        slug: courseId,
        title: 'Curso SQL escolar',
        audience: 'kids',
        status: 'published',
        createdAt: clock(),
        updatedAt: clock(),
      })
      await db().insert(modules).values({
        id: moduleId,
        courseId,
        title: 'Unidade SQL',
        createdAt: clock(),
        updatedAt: clock(),
      })
      await db().insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: lessonId,
        title: 'Aula SQL',
        isPublished: true,
        createdAt: clock(),
        updatedAt: clock(),
      })
      await withLearningStorageWrite(db(), context, clock, async (tx) => {
        await bindLearningLessonSubject(tx, value, lessonId, clock())
        const binding = await readLearningLessonSubject(tx, value, lessonId)
        expect(binding?.creatorAccountSnapshotId).toBeNull()
        expect(binding?.institutionOriginSha256).toBe(
          institutionalProfileProvenance(value, birth).institutionOriginSha256,
        )
        await tx.insert(lessonNavigation).values({
          userId: value.profileId,
          accountId: null,
          subjectKind: 'learner_profile',
          lessonId,
          sectionId: randomUUID(),
          updatedAt: clock(),
        })
      })
      const adult = { kind: 'adult_account' as const, accountId: value.profileId }
      expect(
        await failure(db().transaction((tx) => readLearningLessonSubject(tx, adult, lessonId))),
      ).not.toBeNull()
      // Same physical UUID is valid only after an explicit, independent binding for each subject.
      await db().insert(learningLessonSubjects).values({
        subjectKind: 'adult_account',
        subjectId: value.profileId,
        lessonId,
        creatorAccountSnapshotId: value.profileId,
        createdAt: clock(),
      })
      await db().transaction(async (tx) => {
        expect((await readLearningLessonSubject(tx, adult, lessonId))?.subjectKind).toBe(
          'adult_account',
        )
        expect(
          (await readLearningLessonSubject(tx, value, lessonId))?.creatorAccountSnapshotId,
        ).toBeNull()
      })
      const saved = new DrizzleLearningSavedCourseRepository(db(), clock)
      await saved.save(context, courseId)
      expect((await saved.list(context, 10)).map((row) => row.courseId)).toEqual([courseId])
      await saved.remove(context, courseId)
      expect(await saved.list(context, 10)).toEqual([])
      await withLearningStorageWrite(db(), context, clock, async (tx) => {
        const avatars = new DrizzleAvatarRepository(tx),
          rooms = new DrizzleRoomRepository(tx),
          houses = new DrizzleMoradaHouseRepository(tx),
          morada = new MoradaHouseService(houses, rooms, clock),
          avatar = defaultAvatarConfig(value.profileId),
          room = defaultRoomState()
        await avatars.upsertConfig(value.profileId, null, 'kids', avatar, clock())
        await avatars.setPhotoUrl(
          value.profileId,
          null,
          'kids',
          'https://example.test/photo.png',
          clock(),
        )
        await rooms.upsertState(value.profileId, null, 'kids', room, clock())
        const originalHouse = await morada.read(value.profileId, 'kids')
        expect(
          await houses.compareAndSwap(
            value.profileId,
            null,
            'kids',
            0,
            originalHouse.house,
            clock(),
          ),
        ).not.toBeNull()
        expect(
          await houses.compareAndSwap(
            value.profileId,
            randomUUID(),
            'kids',
            1,
            originalHouse.house,
            clock(),
          ),
        ).toBeNull()
        expect(await avatars.getConfig(value.profileId, 'kids')).toEqual(avatar)
        expect(await rooms.getState(value.profileId, 'kids')).toEqual(room)
        expect((await houses.get(value.profileId, 'kids'))?.revision).toBe(1)
      })
      // A later guardian/account must neither replace the original provenance nor mutate its work.
      expect(
        await failure(
          new DrizzleAvatarRepository(db()).upsertConfig(
            value.profileId,
            randomUUID(),
            'kids',
            defaultAvatarConfig(value.profileId),
            clock(),
          ),
        ),
      ).not.toBeNull()
      expect(
        await failure(
          new DrizzleRoomRepository(db()).upsertState(
            value.profileId,
            randomUUID(),
            'kids',
            defaultRoomState(),
            clock(),
          ),
        ),
      ).not.toBeNull()
      expect(
        await failure(
          db()
            .insert(learningLessonSubjects)
            .values({
              subjectKind: 'learner_profile',
              subjectId: randomUUID(),
              lessonId,
              creatorAccountSnapshotId: null,
              institutionOriginSha256: institutionalProfileProvenance(value, birth)
                .institutionOriginSha256,
              createdAt: clock(),
            }),
        ),
      ).not.toBeNull()
      expect(
        await failure(
          db().insert(learningSavedCourses).values({
            subjectKind: 'adult_account',
            subjectId: randomUUID(),
            courseId,
            creatorAccountSnapshotId: null,
            savedAt: clock(),
          }),
        ),
      ).not.toBeNull()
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
    async function schoolCreation(value: ReturnType<typeof identity>) {
      const clock = () => new Date(base)
      const request = {
        purpose: 'school_learning_scope_v1' as const,
        profileId: value.profileId,
        institutionId: value.provenance.institutionId,
        sessionId: randomUUID(),
      }
      // Auth transport fixture, real context and real PostgreSQL effects. Actual Auth is tested separately.
      const school = await SchoolLearningContext.resolve(
        {
          read: async () => ({
            state: 'resolved',
            request,
            identity: value,
            principal: { kind: 'learner_profile', profileId: value.profileId },
            generationCreatedAt: birth,
            authorizationVersion: 1,
            registrationId: value.provenance.registrationId,
            deviceId: randomUUID(),
            badgeId: randomUUID(),
            checkedAt: new Date(base).toISOString(),
            validUntil: new Date(base + 2000).toISOString(),
          }),
        },
        request,
        clock,
      )
      return LearningCreationContext.captureSchool(school, clock)
    }
    test('a sessÃƒÂ£o escolar escreve na mesma geraÃƒÂ§ÃƒÂ£o, com FK institucional efetiva e sem conta fictÃƒÂ­cia', async () => {
      const value = identity(),
        clock = () => new Date(base)
      const context = await schoolCreation(value)
      expect(context.originSourceKind).toBe('school_learning_scope_v1')
      expect(context.financialOrigin.accountId).toBeNull()
      await withLearningStorageWrite(
        db(),
        context.storage,
        clock,
        async (tx, _identity, _at, budget) => {
          await qualifyCreationSubjectGeneration(tx, context, true, budget)
          await assertLessonCreationSource(tx, budget, true, context)
          const origin = await initializeEmptySubjectDomainOn(tx, context, 'creations', budget)
          expect(origin.key.identity).toEqual(value)
          expect(origin.proof.source).toBe('school_learning_scope_v1')
          expect(await requireSubjectDomainOriginOn(tx, context, 'creations', budget)).toEqual(
            origin,
          )
          const generation = await readCreationSubjectGenerationOn(tx, value, budget)
          expect(generation?.origin).toBeNull()
          expect(generation?.birth).toBe(birth)
          expect(generation?.hashValid).toBe(true)
          expect(generation?.institutionFingerprint).toBe(
            institutionalProfileProvenance(value, birth).institutionOriginSha256,
          )
        },
      )
      const object = {
        id: randomUUID(),
        subjectKind: 'learner_profile' as const,
        userId: value.profileId,
        accountId: null,
        audience: 'kids' as const,
        itemId: 'modelo-escolar',
        objectKey: `subject-creations/v1/learner_profile/creations/${value.profileId}/molda/modelo-escolar/1.json.gz`,
        notBefore: new Date(base + 600000),
      }
      await db().insert(learningMoldaObjects).values(object)
      // NULL no longer bypasses a MATCH SIMPLE FK: the generated origin coordinate is non-null.
      const otherProfile = randomUUID()
      for (const changed of [
        {
          ...object,
          id: randomUUID(),
          userId: otherProfile,
          objectKey: object.objectKey.replace(value.profileId, otherProfile),
        },
        {
          ...object,
          id: randomUUID(),
          accountId: randomUUID(),
          objectKey: object.objectKey.replace('1.json', '2.json'),
        },
        {
          ...object,
          id: randomUUID(),
          subjectKind: 'adult_account' as const,
          audience: 'adult' as const,
          objectKey: `subject-creations/v1/adult_account/creations/adult/${value.profileId}/molda/modelo-escolar/1.json.gz`,
        },
      ])
        expect(await failure(db().insert(learningMoldaObjects).values(changed))).not.toBeNull()
      await withLearningStorageWrite(
        db(),
        context.storage,
        clock,
        async (tx, _identity, _at, budget) => {
          await qualifyCreationSubjectGeneration(tx, context, true, budget)
        },
      )
      // Only SQL queue/receipt semantics are qualified here; no external R2 object is deleted.
      let maintenanceAt = base + 600001
      const retire = new DrizzleCanonicalCreationRetirementRepository(
        db(),
        () => new Date(maintenanceAt),
      )
      const job = await retire.claim(new Date(maintenanceAt), new Date(maintenanceAt - 600000))
      expect(job?.subject).toEqual(value)
      if (!job) throw new Error('Expected the institutional object queue')
      expect(await retire.fail(job, new Date(maintenanceAt))).toBe(true)
      const retried = await retire.claim(new Date(maintenanceAt), new Date(maintenanceAt - 600000))
      if (!retried) throw new Error('Expected the same queue after retry')
      expect(retried.jobId).toBe(job.jobId)
      maintenanceAt++
      const receipt = await retire.confirm(retried, new Date(maintenanceAt))
      expect(receipt.subject).toEqual(value)
      expect(await retire.confirm(retried, new Date(maintenanceAt))).toEqual(receipt)
    })
    test('origem escolar nova nÃƒÂ£o promove a fonte global nem adota arquivos da via antiga', async () => {
      const value = identity(),
        context = await schoolCreation(value),
        clock = () => new Date(base)
      await db().insert(creationInventoryFloors).values({
        userId: value.profileId,
        accountId: randomUUID(),
        audience: 'kids',
        tool: 'studio',
        requiredVersion: 1,
      })
      expect(
        await failure(
          withLearningStorageWrite(db(), context.storage, clock, async (tx, _id, _at, budget) => {
            await qualifyCreationSubjectGeneration(tx, context, true, budget)
          }),
        ),
      ).toBeInstanceOf(LearnerProfileConflictError)
      expect(
        await db()
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, value.profileId)),
      ).toEqual([])
      expect(
        await failure(
          db().transaction((tx) => assertLessonCreationSource(tx, async () => {}, true)),
        ),
      ).toBeInstanceOf(CreationHistoryUnavailableError)
    })
  },
)
