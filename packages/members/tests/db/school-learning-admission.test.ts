/** Real PostgreSQL, policy bootstrap and admission; Auth/seat transport are labelled fixtures. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import {
  canonicalLearnerProfiles,
  creationSubjectGenerations,
  kidsJourneyEarned,
  subjectDomainOrigins,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolLearningAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-admission.repository'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

describe.skipIf(!accessRightsDatabaseUrl)(
  'admissão explícita da sessão escolar no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      await publishKidsSeedForTest(database.connection.db)
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    test('antes dos fatos: mesma geração, cinco recibos e Jornada idempotente, sem conta inventada', async () => {
      const f = schoolExecutionRequestFixture(),
        request = createSchoolLearningExecutionRequest(f.options),
        db = database.connection.db,
        service = new SchoolLearningAdmissionService({
          seats: { covers: async () => ({ grantIds: [randomUUID()], validUntil: null }) },
          store: new DrizzleSchoolLearningAdmissionRepository(db, f.options.clock),
        })
      const first = await service.prepare(request),
        again = await service.prepare(request)
      expect(again).toEqual(first)
      expect(first).toMatchObject({ profileId: f.profileId, creationSource: 'canonical' })
      const [profile] = await db
        .select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, f.profileId))
      const [anchor] = await db
        .select()
        .from(creationSubjectGenerations)
        .where(
          and(
            eq(creationSubjectGenerations.subjectKind, 'learner_profile'),
            eq(creationSubjectGenerations.subjectId, f.profileId),
          ),
        )
      const [journey] = await db
        .select()
        .from(kidsJourneyEarned)
        .where(eq(kidsJourneyEarned.userId, f.profileId))
      const origins = await db
        .select()
        .from(subjectDomainOrigins)
        .where(eq(subjectDomainOrigins.subjectId, f.profileId))
      expect(profile?.creatorAccountSnapshotId).toBeNull()
      expect(anchor?.creatorAccountSnapshotId).toBeNull()
      expect(anchor?.institutionOriginSha256).toBe(profile?.institutionOriginSha256)
      expect(journey?.accountId).toBeNull()
      expect(journey?.institutionOriginSha256).toBe(profile?.institutionOriginSha256)
      expect(
        origins
          .map((row) => row.domain)
          .sort()
          .join(','),
      ).toBe('creations,curriculum,gamification,learning,persona')
      expect(
        origins.every(
          (row) =>
            row.creatorAccountSnapshotId === null &&
            row.institutionOriginSha256 === profile?.institutionOriginSha256,
        ),
      ).toBe(true)
    })
  },
)
