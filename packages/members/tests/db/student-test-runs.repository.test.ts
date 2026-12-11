import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearnerRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.repository'
import { DrizzleStudentTestRunsRepository } from '../../src/infrastructure/persistence/drizzle/student-test-runs.repository'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const url = accessRightsDatabaseUrl
describe.skipIf(!url)('resultado dos casos de teste: SQL real', () => {
  let time = new Date('2026-12-11T12:00:00Z')
  const creator = crypto.randomUUID(),
    family = crypto.randomUUID()
  const context = (subject: { kind: 'learner_profile' | 'adult_account'; id: string }) =>
    learningCreationContextFixture(
      subject.kind === 'learner_profile'
        ? {
            kind: 'learner_profile',
            profileId: subject.id,
            creatorAccountSnapshotId: creator,
            financialOriginAccountId: creator,
            authorizerAccountId: creator,
            familyId: family,
            authCreatedAtUTC6: '2026-01-01T00:00:00.000000Z',
            clock: () => time,
          }
        : {
            kind: 'adult_account',
            accountId: subject.id,
            role: 'customer',
            authCreatedAtUTC6: '2026-01-01T00:00:00.000000Z',
            clock: () => time,
          },
    )
  let connection: DbConnection,
    repo: DrizzleStudentTestRunsRepository,
    database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    connection = database.connection
    repo = new DrizzleStudentTestRunsRepository(connection.db, () => time)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  }, 15_000)
  test('troca o resultado do mesmo projeto, separa donos e lista só os que falham', async () => {
    const eu = { kind: 'learner_profile' as const, id: crypto.randomUUID() }
    const outro = { kind: 'learner_profile' as const, id: crypto.randomUUID() }
    time = new Date('2026-12-11T12:00:00Z')
    const falhou = {
      projectId: 'p1',
      projectName: 'Pulo duplo',
      total: 4,
      passed: 2,
      firstFailed: 'Teto baixo',
    }
    await repo.save(context(eu), falhou)
    await repo.save(context(eu), { ...falhou, projectId: 'p2', passed: 4, firstFailed: null })
    await repo.save(context(outro), falhou)
    expect(
      (await repo.failing(context(eu), new Date('2026-12-01T00:00:00Z'), 3)).map(
        (r) => r.projectId,
      ),
    ).toEqual(['p1'])
    time = new Date('2026-12-11T13:00:00Z')
    await repo.save(context(eu), { ...falhou, passed: 4, firstFailed: null })
    expect(await repo.failing(context(eu), new Date('2026-12-01T00:00:00Z'), 3)).toEqual([])
    expect((await repo.latest(context(eu), 'p1'))?.passed).toBe(4)
    expect((await repo.latest(context(outro), 'p1'))?.passed).toBe(2)
  })
  test('um perfil encerrado não recria o resultado com uma gravação atrasada', async () => {
    const subject = { kind: 'learner_profile' as const, id: crypto.randomUUID() }
    const now = new Date('2026-12-11T12:00:00Z')
    time = now
    const run = {
      projectId: 'late-project',
      projectName: 'Teste',
      total: 1,
      passed: 1,
      firstFailed: null,
    }
    await repo.save(context(subject), run)
    await new DrizzleLearnerRemovalPeerRepository(connection.db, () => now).purge(
      {
        purpose: 'learner_removal_peer_v1',
        namespace: 'members',
        operationId: crypto.randomUUID(),
        target: { kind: 'learner_profile', profileId: subject.id },
        expectedPurposeHash: 'a'.repeat(64),
      },
      {
        validUntil: Date.now() + 60000,
        assertCurrent: () => Date.now(),
        requestedBy: crypto.randomUUID(),
      },
    )
    let refused = false
    try {
      await repo.save(context(subject), run)
    } catch {
      refused = true
    }
    expect(refused).toBe(true)
    const [left] =
      await connection.sql`select count(*)::int as n from members.studio_student_test_runs where subject_kind='learner_profile' and subject_id=${subject.id}`
    expect(Number(left?.n)).toBe(0)
  })
  test('a purga legada também apaga metadados adultos sem tocar o perfil de UUID igual', async () => {
    const id = crypto.randomUUID(),
      at = new Date('2026-12-11T12:00:00Z'),
      q = connection.sql
    for (const kind of ['adult_account', 'learner_profile']) {
      await q`insert into members.studio_student_test_runs(subject_kind,subject_id,project_id,project_name,total,passed,ran_at) values (${kind},${id},'legacy-test','Teste',1,1,${at.toISOString()})`
      await q`insert into members.pedagogical_creation_events(event_key,subject_kind,subject_id,subject_generation,tool,item_id,revision,occurred_at,source,document_version,criteria_version) values (${crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '')},${kind},${id},${at.toISOString()},'pensa','legacy',1,${at.toISOString()},'pensa_backfill',1,1)`
    }
    await new DrizzleUserDataPurgeRepository(connection.db).purgeForUser({
      accountId: id,
      userIds: [id],
      cleanup: {
        id: crypto.randomUUID(),
        prefixes: [`creations/${id}/`],
        notBefore: at,
        createdAt: at,
      },
    })
    const runs =
      await q`select subject_kind from members.studio_student_test_runs where subject_id=${id}`
    const events =
      await q`select subject_kind from members.pedagogical_creation_events where subject_id=${id}`
    expect(runs.map((r) => r.subject_kind)).toEqual(['learner_profile'])
    expect(events.map((r) => r.subject_kind)).toEqual(['learner_profile'])
    let lateWriteRefused = false
    try {
      await repo.save(context({ kind: 'adult_account', id }), {
        projectId: 'late',
        projectName: 'Teste',
        total: 1,
        passed: 1,
        firstFailed: null,
      })
    } catch {
      lateWriteRefused = true
    }
    expect(lateWriteRefused).toBe(true)
    const [adultLeft] =
      await q`select count(*)::int as n from members.studio_student_test_runs where subject_kind='adult_account' and subject_id=${id}`
    expect(Number(adultLeft?.n)).toBe(0)
  })
})
