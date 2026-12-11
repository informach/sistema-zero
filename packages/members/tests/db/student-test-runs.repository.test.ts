import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleStudentTestRunsRepository } from '../../src/infrastructure/persistence/drizzle/student-test-runs.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const url = accessRightsDatabaseUrl
describe.skipIf(!url)('resultado dos casos de teste: SQL real', () => {
  let connection: DbConnection,
    repo: DrizzleStudentTestRunsRepository,
    database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    connection = database.connection
    repo = new DrizzleStudentTestRunsRepository(connection.db)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  }, 15_000)
  test('troca o resultado do mesmo projeto, separa donos e lista só os que falham', async () => {
    const eu = { kind: 'learner_profile' as const, id: crypto.randomUUID() }
    const outro = { kind: 'learner_profile' as const, id: crypto.randomUUID() }
    const agora = new Date('2026-12-11T12:00:00Z')
    const falhou = {
      projectId: 'p1',
      projectName: 'Pulo duplo',
      total: 4,
      passed: 2,
      firstFailed: 'Teto baixo',
    }
    await repo.save(eu, falhou, agora)
    await repo.save(eu, { ...falhou, projectId: 'p2', passed: 4, firstFailed: null }, agora)
    await repo.save(outro, falhou, agora)
    expect(
      (await repo.failing(eu, new Date('2026-12-01T00:00:00Z'), 3)).map((r) => r.projectId),
    ).toEqual(['p1'])
    await repo.save(
      eu,
      { ...falhou, passed: 4, firstFailed: null },
      new Date('2026-12-11T13:00:00Z'),
    )
    expect(await repo.failing(eu, new Date('2026-12-01T00:00:00Z'), 3)).toEqual([])
    expect((await repo.latest(eu, 'p1'))?.passed).toBe(4)
    expect((await repo.latest(outro, 'p1'))?.passed).toBe(2)
  })
})
