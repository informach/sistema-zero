import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  PensaAcceptedEffectSchema,
  PensaQualifiedRevisionSchema,
  PensaSubjectSnapshotSchema,
} from '@sistemazero/core/pensa-execution'
import { eq, sql } from 'drizzle-orm'
import { projectFixture } from '../../../pensa/src/components/pensa.fixture'
import * as p from '../../src/infrastructure/persistence/drizzle/pensa-subject-schema'
import { sqlFailureMatches } from '../../src/infrastructure/persistence/drizzle/transient-sql-failure'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const generation = '2020-01-01T00:00:00.123456Z',
  hash = 'a'.repeat(64)
async function failure(run: () => PromiseLike<unknown>) {
  try {
    await run()
    return null
  } catch (error) {
    return error
  }
}
/** Constraint fixtures only. No Auth acceptance, pedagogical approval, provider or R2 is simulated. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'Pensa canônico — FK/geração/JSON no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    async function fixture(
      kind: 'adult_account' | 'learner_profile' = 'learner_profile',
      subjectId = randomUUID(),
    ) {
      const db = database.connection.db,
        origin = kind === 'adult_account' ? subjectId : randomUUID(),
        identity =
          kind === 'adult_account'
            ? { kind, accountId: subjectId }
            : { kind, profileId: subjectId, creatorAccountSnapshotId: origin },
        subject = PensaSubjectSnapshotSchema.parse({ identity, generationCreatedAt: generation }),
        now = new Date().toISOString(),
        columns = {
          subjectKind: kind,
          subjectId,
          creatorAccountSnapshotId: origin,
          generationCreatedAt: generation,
        }
      await insertCreationSubjectGenerationFixture(db, {
        identity: subject.identity,
        authCreatedAtUTC6: generation,
        acceptedAt: new Date(now),
      })
      const bindingId = randomUUID()
      await db.insert(p.learningPensaBindings).values({
        id: bindingId,
        ...columns,
        source: 'native_acceptance',
        operationId: randomUUID(),
        sourceSha256: hash,
        identityFactsSha256: hash,
        bindingSha256: hash,
        createdAt: now,
      })
      const project = async () => {
        const id = randomUUID()
        await db.insert(p.learningPensaProjects).values({
          id,
          ...columns,
          bindingId,
          name: 'Constraint fixture',
          status: 'active',
          paused: false,
          metadataRevision: 0,
          teamRevision: 0,
          executionRevision: 0,
          createdAt: now,
          updatedAt: now,
        })
        return id
      }
      const command = async (projectId: string) => {
        const requestId = randomUUID()
        await db.insert(p.learningPensaCommands).values({
          id: randomUUID(),
          projectId,
          ...columns,
          requestId,
          hashVersion: 'subject_v1',
          requestSha256: hash,
          kind: 'fixture_command',
          acceptedAt: now,
        })
        return requestId
      }
      const effect = (
        id: string,
        projectId: string,
        requestId: string,
      ): typeof p.learningPensaEffects.$inferInsert => {
        const record = PensaAcceptedEffectSchema.parse({
          version: 'pensa_effect_v1',
          id,
          projectId,
          author: subject,
          recipient: subject,
          authorizerAccountId: randomUUID(),
          command: { requestId, hashVersion: 'subject_v1', sha256: hash },
          payloadSha256: hash,
          base: { revisionId: null, draftRevision: null, teamRevision: 0, executionRevision: 0 },
          policyVersion: 'pensa_execution_v1',
          resourceObservationSha256: hash,
          acceptedAt: now,
          kind: 'reward',
          eventId: randomUUID(),
          reason: 'pensa_stage_complete',
          xp: 1,
          coins: 0,
        })
        return {
          id,
          projectId,
          ...columns,
          authorKind: kind,
          authorId: subjectId,
          authorCreatorAccountSnapshotId: origin,
          authorGenerationCreatedAt: generation,
          commandRequestId: requestId,
          commandHashVersion: 'subject_v1',
          commandSha256: hash,
          kind: record.kind,
          record,
          recordSha256: hash,
          status: 'accepted',
          acceptedAt: now,
        }
      }
      return { db, subject, now, columns, bindingId, project, command, effect }
    }
    test('binding exige âncora exata existente: ausência, A ou microssegundo diferentes são recusados', async () => {
      const f = await fixture()
      const base: typeof p.learningPensaBindings.$inferInsert = {
        id: randomUUID(),
        ...f.columns,
        source: 'native_acceptance',
        operationId: randomUUID(),
        sourceSha256: hash,
        identityFactsSha256: hash,
        bindingSha256: hash,
        createdAt: f.now,
      }
      const cases: Pick<
        typeof base,
        'subjectId' | 'creatorAccountSnapshotId' | 'generationCreatedAt'
      >[] = [
        { ...f.columns, subjectId: randomUUID() },
        { ...f.columns, creatorAccountSnapshotId: randomUUID() },
        { ...f.columns, generationCreatedAt: '2020-01-01T00:00:00.123457Z' },
      ]
      for (const patch of cases) {
        const error = await failure(() =>
          f.db.insert(p.learningPensaBindings).values({ ...base, ...patch }),
        )
        expect(sqlFailureMatches(error, ['23503'])).toBe(true)
      }
      expect(
        await f.db
          .select()
          .from(p.learningPensaBindings)
          .where(eq(p.learningPensaBindings.id, base.id)),
      ).toEqual([])
      const [stored] = await f.db.execute<{ birth: string }>(
        sql`select to_char(auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth from members.learning_pensa_bindings where id=${f.bindingId}::uuid`,
      )
      expect(stored?.birth).toBe(generation)
    })
    test('adulto e perfil com UUID igual não compartilham binding ou projeto', async () => {
      const shared = randomUUID(),
        child = await fixture('learner_profile', shared),
        adult = await fixture('adult_account', shared)
      const childProject = await child.project(),
        adultProject = await adult.project()
      const invalid = await failure(() =>
        child.db
          .update(p.learningPensaProjects)
          .set({ bindingId: adult.bindingId })
          .where(eq(p.learningPensaProjects.id, childProject)),
      )
      expect(sqlFailureMatches(invalid, ['23503'])).toBe(true)
      const rows = await child.db
        .select({ id: p.learningPensaProjects.id, kind: p.learningPensaProjects.subjectKind })
        .from(p.learningPensaProjects)
        .where(eq(p.learningPensaProjects.subjectId, shared))
      expect(rows).toHaveLength(2)
      expect(rows).toContainEqual({ id: childProject, kind: 'learner_profile' })
      expect(rows).toContainEqual({ id: adultProject, kind: 'adult_account' })
    })
    test('efeito não pode usar recibo de comando de outro projeto', async () => {
      const f = await fixture(),
        first = await f.project(),
        second = await f.project(),
        request = await f.command(first),
        id = randomUUID()
      const error = await failure(() =>
        f.db.insert(p.learningPensaEffects).values(f.effect(id, second, request)),
      )
      expect(sqlFailureMatches(error, ['23503'])).toBe(true)
      await f.db.insert(p.learningPensaEffects).values(f.effect(id, first, request))
      expect(
        (
          await f.db.select().from(p.learningPensaEffects).where(eq(p.learningPensaEffects.id, id))
        )[0]?.projectId,
      ).toBe(first)
    })
    test('JSON sem IDs não passa como UNKNOWN nos CHECKs de revisão, progresso e efeito', async () => {
      const f = await fixture(),
        projectId = await f.project(),
        revisionId = randomUUID(),
        request = await f.command(projectId),
        effectId = randomUUID()
      const revisionError = await failure(() =>
        f.db.execute(sql`insert into members.learning_pensa_revisions(id,project_id,subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,number,snapshot,snapshot_sha256,accepted_at)
      values(${revisionId}::uuid,${projectId}::uuid,${f.columns.subjectKind},${f.columns.subjectId}::uuid,${f.columns.creatorAccountSnapshotId}::uuid,${generation}::timestamptz,1,'{}'::jsonb,${hash},${f.now}::timestamptz)`),
      )
      expect(sqlFailureMatches(revisionError, ['23514'])).toBe(true)
      const old = projectFixture().revision
      if (!old) throw new Error('Fixture sem revisão')
      const { acceptedByProfileId: _acceptedBy, definition, ...rest } = old
      const snapshot = PensaQualifiedRevisionSchema.parse({
        ...rest,
        id: revisionId,
        projectId,
        acceptedBy: f.subject,
        definition: {
          ...definition,
          assetSlots: definition.assetSlots.map((slot) => ({
            ...slot,
            existing: slot.existing
              ? {
                  tool: slot.existing.tool,
                  owner: f.subject,
                  creationId: slot.existing.creationId,
                  saveRevision: slot.existing.saveRevision,
                  contentFingerprint: slot.existing.contentFingerprint,
                }
              : null,
          })),
          adaptations: definition.adaptations.map(({ acceptedByProfileId, ...item }) => ({
            ...item,
            acceptedBy: acceptedByProfileId ? f.subject : null,
          })),
        },
      })
      await f.db.insert(p.learningPensaRevisions).values({
        id: revisionId,
        projectId,
        ...f.columns,
        number: 1,
        snapshot,
        snapshotSha256: hash,
        acceptedAt: f.now,
      })
      const progressError = await failure(() =>
        f.db.execute(sql`insert into members.learning_pensa_progress(project_id,mission_id,revision_id,progress_revision,data,updated_at)
      values(${projectId}::uuid,${randomUUID()}::uuid,${revisionId}::uuid,0,'{}'::jsonb,${f.now}::timestamptz)`),
      )
      expect(sqlFailureMatches(progressError, ['23514'])).toBe(true)
      const row = f.effect(effectId, projectId, request)
      const effectError = await failure(() =>
        f.db.execute(sql`insert into members.learning_pensa_effects(id,project_id,subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,author_kind,author_id,author_creator_account_snapshot_id,author_auth_created_at,command_request_id,command_hash_version,command_sha256,kind,record,record_sha256,status,accepted_at)
      values(${row.id}::uuid,${projectId}::uuid,${row.subjectKind},${row.subjectId}::uuid,${row.creatorAccountSnapshotId}::uuid,${generation}::timestamptz,${row.authorKind},${row.authorId}::uuid,${row.authorCreatorAccountSnapshotId}::uuid,${generation}::timestamptz,${request}::uuid,'subject_v1',${hash},'reward','{}'::jsonb,${hash},'accepted',${f.now}::timestamptz)`),
      )
      expect(sqlFailureMatches(effectError, ['23514'])).toBe(true)
      expect(
        await f.db
          .select()
          .from(p.learningPensaEffects)
          .where(eq(p.learningPensaEffects.id, effectId)),
      ).toEqual([])
    })
  },
)
