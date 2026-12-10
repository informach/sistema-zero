import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { studioUnlockRevision } from '../../src/domain/gamification/studio-unlock-revision'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { addColumnsWithDefaults } from './additive-columns'
import { prepareTestDatabase } from './test-database'

/**
 * Prova o predicado SQL que separa ferramenta de jornada: um bônus Kids concluído
 * entra na paleta mesmo sem a linha `course_showcased`. Os testes de serviço usam um
 * fake e, portanto, não alcançam o `leftJoin` real desta consulta.
 */

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível (porta 5433?) — elegibilidade PULADA.')
}

describe.skipIf(!testDatabaseUrl)('ferramentas de bônus Kids (SQL real)', () => {
  let conn: DbConnection
  let repo: DrizzleGamificationRepository
  const userId = randomUUID()
  const movedUserId = randomUUID()
  const bonusCourseId = randomUUID()
  const movedCourseId = randomUUID()
  // Comunidade adulta (cartões dos Lumis e desafios do Arquipélago com os cursos adultos).
  const adultUserId = randomUUID()
  const adultCourseId = randomUUID()
  const kidsOnlyCourseId = randomUUID()
  const kidsOtherCourseId = randomUUID()

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await conn.sql`create schema if not exists members`

    // O banco é compartilhado entre os arquivos de tests/db. A preparação aditiva
    // funciona tanto com as tabelas mínimas de outra suíte quanto com o schema completo.
    await conn.sql.unsafe('create table if not exists members.courses (id uuid primary key)')
    await addColumnsWithDefaults(conn, 'courses', [
      'version integer not null default 0',
      "slug text not null default ''",
      "title text not null default ''",
      "status text not null default 'draft'",
      "audience text not null default 'kids'",
      "level text not null default 'iniciante'",
      "track text not null default '2d'",
      'career_slot smallint',
      'sequential_lock boolean not null default true',
      'video_before_activity boolean not null default false',
      'workload_hours smallint not null default 1',
      // Cursos ao vivo (0113): as consultas da Jornada/Estúdio filtram a modalidade.
      "modality text not null default 'recorded'",
      'metadata jsonb',
      'created_at timestamptz not null default now()',
      'updated_at timestamptz not null default now()',
    ])

    await conn.sql.unsafe('create table if not exists members.xp_events (user_id uuid not null)')
    for (const column of [
      'id uuid',
      "audience text not null default 'kids'",
      "source_type text not null default 'course_complete'",
      'source_id uuid',
      'amount integer not null default 0',
      'created_at timestamptz not null default now()',
    ]) {
      await conn.sql.unsafe(`alter table members.xp_events add column if not exists ${column}`)
    }

    repo = new DrizzleGamificationRepository(conn.db)
  })

  afterAll(async () => {
    if (conn) {
      await conn.sql`delete from members.xp_events where user_id in (${userId}, ${movedUserId}, ${adultUserId})`
      await conn.sql`delete from members.courses where id in (${bonusCourseId}, ${movedCourseId}, ${adultCourseId}, ${kidsOnlyCourseId}, ${kidsOtherCourseId})`
      await conn.close()
    }
  })

  test('curso concluído sem course_showcased é elegível quando career_slot é nulo', async () => {
    await conn.sql`
      insert into members.courses
        (id, slug, title, status, audience, level, track, career_slot, metadata)
      values
        (${bonusCourseId}, ${`bonus-${bonusCourseId}`}, 'Bônus', 'published',
         'kids', 'iniciante', '2d', null, ${JSON.stringify({ studioUnlockBlocks: ['sz_bonus'] })}::jsonb)`
    await conn.sql`
      insert into members.xp_events
        (id, user_id, audience, source_type, source_id, amount, created_at)
      values
        (${randomUUID()}, ${userId}, 'kids', 'course_complete', ${bonusCourseId}, 0, now())`

    expect(await repo.listStudioUnlocksByCourse(userId, 'kids')).toEqual([
      { courseId: bonusCourseId, blocks: ['sz_bonus'] },
    ])
  })

  test('arquivar mantém o curso acessível e seus blocos; rascunho remove a fonte ao vivo', async () => {
    await conn.sql`update members.courses set status = 'archived' where id = ${bonusCourseId}`

    expect(await repo.listStudioUnlocksByCourse(userId, 'kids')).toEqual([
      { courseId: bonusCourseId, blocks: ['sz_bonus'] },
    ])
    expect(await repo.getStudioUnlockRevision(userId, 'kids')).not.toBe(studioUnlockRevision([]))
    await conn.sql`update members.courses set status = 'draft' where id = ${bonusCourseId}`

    expect(await repo.listStudioUnlocksByCourse(userId, 'kids')).toEqual([])
    expect(await repo.getStudioUnlockRevision(userId, 'kids')).toBe(studioUnlockRevision([]))
  })

  test('curso hoje Adult não satisfaz um course_complete histórico da vitrine Kids', async () => {
    await conn.sql`
      insert into members.courses
        (id, slug, title, status, audience, level, track, career_slot, metadata)
      values
        (${movedCourseId}, ${`adult-${movedCourseId}`}, 'Movido', 'published',
         'adult', 'iniciante', '2d', null, ${JSON.stringify({ studioUnlockBlocks: ['sz_cross_audience'] })}::jsonb)`
    await conn.sql`
      insert into members.xp_events
        (id, user_id, audience, source_type, source_id, amount, created_at)
      values
        (${randomUUID()}, ${movedUserId}, 'kids', 'course_complete', ${movedCourseId}, 0, now())`

    expect(await repo.listStudioUnlocksByCourse(movedUserId, 'kids')).toEqual([])
    expect(await repo.getStudioUnlockRevision(movedUserId, 'kids')).toBe(studioUnlockRevision([]))
  })

  test('adulto: o bloco do curso adulto concluído conta; o de um curso Kids, não', async () => {
    await conn.sql`
      insert into members.courses
        (id, slug, title, status, audience, level, track, career_slot, metadata)
      values
        (${adultCourseId}, ${`adulto-${adultCourseId}`}, 'Laços adultos', 'published',
         'adult', 'iniciante', '2d', null, ${JSON.stringify({ studioUnlockBlocks: ['sz_js_repeat'] })}::jsonb),
        (${kidsOnlyCourseId}, ${`kids-${kidsOnlyCourseId}`}, 'Laços Kids', 'published',
         'kids', 'iniciante', '2d', null, ${JSON.stringify({ studioUnlockBlocks: ['sz_js_while'] })}::jsonb),
        (${kidsOtherCourseId}, ${`kids-${kidsOtherCourseId}`}, 'Funções Kids', 'published',
         'kids', 'iniciante', '2d', null, ${JSON.stringify({ studioUnlockBlocks: ['sz_js_function'] })}::jsonb)`
    // A mesma pessoa concluiu o curso adulto, um curso Kids no público Kids e OUTRO curso Kids com
    // a conclusão no público adulto. São dois cursos Kids porque o banco de verdade só aceita uma
    // conclusão por pessoa e curso (`xp_events_user_audience_source_uq`): com um curso só, este teste
    // reprovava quando o arquivo do ranking criava o índice antes (CI, 13/11/2026).
    await conn.sql`
      insert into members.xp_events
        (id, user_id, audience, source_type, source_id, amount, created_at)
      values
        (${randomUUID()}, ${adultUserId}, 'adult', 'course_complete', ${adultCourseId}, 0, now()),
        (${randomUUID()}, ${adultUserId}, 'kids', 'course_complete', ${kidsOnlyCourseId}, 0, now()),
        (${randomUUID()}, ${adultUserId}, 'adult', 'course_complete', ${kidsOtherCourseId}, 0, now())`

    expect(await repo.listStudioUnlocksByCourse(adultUserId, 'adult')).toEqual([
      { courseId: adultCourseId, blocks: ['sz_js_repeat'] },
    ])
    expect(await repo.listStudioUnlocksByCourse(adultUserId, 'kids')).toEqual([
      { courseId: kidsOnlyCourseId, blocks: ['sz_js_while'] },
    ])
  })

  test('adulto sem o curso adulto concluído não tem o bloco', async () => {
    expect(await repo.listStudioUnlocksByCourse(randomUUID(), 'adult')).toEqual([])
  })
})
