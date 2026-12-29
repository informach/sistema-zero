import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { DrizzleBandTrackRepository } from '../../src/infrastructure/persistence/drizzle/band-track.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearnerTrackReader } from '../../src/infrastructure/persistence/drizzle/learner-track.reader'
import {
  courses,
  learningLessonSubjects,
  lessonCompletions,
  lessonProgress,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Trilhas por faixa (T6): a migração 0293 sobre um banco com trilhas e cursos de antes (os itens
 * copiados, as trilhas de adulto no Realizador e a trilha livre da Jornada nos dois públicos) e o
 * repositório das trilhas novas. Opt-in por `ACCESS_RIGHTS_TEST_DATABASE_URL`.
 *
 * A tabela antiga `editorial_track_courses` não é mais lida nem escrita (lote FE); ela fica como
 * histórico até a promoção seguinte à produção (expandir e contrair), quando sai numa migration
 * própria. A prova da cópia lê os itens novos.
 */
describe.skipIf(!accessRightsDatabaseUrl)('as trilhas por faixa no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let connection: DbConnection
  let tracks: DrizzleBandTrackRepository
  const legacy = { kids: randomUUID(), adult: randomUUID() }
  const jornada = {
    base: randomUUID(),
    bonus: randomUUID(),
    tres: randomUUID(),
    rascunho: randomUUID(),
  }
  const avulso = randomUUID()
  const avulsoDois = randomUUID()
  const adulto = randomUUID()

  beforeAll(async () => {
    database = await openAccessRightsDatabase(undefined, {
      beforeTag: '0298_band_tracks',
      run: async (db) => {
        const curso = (
          id: string,
          title: string,
          extra: { origin?: string; level?: string; track?: string; status?: string },
          audience = 'kids',
          destination: string | null = 'kids',
        ) =>
          db.sql.unsafe(
            `insert into members.courses (id, slug, title, audience, origin, destination, level, track, status, created_at, updated_at)
             values ($1, $2, $3, $4, $5, $6, $7::members.course_level, $8::members.course_track, $9::members.course_status, now(), now())`,
            [
              id,
              `c-${id}`,
              title,
              audience,
              extra.origin ?? 'app_specific',
              extra.origin === 'shared_journey' ? null : destination,
              extra.level ?? 'iniciante',
              extra.track ?? '2d',
              extra.status ?? 'published',
            ],
          )
        await curso(jornada.tres, 'Três D', { origin: 'shared_journey', track: '3d' })
        await curso(jornada.bonus, 'Bônus', { origin: 'shared_journey', level: 'intermediario' })
        await curso(jornada.base, 'Base', { origin: 'shared_journey', level: 'primeiros-passos' })
        await curso(jornada.rascunho, 'Rascunho', {
          origin: 'shared_journey',
          status: 'draft',
        })
        await curso(avulso, 'Avulso', {})
        await curso(avulsoDois, 'Avulso dois', {})
        await curso(adulto, 'Adulto', {}, 'adult', 'familia')
        for (const [id, audience, course] of [
          [legacy.kids, 'kids', avulso],
          [legacy.adult, 'adult', adulto],
        ] as const) {
          await db.sql.unsafe(
            `insert into members.editorial_tracks (id, name, objective, audience, sort_order, created_by_user_id)
             values ($1, $2, 'Uma trilha de antes da faixa.', $3, 0, $4)`,
            [id, `Antiga ${audience}`, audience, randomUUID()],
          )
          await db.sql.unsafe(
            'insert into members.editorial_track_courses (track_id, course_id, position) values ($1, $2, 2)',
            [id, course],
          )
        }
        // A trilha antiga do Kids com dois cursos fora da ordem de inserção: a posição é copiada.
        await db.sql.unsafe(
          'insert into members.editorial_track_courses (track_id, course_id, position) values ($1, $2, 0)',
          [legacy.kids, avulsoDois],
        )
      },
    })
    connection = database.connection
    tracks = new DrizzleBandTrackRepository(connection.db)
  }, 180_000)

  afterAll(async () => {
    await database?.close()
  })

  test('a migração: itens copiados, adulto no Realizador e a trilha livre da Jornada na ordem', async () => {
    const summaries = await tracks.summaries()
    const antiga = (id: string) => summaries.find((track) => track.id === id)
    expect(antiga(legacy.kids)).toMatchObject({ ageBand: null, status: 'published', items: 2 })
    expect(antiga(legacy.adult)).toMatchObject({ ageBand: 'realizador', items: 1 })
    const livres = summaries.filter((track) => track.name === 'Cursos da Jornada do Criador')
    expect(livres.map((track) => track.audience).sort()).toEqual(['adult', 'kids'])
    for (const livre of livres) {
      const view = await tracks.get(livre.id)
      expect(view).toMatchObject({
        areaSlug: 'criacao-de-jogos',
        ageBand: null,
        status: 'published',
        featured: true,
        sortOrder: 0,
      })
      // Degrau (primeiros passos, iniciante, intermediário), 2D antes de 3D; o rascunho fica fora.
      expect(view?.items.map((item) => item.id)).toEqual([
        jornada.base,
        jornada.tres,
        jornada.bonus,
      ])
    }
    // A cópia: cada curso da tabela antiga virou um item de curso, na mesma posição, sem desafio.
    const itemsOf = async (trackId: string) =>
      (await tracks.get(trackId))?.items.map(({ kind, id, position, challenge }) => ({
        kind,
        id,
        position,
        challenge,
      }))
    expect(await itemsOf(legacy.kids)).toEqual([
      { kind: 'course', id: avulsoDois, position: 0, challenge: false },
      { kind: 'course', id: avulso, position: 2, challenge: false },
    ])
    expect(await itemsOf(legacy.adult)).toEqual([
      { kind: 'course', id: adulto, position: 2, challenge: false },
    ])
  })

  test('o repositório: criar, mudar com versão, itens sem trilha e referências', async () => {
    const quem = randomUUID()
    const record = {
      name: 'Criação de Jogos · Explorador',
      objective: 'Fazer os primeiros jogos com sequência e repetição.',
      areaSlug: 'criacao-de-jogos',
      ageBand: 'explorador' as const,
      nextTrackId: null,
      goals: ['Mover o herói'],
      items: [{ kind: 'course' as const, id: avulso, challenge: true }],
      status: 'draft' as const,
      featured: false,
      archived: false,
    }
    const created = await tracks.create('kids', record, quem, new Date())
    expect(created).toMatchObject({
      audience: 'kids',
      ageBand: 'explorador',
      goals: ['Mover o herói'],
      version: 1,
      items: [{ kind: 'course', id: avulso, challenge: true, state: 'live', title: 'Avulso' }],
    })
    expect(await tracks.update(created.id, 9, record, new Date())).toBeNull()
    const updated = await tracks.update(
      created.id,
      1,
      { ...record, items: [], archived: true },
      new Date(),
    )
    expect([updated?.version, updated?.items, updated?.archived]).toEqual([2, [], true])
    expect(await tracks.pointingTo(created.id)).toEqual([])
    const refs = await tracks.itemRefs([
      { kind: 'course', id: jornada.base },
      { kind: 'course', id: randomUUID() },
      { kind: 'activity', id: randomUUID() },
    ])
    expect(refs).toEqual([
      expect.objectContaining({ kind: 'course', id: jornada.base, origin: 'shared_journey' }),
    ])
    // Sem trilha: só o que está no ar e ainda não está em trilha nenhuma.
    const semTrilha = (await tracks.itemsWithoutTrack(50)).map((item) => item.id)
    expect(semTrilha).not.toContain(jornada.base)
    expect(semTrilha).not.toContain(jornada.rascunho)
  })

  test('a leitura de quem aprende: só o que abre, no app certo, e o curso concluído', async () => {
    const reader = new DrizzleLearnerTrackReader(connection.db)
    await connection.db
      .update(courses)
      .set({ trailBadge: 'games' })
      .where(eq(courses.id, jornada.base))
    const kids = await reader.published('kids')
    const livreKids = kids.find((track) => track.name === 'Cursos da Jornada do Criador')
    expect(livreKids?.items[0]?.trailBadge).toBe('games')
    expect(livreKids?.items.map((item) => item.id)).toEqual([
      jornada.base,
      jornada.tres,
      jornada.bonus,
    ])
    expect(kids.find((track) => track.id === legacy.kids)?.items.map((item) => item.id)).toEqual([
      avulsoDois,
      avulso,
    ])
    // O adulto abre os cursos da Jornada compartilhada e os dele; os cursos Kids comuns, não.
    const adult = await reader.published('adult')
    expect(
      adult
        .find((track) => track.name === 'Cursos da Jornada do Criador')
        ?.items.map((item) => item.id),
    ).toEqual([jornada.base, jornada.tres, jornada.bonus])
    expect(adult.find((track) => track.id === legacy.adult)?.items.map((item) => item.id)).toEqual([
      adulto,
    ])
    expect((await reader.byIds([legacy.kids], 'adult'))[0]?.items).toEqual([])
    // "Para todas as idades" e o curso concluído (o evento de curso concluído).
    await connection.sql`update members.courses set all_ages = true where id = ${avulso}`
    expect((await reader.allAgesCourses('kids')).map((course) => course.id)).toEqual([avulso])
    expect(await reader.allAgesCourses('adult')).toEqual([])
    const perfil = randomUUID()
    await connection.sql`insert into members.xp_events (id, user_id, audience, source_type, source_id, amount, created_at)
      values (${randomUUID()}, ${perfil}, 'kids', 'course_complete', ${jornada.base}, 100, now())`
    expect([
      ...(await reader.completedCourses(perfil, 'kids', [jornada.base, jornada.tres])),
    ]).toEqual([jornada.base])
    // O mesmo UUID como conta adulta não herda o progresso do perfil (e vice-versa).
    expect(await reader.completedCourses(perfil, 'adult', [jornada.base])).toEqual(new Set())
    // Curso para pais não gera XP: concluído = todas as aulas no ar concluídas.
    const pais = randomUUID()
    const modulo = randomUUID()
    const aulas = [randomUUID(), randomUUID()]
    await connection.sql.unsafe(
      `insert into members.courses (id, slug, title, audience, learner, origin, destination, status, created_at, updated_at)
       values ($1, $2, 'Autismo no dia a dia', 'kids', 'parents', 'app_specific', 'familia', 'published', now(), now())`,
      [pais, `pais-${pais}`],
    )
    await connection.sql.unsafe(
      `insert into members.modules (id, course_id, title, sort_order, created_at, updated_at)
       values ($1, $2, 'Um', 0, now(), now())`,
      [modulo, pais],
    )
    for (const [index, aula] of aulas.entries())
      await connection.sql.unsafe(
        `insert into members.lessons (id, module_id, course_id, slug, title, sort_order, created_at, updated_at)
         values ($1, $2, $3, $4, 'Aula', $5, now(), now())`,
        [aula, modulo, pais, `aula-${index}`, index],
      )
    const conta = randomUUID()
    const concluir = (aula: string) =>
      connection.sql.unsafe(
        `insert into members.lesson_completions (id, user_id, subject_kind, lesson_id, course_id, completed_at)
         values ($1, $2, 'adult_account', $3, $4, now())`,
        [randomUUID(), conta, aula, pais],
      )
    await concluir(aulas[0] as string)
    expect(await reader.completedCourses(conta, 'adult', [pais])).toEqual(new Set())
    // O progresso das aulas no ar (o curso sem aula não volta; a outra pessoa não conta).
    expect(await reader.courseLessons(conta, 'adult', [pais, jornada.base])).toEqual(
      new Map([[pais, { done: 1, total: 2 }]]),
    )
    expect(await reader.courseLessons(perfil, 'kids', [pais])).toEqual(
      new Map([[pais, { done: 0, total: 2 }]]),
    )
    await concluir(aulas[1] as string)
    expect(await reader.completedCourses(conta, 'adult', [pais])).toEqual(new Set([pais]))
    expect(await reader.completedActivities(perfil, [randomUUID()])).toEqual(new Set())
  })

  test('a cobertura: as habilidades do curso e das aulas no ar, só nas trilhas publicadas da faixa', async () => {
    await connection.sql`update members.courses set age_band = 'construtor' where id = ${avulso}`
    await connection.sql`insert into members.course_curriculum_refs (course_id, code, position)
      values (${avulso}, 'EF05CO01', 0)`
    await connection.sql`insert into members.course_socio_skills (course_id, skill)
      values (${avulso}, 'pedir-ajuda')`
    const record = {
      name: 'Criação de Jogos · Construtor',
      objective: 'Fazer jogos com placar, vidas e repetição.',
      areaSlug: 'criacao-de-jogos',
      ageBand: 'construtor' as const,
      nextTrackId: null,
      goals: [],
      items: [{ kind: 'course' as const, id: avulso, challenge: false }],
      status: 'draft' as const,
      featured: false,
      archived: false,
    }
    const track = await tracks.create('kids', record, randomUUID(), new Date())
    expect(await tracks.coverageFacts('construtor')).toEqual([])
    await tracks.update(track.id, track.version, { ...record, status: 'published' }, new Date())
    expect(await tracks.coverageFacts('construtor')).toEqual([
      {
        kind: 'course',
        id: avulso,
        title: 'Avulso',
        bnccCodes: ['EF05CO01'],
        socioSkills: ['pedir-ajuda'],
      },
    ])
    expect(await tracks.coverageFacts('inventor')).toEqual([])
  })

  test('quem começou: cada aluno pelo sujeito da aula, e recusa o fato sem classificação', async () => {
    const db = connection.db
    const now = new Date('2026-12-07T12:00:00.000Z')
    const curso = async (title: string) => {
      const id = randomUUID(),
        moduleId = randomUUID(),
        lessonId = randomUUID()
      await db.insert(courses).values({
        id,
        slug: `comecou-${id}`,
        title,
        status: 'published',
        audience: 'adult',
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(modules).values({
        id: moduleId,
        courseId: id,
        title: 'Módulo',
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId: id,
        slug: 'aula',
        title: 'Aula',
        sortOrder: 0,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      })
      return { id, lessonId }
    }
    const primeiro = await curso('Percurso um')
    const segundo = await curso('Percurso dois')
    expect(await tracks.startCounts([])).toEqual({ started: 0, continued: 0, courses: [] })
    // Quem abriu um e concluiu o outro conta uma vez e seguiu; o mesmo UUID como conta adulta num
    // curso e como perfil no outro são dois alunos.
    const ambos = randomUUID(),
      outro = randomUUID(),
      dividido = randomUUID()
    await db.insert(learningLessonSubjects).values([
      {
        subjectId: ambos,
        lessonId: primeiro.lessonId,
        subjectKind: 'adult_account',
        creatorAccountSnapshotId: ambos,
        createdAt: now,
      },
      {
        subjectId: ambos,
        lessonId: segundo.lessonId,
        subjectKind: 'adult_account',
        creatorAccountSnapshotId: ambos,
        createdAt: now,
      },
      {
        subjectId: outro,
        lessonId: primeiro.lessonId,
        subjectKind: 'adult_account',
        creatorAccountSnapshotId: outro,
        createdAt: now,
      },
      {
        subjectId: dividido,
        lessonId: primeiro.lessonId,
        subjectKind: 'adult_account',
        creatorAccountSnapshotId: dividido,
        createdAt: now,
      },
      {
        subjectId: dividido,
        lessonId: segundo.lessonId,
        subjectKind: 'learner_profile',
        creatorAccountSnapshotId: randomUUID(),
        createdAt: now,
      },
    ])
    await db.insert(lessonProgress).values(
      (
        [
          [ambos, primeiro],
          [outro, primeiro],
          [dividido, primeiro],
          [dividido, segundo],
        ] as const
      ).map(([userId, course]) => ({
        id: randomUUID(),
        userId,
        subjectKind: 'learner_profile' as const,
        lessonId: course.lessonId,
        courseId: course.id,
        updatedAt: now,
      })),
    )
    await db.insert(lessonCompletions).values({
      id: randomUUID(),
      userId: ambos,
      subjectKind: 'learner_profile',
      lessonId: segundo.lessonId,
      courseId: segundo.id,
      completedAt: now,
    })
    expect(await tracks.startCounts([segundo.id, primeiro.id])).toEqual({
      started: 4,
      continued: 1,
      courses: [
        { courseId: segundo.id, started: 2 },
        { courseId: primeiro.id, started: 3 },
      ],
    })
    // Um fato de aula sem a classificação do sujeito: a leitura recusa em vez de adivinhar.
    await db.insert(lessonProgress).values({
      id: randomUUID(),
      userId: randomUUID(),
      subjectKind: 'learner_profile',
      lessonId: primeiro.lessonId,
      courseId: primeiro.id,
      updatedAt: now,
    })
    const failure = await tracks.startCounts([primeiro.id]).then(
      () => null,
      (error: unknown) => error,
    )
    expect(failure).toMatchObject({ code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
  })
  test('SQL aceita Realizador Kids sem converter as trilhas adultas existentes', async () => {
    const before = await tracks.get(legacy.adult)
    const record = {
      name: 'Realizador no Kids',
      objective: 'Criar uma versão com os fundamentos necessários.',
      areaSlug: 'criacao-de-jogos',
      ageBand: 'realizador' as const,
      nextTrackId: null,
      goals: [],
      items: [],
      status: 'draft' as const,
      featured: false,
      archived: false,
    }
    const created = await tracks.create('kids', record, randomUUID(), new Date())
    expect(created).toMatchObject({ audience: 'kids', ageBand: 'realizador' })
    expect(await tracks.get(legacy.adult)).toEqual(before)
    await expect(
      tracks.create(
        'adult',
        { ...record, name: 'Não pode Adulto Inventor', ageBand: 'inventor' },
        randomUUID(),
        new Date(),
      ),
    ).rejects.toThrow()
    const loose = await tracks.itemsWithoutTrack(100)
    expect(
      loose.every(
        (item) =>
          item.audiences &&
          item.audiences.length > 0 &&
          item.audiences.every((audience) => audience === 'kids' || audience === 'adult'),
      ),
    ).toBe(true)
  })
})
