import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleAdultCourseNextStepRepository } from '../../src/infrastructure/persistence/drizzle/adult-course-next-step.repository'
import { courses } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'expansão das anotações sem interromper escritores adultos',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const accountId = randomUUID(),
      otherAccountId = randomUUID(),
      courseId = randomUUID(),
      instant = '2026-12-13T01:02:03.123456Z',
      clock = () => new Date('2026-12-13T02:00:00.000Z'),
      context = { kind: 'adult_account' as const, accountId }
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl, {
        beforeTag: '0333_course_next_step_subject_expand',
        run: async ({ db, sql }) => {
          await db.insert(courses).values({
            id: courseId,
            slug: courseId,
            title: 'Curso com anotação anterior',
            audience: 'adult',
            status: 'published',
            createdAt: clock(),
            updatedAt: clock(),
          })
          // SQL do escritor publicado, sem referir colunas que ainda não existem.
          await sql`insert into members.adult_course_next_steps
          (account_id,course_id,lesson_id,text,spoken,updated_at)
          values (${accountId},${courseId},null,'Frase anterior à expansão',true,${instant}::timestamptz)`
        },
      })
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })

    test('a linha anterior conserva conteúdo, data UTC6 e namespace sem cópia', async () => {
      const rows = await database.connection.sql`select account_id,profile_id,
      profile_auth_created_at_utc6,subject_kind,subject_id,course_id,lesson_id,text,spoken,
      to_char(updated_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as updated_at
      from members.adult_course_next_steps where account_id=${accountId}`
      expect(rows).toHaveLength(1)
      expect(rows[0]).toEqual({
        account_id: accountId,
        profile_id: null,
        profile_auth_created_at_utc6: null,
        subject_kind: 'adult_account',
        subject_id: accountId,
        course_id: courseId,
        lesson_id: null,
        text: 'Frase anterior à expansão',
        spoken: true,
        updated_at: instant,
      })
    })

    test('escritores antigo e expandido atualizam a mesma linha, preservando a outra conta', async () => {
      const { db, sql } = database.connection
      const repo = new DrizzleAdultCourseNextStepRepository(db, clock)
      const note = { courseId, lessonId: null, text: 'Escritor expandido', spoken: false }
      await repo.put(context, note)
      const oldRead = await sql`select text from members.adult_course_next_steps
      where account_id=${accountId} and course_id=${courseId}`
      expect(oldRead).toHaveLength(1)
      expect(oldRead[0]?.text).toBe(note.text)
      await sql`insert into members.adult_course_next_steps
      (account_id,course_id,lesson_id,text,spoken,updated_at)
      values (${accountId},${courseId},null,'Escritor anterior',true,${instant}::timestamptz)
      on conflict (account_id,course_id) do update set text=excluded.text,spoken=excluded.spoken`
      expect(await repo.get(context, courseId)).toMatchObject({
        text: 'Escritor anterior',
        spoken: true,
      })
      const other = { kind: 'adult_account' as const, accountId: otherAccountId }
      await repo.put(other, { ...note, text: 'Outra conta' })
      await repo.remove(context, courseId)
      expect(await repo.get(context, courseId)).toBeNull()
      expect(await repo.get(other, courseId)).toMatchObject({ text: 'Outra conta' })
    })

    test('a expansão recusa notas de perfil antes de trocar todos os escritores', async () => {
      const profileId = randomUUID()
      await expect(
        database.connection.sql`insert into members.adult_course_next_steps
      (account_id,profile_id,profile_auth_created_at_utc6,course_id,text,spoken,updated_at)
      values (${accountId},${profileId},${instant},${courseId},'Não admitir ainda',false,${instant}::timestamptz)`.execute(),
      ).rejects.toMatchObject({
        code: '23514',
        constraint_name: 'adult_course_next_steps_account_only_expand_ck',
      })
      expect(
        await database.connection.sql`select profile_id from members.adult_course_next_steps
      where profile_id=${profileId}`,
      ).toHaveLength(0)
    })
  },
)
