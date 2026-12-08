import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { FamilyLearnerMaterializationCommandSchema } from '@sistemazero/core/profile-admission'
import { learnerMaterializationV2RequestHash } from '@sistemazero/core/profile-admission/materialization-v2'
import { eq, sql } from 'drizzle-orm'
import { creatorCurriculumFixture } from '../../../core/tests/fixtures/creator-curriculum'
import { KidsProfileAdmissionService } from '../../src/application/kids-journey/kids-profile-admission.service'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningStorageUnavailableError } from '../../src/domain/learning/learning-storage.errors'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  creatorJourneyCourseGrants,
  learnerMaterializationOperations,
  masterySubmissions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { learnerMaterializationV2Fixture } from '../support/learner-materialization-v2-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

async function failure(work: Promise<unknown>) {
  try {
    await work
  } catch (error) {
    return error
  }
  throw new Error('A operação deveria recusar.')
}
describe.skipIf(!accessRightsDatabaseUrl)(
  'materialização V2 e geração Auth na mesma transação real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
      repository: DrizzleKidsJourneyRepository,
      service: KidsProfileAdmissionService
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      repository = new DrizzleKidsJourneyRepository(database.connection.db)
      service = new KidsProfileAdmissionService(repository)
    }, 60000)
    afterAll(async () => {
      await database?.close()
    }, 20000)
    const counts = async (profileId: string) => {
      const [row] = await database.connection.sql`select
      (select count(*)::int from members.creation_subject_generations where subject_kind='learner_profile' and subject_id=${profileId}::uuid) as anchors,
      (select count(*)::int from members.canonical_learner_profiles where profile_id=${profileId}::uuid) as canonical,
      (select count(*)::int from members.kids_journey_earned where user_id=${profileId}::uuid) as earned,
      (select count(*)::int from members.learner_materialization_operations where profile_id=${profileId}::uuid) as operations`
      return row
    }
    async function legacyPedagogy(
      source: 'course_grant' | 'mastery_submission',
      audience: 'kids' | 'adult',
      profileId: string,
      accountId: string,
    ) {
      const at = new Date()
      if (source === 'course_grant') {
        await database.connection.db.insert(creatorJourneyCourseGrants).values({
          userId: profileId,
          accountId,
          audience,
          courseId: randomUUID(),
          policyVersion: 1,
          grantedAt: at,
        })
        return
      }
      const mastery = creatorCurriculumFixture().masteries[0],
        definition = mastery?.levels[0]
      if (!mastery || !definition) throw new Error('Definição pedagógica de fixture ausente.')
      await database.connection.db.insert(masterySubmissions).values({
        id: randomUUID(),
        userId: profileId,
        accountId,
        audience,
        masteryId: mastery.id,
        level: 1,
        areaTitle: mastery.title,
        policyVersion: 1,
        rubricVersion: definition.rubric.version,
        definition,
        evidenceId: randomUUID(),
        evidenceTitle: 'Projeto histórico sintético',
        evidenceLessonId: randomUUID(),
        evidenceKind: 'studio',
        evidenceRevision: 'fixture-v1',
        evidencePayload: { project: { name: 'Histórico' } },
        evidenceCreatedAt: at,
        submittedAt: at,
      })
    }
    test.each([
      'course_grant',
      'mastery_submission',
    ] as const)('não adota %s infantil sem âncora nem cria geração parcial', async (source) => {
      const command = learnerMaterializationV2Fixture()
      await legacyPedagogy(
        source,
        'kids',
        command.learner.profileId,
        command.creatorAccountSnapshotId,
      )
      expect(await failure(service.initializeLearnerV2(command))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      expect(await counts(command.learner.profileId)).toEqual({
        anchors: 0,
        canonical: 0,
        earned: 0,
        operations: 0,
      })
    })
    test('pedagogia adulta de UUID igual continua separada da nova geração infantil', async () => {
      const command = learnerMaterializationV2Fixture(),
        id = command.learner.profileId
      for (const source of ['course_grant', 'mastery_submission'] as const)
        await legacyPedagogy(source, 'adult', id, id)
      expect(await service.initializeLearnerV2(command)).toMatchObject({
        profileId: id,
        policyVersion: 1,
      })
      expect(await counts(id)).toEqual({ anchors: 1, canonical: 1, earned: 1, operations: 1 })
    })
    test('UTC6, criança com UUID do adulto cercado, concorrência e ACK da primeira política', async () => {
      const adult = randomUUID(),
        command = learnerMaterializationV2Fixture({
          creatorAccountSnapshotId: adult,
          learner: {
            profileId: adult,
            admission: 'pending',
            custody: { kind: 'family_account', familyId: randomUUID() },
          },
        })
      await database.connection.db
        .insert(accountDeletionFences)
        .values({ accountId: adult, createdAt: new Date() })
      const [first, concurrent] = await Promise.all([
        service.initializeLearnerV2(command),
        service.initializeLearnerV2(command),
      ])
      expect(first).toEqual(concurrent)
      expect(first).toMatchObject({
        authProfileCreatedAtUTC6: command.authProfileCreatedAtUTC6,
        requestHash: learnerMaterializationV2RequestHash(command),
        policyVersion: 1,
      })
      const [anchor] = await database.connection
        .sql`select to_char(auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth,creator_account_snapshot_id as origin from members.creation_subject_generations where subject_kind='learner_profile' and subject_id=${adult}::uuid`
      expect(anchor).toEqual({ birth: command.authProfileCreatedAtUTC6, origin: adult })
      expect(await counts(adult)).toEqual({ anchors: 1, canonical: 1, earned: 1, operations: 1 })
      // A repetição devolve o número gravado na operação concluída, não o número do registro de
      // agora (lote FC2): um recibo de antes, com a versão da política daquela época, fica igual.
      await database.connection.db
        .update(learnerMaterializationOperations)
        .set({ firstPolicyVersion: 7 })
        .where(eq(learnerMaterializationOperations.id, command.operationId))
      if (!first) throw new Error('A primeira materialização devia ter recibo.')
      expect(await service.initializeLearnerV2(command)).toEqual({ ...first, policyVersion: 7 })
    })
    test('operação e âncora recusam geração divergente, mantendo o ACK original', async () => {
      const command = learnerMaterializationV2Fixture(),
        first = await service.initializeLearnerV2(command)
      const changed = learnerMaterializationV2Fixture({
        ...command,
        authProfileCreatedAtUTC6: '2026-12-03T12:00:00.123457Z',
        creation: { ...command.creation, createdAtUTC6: '2026-12-03T12:00:00.123457Z' },
      })
      expect(await failure(service.initializeLearnerV2(changed))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      const other = learnerMaterializationV2Fixture({ ...changed, operationId: randomUUID() })
      expect(await failure(service.initializeLearnerV2(other))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      expect(await service.initializeLearnerV2(command)).toEqual(first)
    })
    test('histórico V1 sem âncora não é adotado nem seu hash reescrito', async () => {
      const command = learnerMaterializationV2Fixture(),
        old = {
          operationId: command.operationId,
          learner: command.learner,
          creatorAccountSnapshotId: command.creatorAccountSnapshotId,
        }
      expect(await service.initializeLearner(old)).toBeNull()
      expect(await counts(command.learner.profileId)).toEqual({
        anchors: 0,
        canonical: 0,
        earned: 0,
        operations: 0,
      })
      // Fixture histórica explícita: estado sem geração e hash V1 original, sem chamar writer canônico V1.
      await repository.initializeProfile({
        userId: command.learner.profileId,
        accountId: command.creatorAccountSnapshotId,
      })
      await database.connection.db.insert(canonicalLearnerProfiles).values({
        profileId: command.learner.profileId,
        creatorAccountSnapshotId: command.creatorAccountSnapshotId,
        createdAt: new Date(),
      })
      await database.connection.db.insert(learnerMaterializationOperations).values({
        id: command.operationId,
        profileId: command.learner.profileId,
        createdAt: new Date(),
        completedAt: new Date(),
        firstPolicyVersion: 1,
        requestHash: createHash('sha256')
          .update(
            JSON.stringify({
              purpose: 'learner_materialization',
              command: FamilyLearnerMaterializationCommandSchema.parse(old),
            }),
          )
          .digest('hex'),
      })
      expect(await service.initializeLearner(old)).toMatchObject({
        status: 'materialized',
        policyVersion: 1,
      })
      const previous = await database.connection.db
        .select()
        .from(learnerMaterializationOperations)
        .where(eq(learnerMaterializationOperations.id, command.operationId))
      expect(await failure(service.initializeLearnerV2(command))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      expect(
        await failure(
          service.initializeLearnerV2(
            learnerMaterializationV2Fixture({ ...command, operationId: randomUUID() }),
          ),
        ),
      ).toBeInstanceOf(LearnerProfileConflictError)
      expect(
        await database.connection.db
          .select()
          .from(learnerMaterializationOperations)
          .where(eq(learnerMaterializationOperations.id, command.operationId)),
      ).toEqual(previous)
      expect((await counts(command.learner.profileId))?.anchors).toBe(0)
    })
    test('falha real após a âncora reverte registry, operação, geração e earned', async () => {
      const command = learnerMaterializationV2Fixture()
      await database.connection
        .sql`create function members.reject_v2_earned() returns trigger language plpgsql as $$ begin raise exception 'falha_v2_earned'; end $$`
      await database.connection
        .sql`create trigger reject_v2_earned before insert on members.kids_journey_earned for each row execute function members.reject_v2_earned()`
      try {
        expect(await failure(service.initializeLearnerV2(command))).toBeInstanceOf(
          LearningStorageUnavailableError,
        )
        expect(await counts(command.learner.profileId)).toEqual({
          anchors: 0,
          canonical: 0,
          earned: 0,
          operations: 0,
        })
      } finally {
        await database.connection.sql`drop trigger reject_v2_earned on members.kids_journey_earned`
        await database.connection.sql`drop function members.reject_v2_earned()`
      }
      expect(await service.initializeLearnerV2(command)).toMatchObject({ status: 'materialized' })
    })
    test('prazo expira depois do INSERT real e reverte a mesma transação', async () => {
      const command = learnerMaterializationV2Fixture(),
        at = new Date(),
        clock = () => at,
        timed = new DrizzleKidsJourneyRepository(database.connection.db, clock),
        ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      // O trigger testemunha INSERT efetivo; o relógio só avança depois do bloqueio SQL observado.
      const key = `materialization-v2:${command.operationId}`
      await database.connection.sql.unsafe(
        `create function members.wait_v2_insert() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('${key}',0)); return new; end $$`,
      )
      await database.connection
        .sql`create trigger wait_v2_insert after insert on members.creation_subject_generations for each row execute function members.wait_v2_insert()`
      const holder = database.connection.db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key},0))`)
        ready.resolve()
        await release.promise
      })
      let action: Promise<unknown> | undefined
      try {
        await ready.promise
        action = failure(timed.initializeLearnerV2(command))
        const deadline = Date.now() + 5000
        while (true) {
          const [witness] = await database.connection
            .sql`select exists(select 1 from pg_stat_activity where datname=current_database() and wait_event='advisory' and query like '%creation_subject_generations%') as waiting`
          if (witness?.waiting) break
          if (Date.now() > deadline) throw new Error('INSERT não foi observado sob a trava.')
          await Bun.sleep(5)
        }
        at.setTime(at.getTime() + 2100)
        release.resolve()
        await holder
        expect(await action).toBeInstanceOf(LearningIdentityUnavailableError)
        expect(await counts(command.learner.profileId)).toEqual({
          anchors: 0,
          canonical: 0,
          earned: 0,
          operations: 0,
        })
      } finally {
        release.resolve()
        await Promise.allSettled([holder, ...(action ? [action] : [])])
        await database.connection
          .sql`drop trigger wait_v2_insert on members.creation_subject_generations`
        await database.connection.sql`drop function members.wait_v2_insert()`
      }
    })
  },
)
