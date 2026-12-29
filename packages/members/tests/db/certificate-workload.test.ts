import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomBytes, randomUUID } from 'node:crypto'
import type { CertificateRecord } from '../../src/domain/certificate/certificate'
import { DrizzleCertificateRepository } from '../../src/infrastructure/persistence/drizzle/certificate.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { addColumnsWithDefaults } from './additive-columns'
import { prepareContentReadinessTables } from './content-readiness-fixture'
import { prepareTestDatabase } from './test-database'

/**
 * A carga horária do certificado pelo SQL (30/11/2026, migration 0184): o certificado sem valor
 * gravado (emitido antes do campo) segue a carga ATUAL do curso pelo `left join`; o gravado na
 * emissão não muda mais; curso apagado não derruba a leitura (fica sem carga).
 */
const url = await prepareTestDatabase()
describe.skipIf(!url)('carga horária do certificado (Postgres)', () => {
  let conn: DbConnection
  let repo: DrizzleCertificateRepository
  const ownedCourses: string[] = []
  const ownedUsers: string[] = []

  beforeAll(async () => {
    if (!url) throw new Error('Missing test database')
    conn = createDbConnection(url)
    await prepareContentReadinessTables(conn)
    await conn.sql`create table if not exists members.certificates_issued (id uuid primary key)`
    await addColumnsWithDefaults(conn, 'certificates_issued', [
      'user_id uuid',
      'account_id uuid',
      'subject_kind text',
      'course_id uuid',
      'course_ref text',
      'serial text',
      'student_name text',
      'course_title text',
      'completed_at timestamptz',
      'issued_at timestamptz',
      'revoked_at timestamptz',
      'workload_hours smallint',
      // A origem institucional da 0281: o repositório grava e lê as duas colunas em toda emissão.
      'institution_profile_id uuid generated always as (case when account_id is null then user_id else null end) stored',
      'institution_origin_sha256 varchar(64)',
    ])
    await conn.sql`create unique index if not exists certificates_issued_user_course_uq on members.certificates_issued (user_id, course_id)`
    repo = new DrizzleCertificateRepository(conn.db)
  })

  afterAll(async () => {
    if (!conn) return
    for (const id of ownedUsers)
      await conn.sql`delete from members.certificates_issued where user_id = ${id}`
    for (const id of ownedCourses) await conn.sql`delete from members.courses where id = ${id}`
    await conn.close()
  })

  async function course(workloadHours: number): Promise<string> {
    const id = randomUUID()
    ownedCourses.push(id)
    await conn.sql`insert into members.courses (id, slug, title, workload_hours) values (${id}, ${`carga-${id}`}, 'Curso', ${workloadHours})`
    return id
  }

  function certificate(
    userId: string,
    courseId: string,
    workloadHours: number | null,
    issuedAt = new Date('2026-06-23T12:00:00Z'),
  ): CertificateRecord {
    return {
      id: randomUUID(),
      userId,
      accountId: userId,
      courseId,
      courseRef: 'curso',
      serial: `SZ-2026-${randomBytes(8).toString('hex').toUpperCase()}`,
      studentName: 'Ana',
      courseTitle: 'Curso',
      completedAt: issuedAt,
      issuedAt,
      revokedAt: null,
      workloadHours,
    }
  }

  function user(): string {
    const id = randomUUID()
    ownedUsers.push(id)
    return id
  }

  test('sem valor gravado, as três leituras seguem a carga atual do curso', async () => {
    const userId = user()
    const courseId = await course(12)
    const saved = await repo.insertIfAbsent(certificate(userId, courseId, null))
    expect(saved.workloadHours).toBe(12)
    expect((await repo.findById(saved.id))?.workloadHours).toBe(12)
    expect((await repo.findByUserAndCourse(userId, courseId))?.workloadHours).toBe(12)
    expect((await repo.listByUser(userId)).map((c) => c.workloadHours)).toEqual([12])

    await conn.sql`update members.courses set workload_hours = 20 where id = ${courseId}`
    expect((await repo.findById(saved.id))?.workloadHours).toBe(20)
    const stored =
      await conn.sql`select workload_hours from members.certificates_issued where id = ${saved.id}`
    expect(stored[0]?.workload_hours).toBeNull()
  })

  test('o valor gravado na emissão não acompanha o curso', async () => {
    const userId = user()
    const courseId = await course(8)
    const saved = await repo.insertIfAbsent(certificate(userId, courseId, 8))
    await conn.sql`update members.courses set workload_hours = 40 where id = ${courseId}`
    expect((await repo.findById(saved.id))?.workloadHours).toBe(8)
    expect((await repo.findByUserAndCourse(userId, courseId))?.workloadHours).toBe(8)
    expect((await repo.listByUser(userId)).map((c) => c.workloadHours)).toEqual([8])
  })

  test('curso apagado: o certificado continua legível, sem carga', async () => {
    const userId = user()
    const courseId = await course(5)
    const legacy = await repo.insertIfAbsent(certificate(userId, courseId, null))
    const otherCourse = await course(3)
    const snapshotted = await repo.insertIfAbsent(
      certificate(userId, otherCourse, 3, new Date('2026-06-24T12:00:00Z')),
    )
    await conn.sql`delete from members.courses where id in (${courseId}, ${otherCourse})`
    expect((await repo.findById(legacy.id))?.workloadHours).toBeNull()
    expect((await repo.findById(snapshotted.id))?.workloadHours).toBe(3)
    expect((await repo.listByUser(userId)).map((c) => c.workloadHours)).toEqual([3, null])
  })
})
