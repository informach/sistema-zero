/** Real PostgreSQL and the real school admission; the Auth source and the seat are labelled fixtures. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import { DrizzleActivityAttemptRepository } from '../../src/infrastructure/persistence/drizzle/activity-attempts.repository'
import { DrizzleSchoolLearningAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-admission.repository'
import { DrizzleSchoolProvisionalWorkReader } from '../../src/infrastructure/persistence/drizzle/school-provisional-work.reader'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Revisão final da Escola: o trabalho da escola do perfil provisório, que o Auth pergunta antes de
 * ligar o perfil da família no resgate do bilhete. O perfil sem nada não tem trabalho; a admissão
 * do crachá (que vem antes de toda escrita canônica) conta; a tentativa da Biblioteca Escolar no
 * tablet conta.
 *
 * Rodar: `ACCESS_RIGHTS_TEST_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:15491/sistemazero
 * bun test ./tests/db/school-provisional-work.test.ts` (cria e apaga um banco novo).
 */
describe.skipIf(!accessRightsDatabaseUrl)(
  'o trabalho da escola do perfil provisório no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
    }, 120_000)
    afterAll(async () => {
      await database?.close()
    }, 30_000)

    test('sem nada, não; depois da admissão do crachá, sim; outro perfil continua sem', async () => {
      const f = schoolExecutionRequestFixture(),
        db = database.connection.db,
        reader = new DrizzleSchoolProvisionalWorkReader(db)
      expect(await reader.hasWork(f.profileId)).toBe(false)
      await new SchoolLearningAdmissionService({
        seats: { covers: async () => ({ grantIds: [randomUUID()], validUntil: null }) },
        store: new DrizzleSchoolLearningAdmissionRepository(db, f.options.clock),
      }).prepare(createSchoolLearningExecutionRequest(f.options))
      expect(await reader.hasWork(f.profileId)).toBe(true)
      expect(await reader.hasWork(randomUUID())).toBe(false)
      const absent = randomUUID()
      const ids = [absent, f.profileId, randomUUID()]
      const options = database.connection.sql.options
      const previous = options.debug
      let reads = 0
      options.debug = () => {
        reads += 1
      }
      try {
        expect([...(await reader.hasWorkBatch(ids))]).toEqual(
          ids.map((id) => [id, id === f.profileId]),
        )
        expect(reads).toBe(1)
      } finally {
        options.debug = previous
      }
    }, 30_000)

    test('a tentativa da Biblioteca Escolar no tablet conta (o gravador real do lote K)', async () => {
      const reader = new DrizzleSchoolProvisionalWorkReader(database.connection.db),
        attempts = new DrizzleActivityAttemptRepository(database.connection.db),
        bia = randomUUID(),
        now = new Date()
      expect(await reader.hasWork(bia)).toBe(false)
      const started = await attempts.startSchoolAttempt({
        id: randomUUID(),
        profileId: bia,
        creatorAccountId: null,
        familyId: null,
        libraryId: randomUUID(),
        activityId: randomUUID(),
        revisionId: randomUUID(),
        variantId: randomUUID(),
        origin: {
          kind: 'institution_assignment' as const,
          institutionId: randomUUID(),
          enrollmentId: randomUUID(),
          assignmentId: randomUUID(),
          recipientId: randomUUID(),
        },
        libraryLicenseId: randomUUID(),
        policy: { steps: [], requirements: [] } as never,
        state: 'created' as const,
        completedAt: null,
        completionMode: null,
        closedReason: null,
        predecessorAttemptId: null,
        sharedSessionId: null,
        startedAt: now,
      })
      expect(started.created).toBe(true)
      expect(await reader.hasWork(bia)).toBe(true)
      const missing = randomUUID()
      expect([...(await reader.hasWorkBatch([missing, bia]))]).toEqual([
        [missing, false],
        [bia, true],
      ])
    }, 30_000)
  },
)
