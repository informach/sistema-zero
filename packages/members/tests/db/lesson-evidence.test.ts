import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { defaultLessonSection, type LessonSection } from '@sistemazero/core/learning'
import {
  type LessonEvidenceTimelineKind,
  parseLessonEvidenceResponse,
} from '@sistemazero/core/lesson-sets'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { LessonEvidenceService } from '../../src/application/lesson-sets/lesson-evidence.service'
import { LessonSetAdminService } from '../../src/application/lesson-sets/lesson-set-admin.service'
import { LessonSetCatalogService } from '../../src/application/lesson-sets/lesson-set-catalog.service'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  DrizzleJourneyLevelsRepository,
  DrizzleLessonEvidenceRepository,
} from '../../src/infrastructure/persistence/drizzle/lesson-evidence.repository'
import { DrizzleLessonSetRepository } from '../../src/infrastructure/persistence/drizzle/lesson-set.repository'
import {
  kidsJourneyEarned,
  lessonEvidence,
  lessonSectionProgress,
  lessonStructures,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { silentLogger } from '../fakes/in-memory'

/**
 * Famílias e Escolas, lote 18 (contrato `docs/familias-e-escolas/contratos/lote-18-tarefas.md`,
 * seção 15.2): a migration `0180_lesson_sets` sobre um banco com cursos que já existem, o SQL das
 * leituras das evidências com evidências de verdade, a FK em cascata pelo `deleteLesson` de hoje, a
 * aula arquivada como a sincronização faz e o ledger da gamificação intocado pelas leituras.
 *
 * O `TEST_DATABASE_URL` só aponta o SERVIDOR: este arquivo cria e usa um banco PRÓPRIO
 * (`members_lesson_sets_test`), refeito do zero a cada volta, para nunca mexer no banco compartilhado
 * dos outros arquivos de `tests/db` (que montam tabelas esparsas à mão). Só com Postgres local.
 */
const serverUrl = process.env.TEST_DATABASE_URL
const DB_NAME = 'members_lesson_sets_test'
if (serverUrl && !['localhost', '127.0.0.1'].includes(new URL(serverUrl).hostname))
  throw new Error('O teste dos conjuntos de aulas só roda num Postgres local descartável.')

const MIGRATIONS = resolve(
  import.meta.dir,
  '../../src/infrastructure/persistence/drizzle/migrations',
)
const NOW = new Date('2026-09-10T12:00:00.000Z')
const day = (n: number, hour = 10) =>
  new Date(`2026-09-${String(n).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00.000Z`)

const existingCourse = randomUUID()
const naveId = randomUUID()
const naveModule = randomUUID()
const [l1, l2, l3] = [randomUUID(), randomUUID(), randomUUID()]
const adultCourse = randomUUID()
const adultLesson = randomUUID()
const [s1, s2] = [randomUUID(), randomUUID()]
const [quizA, quizB] = [randomUUID(), randomUUID()]
const [ana, bia, other] = [randomUUID(), randomUUID(), randomUUID()]
const account = randomUUID()
const ADMIN = randomUUID()

function section(id: string, checks: NonNullable<LessonSection['completion']>['projectChecks']) {
  return {
    ...defaultLessonSection(id, 'Parte', []),
    skills: ['passos' as const],
    completion: { version: 1 as const, blockIds: [], projectChecks: checks },
  }
}

describe.skipIf(!serverUrl)('conjuntos de aulas e evidências no Postgres real', () => {
  let conn: DbConnection

  beforeAll(async () => {
    const admin = postgres(serverUrl as string, { max: 1, onnotice: () => {} })
    try {
      await admin.unsafe(`CREATE DATABASE ${DB_NAME}`)
    } catch (error) {
      if ((error as { code?: string }).code !== '42P04') throw error
    } finally {
      await admin.end({ timeout: 1 })
    }
    const target = new URL(serverUrl as string)
    target.pathname = `/${DB_NAME}`
    conn = createDbConnection(target.toString(), { max: 4 })
    await conn.sql.unsafe('drop schema if exists members cascade')
    await conn.sql.unsafe('drop schema if exists drizzle cascade')

    // O histórico real até a 0179, comando a comando (os `ADD VALUE` de enum se confirmam antes do
    // uso, como em produção, onde cada lote antigo já foi aplicado).
    const migrations = readMigrationFiles({ migrationsFolder: MIGRATIONS })
    const index0180 = migrations.findIndex((m) => m.sql.join('').includes('"lesson_sets"'))
    expect(index0180).toBe(180)
    for (const migration of migrations.slice(0, index0180))
      for (const statement of migration.sql) if (statement.trim()) await conn.sql.unsafe(statement)

    // Os cursos que já existem antes da 0180.
    const { db } = conn
    const stamp = { createdAt: day(1), updatedAt: day(1) }
    // A fixture é de 0179: não usar o objeto Drizzle atual, que inclui colunas
    // posteriores (por exemplo workload_hours, introduzida somente na0184).
    // O migrador abaixo continua sendo o único responsável por atualizar o schema.
    await conn.sql`insert into members.courses
      (id, slug, title, audience, status, created_at, updated_at)
      values
        (${existingCourse}, ${`antigo-${existingCourse}`}, 'Curso antigo', 'kids', 'draft',
          ${stamp.createdAt.toISOString()}, ${stamp.updatedAt.toISOString()}),
        (${naveId}, ${`nave-${naveId}`}, 'Nave Contra Asteroides', 'kids', 'published',
          ${stamp.createdAt.toISOString()}, ${stamp.updatedAt.toISOString()}),
        (${adultCourse}, ${`adulto-${adultCourse}`}, 'Curso adulto', 'adult', 'published',
          ${stamp.createdAt.toISOString()}, ${stamp.updatedAt.toISOString()})`
    const adultModule = randomUUID()
    await db.insert(modules).values([
      { id: naveModule, courseId: naveId, title: 'Unidade', sortOrder: 0, ...stamp },
      { id: adultModule, courseId: adultCourse, title: 'Unidade', sortOrder: 0, ...stamp },
    ])
    await db.insert(lessons).values([
      {
        id: l1,
        moduleId: naveModule,
        courseId: naveId,
        slug: 'a1',
        title: 'A nave se move',
        sortOrder: 0,
        isPublished: true,
        ...stamp,
      },
      {
        id: l2,
        moduleId: naveModule,
        courseId: naveId,
        slug: 'a2',
        title: 'A nave atira',
        sortOrder: 1,
        isPublished: true,
        ...stamp,
      },
      {
        id: l3,
        moduleId: naveModule,
        courseId: naveId,
        slug: 'a3',
        title: 'A nave acelera',
        sortOrder: 2,
        isPublished: true,
        ...stamp,
      },
      {
        id: adultLesson,
        moduleId: adultModule,
        courseId: adultCourse,
        slug: 'b1',
        title: 'Adulto',
        sortOrder: 0,
        isPublished: true,
        ...stamp,
      },
    ])
    await db.insert(lessonStructures).values({
      lessonId: l2,
      revision: randomUUID(),
      sections: [
        section(s1, [
          {
            id: 'atira',
            label: 'A nave atira com o espaço',
            rule: { type: 'usesLoop' },
            hint: 'DICA-SECRETA',
          },
          { id: 'pontos', label: 'Conta os pontos', rule: { type: 'declaresVariable', name: 'p' } },
        ]),
        section(s2, [
          { id: 'extra', label: 'Tiro duplo', rule: { type: 'usesLoop' }, optional: true },
        ]),
      ],
    })
    // Os blocos em SQL cru (o conteúdo do quiz não importa aqui; só o tipo e o arquivo).
    const quizContent = JSON.stringify({ kind: 'quiz', questions: [], passingScore: 70 })
    await conn.sql`insert into members.lesson_blocks (id, lesson_id, kind, sort_order, content, archived_at)
      values (${quizA}, ${l2}, 'quiz', 0, ${quizContent}::jsonb, null),
             (${quizB}, ${l2}, 'quiz', 1, ${quizContent}::jsonb, null),
             (${randomUUID()}, ${l2}, 'quiz', 2, ${quizContent}::jsonb, ${day(1).toISOString()})`

    // Evidências de verdade de Ana (e de um perfil que ninguém pergunta). SQL cru no contrato da
    // 0179: o modelo atual nomeia colunas posteriores (`subject_kind`, 0241), que o preenchimento
    // da 0243 classifica depois pelo público do curso (Kids com criança = perfil).
    for (const [userId, lessonId, completedAt] of [
      [ana, l1, day(3)],
      [other, l1, day(3)],
      [ana, l3, day(9)],
    ] as const)
      await conn.sql`insert into members.lesson_completions (id, user_id, lesson_id, course_id, completed_at)
        values (${randomUUID()}, ${userId}, ${lessonId}, ${naveId}, ${completedAt.toISOString()}::timestamptz)`
    await conn.sql`insert into members.lesson_navigation (user_id, account_id, lesson_id, section_id, updated_at)
      values (${ana}, ${account}, ${l2}, ${s1}, ${day(4).toISOString()}::timestamptz)`
    const verification = (
      createdAt: Date,
      sectionId: string | null,
      results: unknown,
      revision = 'r1',
      kind: 'section_project' | 'studio' = 'section_project',
    ) => conn.sql`insert into members.lesson_evidence
        (id, user_id, account_id, lesson_id, block_id, section_id, kind, revision, payload, created_at)
      values (${randomUUID()}, ${ana}, ${account}, ${l2}, null, ${sectionId}, ${kind}, ${revision},
        ${JSON.stringify({
          project: { code: 'PROJETO-SECRETO' },
          checks: [{ rule: 'REGRA-SECRETA' }],
          results,
        })}::jsonb, ${createdAt.toISOString()}::timestamptz)`
    await verification(day(4, 9), s1, [
      { checkId: 'atira', passed: false },
      { checkId: 'pontos', passed: false },
    ])
    // `results` que não é lista vale como vazio (e a verificação ainda conta como tentativa).
    await verification(day(4, 10), s1, { atira: true })
    // A parte mudou de revisão: o cumprido vale do mesmo jeito (por parte e objetivo).
    await verification(
      day(5),
      s1,
      [{ checkId: 'atira', passed: true }, 7, 'x', { checkId: 3, passed: true }],
      'r2',
    )
    await verification(day(6), s1, [{ checkId: 'atira', passed: true }], 'r2')
    await verification(day(8), s1, [{ checkId: 'pontos', passed: 'true' }], 'r2')
    await verification(day(4), s2, [{ checkId: 'extra', passed: false }])
    await verification(day(5), null, [{ checkId: 'atira', passed: true }], 'r1', 'studio')
    for (const [blockId, score, passed, createdAt] of [
      [quizA, 40, false, day(2)],
      [quizA, 90, true, day(3)],
      [quizB, 60, true, day(6)],
      [quizB, 100, true, day(9)],
    ] as const)
      await conn.sql`insert into members.quiz_attempts
          (id, user_id, lesson_id, block_id, course_id, score, passed, answers, created_at)
        values (${randomUUID()}, ${ana}, ${l2}, ${blockId}, ${naveId}, ${score}, ${passed},
          ${JSON.stringify({ q: ['RESPOSTA-SECRETA'] })}::jsonb, ${createdAt.toISOString()}::timestamptz)`

    // A 0180 pelo migrador de produção, a partir da marca d'água da 0179.
    const baseline = migrations[index0180 - 1]
    if (!baseline) throw new Error('Sem a 0179')
    await conn.sql`create schema if not exists drizzle`
    await conn.sql`create table drizzle.members_migrations (id serial primary key, hash text not null, created_at bigint)`
    await conn.sql`insert into drizzle.members_migrations (hash, created_at) values (${baseline.hash}, ${baseline.folderMillis})`
    await migrate(conn.db, { migrationsFolder: MIGRATIONS, migrationsTable: 'members_migrations' })
  }, 120_000)

  afterAll(async () => {
    await conn?.close()
  })

  const repo = () => new DrizzleLessonSetRepository(conn.db)
  const admin = () =>
    new LessonSetAdminService(
      repo(),
      () => NOW,
      () => randomUUID(),
    )
  const evidence = () =>
    new LessonEvidenceService(new DrizzleLessonEvidenceRepository(conn.db), () => NOW, silentLogger)

  test('a 0180 cria só as duas tabelas, com os CHECKs, e não mexe nos cursos que existiam', async () => {
    // Novas migrations após 0180 também são aplicadas pelo migrador. Conferir o
    // journal exato desde a marca d'água, sem congelar o tamanho futuro da pasta.
    await migrate(conn.db, { migrationsFolder: MIGRATIONS, migrationsTable: 'members_migrations' })
    const expected = readMigrationFiles({ migrationsFolder: MIGRATIONS }).slice(179)
    const applied =
      await conn.sql`select hash, created_at from drizzle.members_migrations order by created_at`
    expect(applied.map((row) => ({ hash: row.hash, when: Number(row.created_at) }))).toEqual(
      expected.map((migration) => ({ hash: migration.hash, when: migration.folderMillis })),
    )
    const tables = await conn.sql`select table_name from information_schema.tables
      where table_schema = 'members' and table_name like 'lesson_set%' order by table_name`
    expect(tables.map((row) => row.table_name)).toEqual(['lesson_set_items', 'lesson_sets'])
    const checks = await conn.sql`select conname from pg_constraint
      where conrelid in ('members.lesson_sets'::regclass, 'members.lesson_set_items'::regclass)
        and contype = 'c' order by conname`
    expect(checks.map((row) => row.conname)).toEqual([
      'lesson_set_items_position_check',
      'lesson_sets_meetings_check',
      'lesson_sets_status_check',
      'lesson_sets_title_check',
    ])
    const existing = await conn.sql`select count(*)::int as n from members.courses`
    expect(existing[0]?.n).toBe(3)
    // Os CHECKs recusam o que a régua recusa.
    const now = NOW.toISOString()
    const bad = async (query: Promise<unknown>) => {
      try {
        await query
        return null
      } catch (error) {
        return (error as { code?: string }).code ?? 'erro'
      }
    }
    expect(
      await bad(conn.sql`insert into members.lesson_sets (id, course_id, title, status, created_by, updated_by, created_at, updated_at)
        values (${randomUUID()}, ${naveId}, 'Ok', 'apagado', ${ADMIN}, ${ADMIN}, ${now}, ${now})`),
    ).toBe('23514')
    expect(
      await bad(conn.sql`insert into members.lesson_sets (id, course_id, title, created_by, updated_by, created_at, updated_at)
        values (${randomUUID()}, ${naveId}, '  a  ', ${ADMIN}, ${ADMIN}, ${now}, ${now})`),
    ).toBe('23514')
    expect(
      await bad(conn.sql`insert into members.lesson_sets (id, course_id, title, meetings, created_by, updated_by, created_at, updated_at)
        values (${randomUUID()}, ${naveId}, 'Conjunto', 21, ${ADMIN}, ${ADMIN}, ${now}, ${now})`),
    ).toBe('23514')
  })

  test('o SQL do conjunto: criar, publicar, ler pelo institutions e as posições na ordem da equipe', async () => {
    const created = await admin().create(
      { courseId: naveId, title: 'Nave, aulas 1 a 3', lessonIds: [l3, l1, l2], meetings: 2 },
      ADMIN,
    )
    expect(created.lessons.map((l) => [l.id, l.number])).toEqual([
      [l3, 3],
      [l1, 1],
      [l2, 2],
    ])
    expect(created.skills).toEqual(['passos'])
    const published = await admin().update(created.id, { status: 'publicado' }, ADMIN)
    expect(published.usable).toBe(true)
    const items = await conn.sql`select lesson_id, position from members.lesson_set_items
      where set_id = ${created.id} order by position`
    expect(items.map((row) => row.lesson_id)).toEqual([l3, l1, l2])
    const reordered = await admin().update(created.id, { lessonIds: [l1, l2] }, ADMIN)
    expect(reordered.lessons.map((l) => l.id)).toEqual([l1, l2])
    const catalog = new LessonSetCatalogService(repo())
    expect((await catalog.usable()).map((set) => set.id)).toContain(created.id)
    expect((await catalog.get(created.id)).usable).toBe(true)
    const draft = await admin().create(
      { courseId: naveId, title: 'Rascunho', lessonIds: [l1] },
      ADMIN,
    )
    await admin().remove(draft.id)
    expect(await repo().find(draft.id)).toBeNull()
    // Os cursos Kids gravados para crianças fora do arquivo (o adulto fica de fora).
    const options = await admin().courses()
    expect(options.map((course) => course.title)).toEqual([
      'Curso antigo',
      'Nave Contra Asteroides',
    ])
    expect(options[1]?.lessons.map((lesson) => lesson.number)).toEqual([1, 2, 3])
  })

  test('as leituras das evidências com evidências de verdade, só pelo perfil e até o corte', async () => {
    const tables = [
      'xp_events',
      'coin_events',
      'user_badges',
      'gamification_profiles',
      'entitlements',
      'lesson_completions',
      'lesson_evidence',
      'quiz_attempts',
      'lesson_navigation',
      'kids_journey_earned',
    ]
    const counts = async () =>
      Promise.all(
        tables.map(
          async (table) =>
            (await conn.sql.unsafe(`select count(*)::int as n from members.${table}`))[0]?.n,
        ),
      )
    const before = await counts()

    const request = { institutionId: randomUUID(), lessonIds: [l2, l1, l3], profileIds: [bia, ana] }
    const response = await evidence().read(request)
    expect(parseLessonEvidenceResponse(response, request)).toEqual(response)
    expect(response.lessons[0]).toEqual({
      lessonId: l2,
      title: 'A nave atira',
      available: true,
      objectives: [
        { sectionId: s1, checkId: 'atira', label: 'A nave atira com o espaço', optional: false },
        { sectionId: s1, checkId: 'pontos', label: 'Conta os pontos', optional: false },
        { sectionId: s2, checkId: 'extra', label: 'Tiro duplo', optional: true },
      ],
      quizzes: 2,
    })
    const [biaFacts, anaFacts] = response.profiles
    expect(biaFacts?.lessons.every((l) => l.completedAt === null && l.verifications === 0)).toBe(
      true,
    )
    expect(anaFacts?.lessons[0]).toEqual({
      lessonId: l2,
      opened: true,
      completedAt: null,
      verifications: 6,
      lastVerificationAt: day(8).toISOString(),
      objectives: [
        { sectionId: s1, checkId: 'atira', passedAt: day(5).toISOString(), tries: 3 },
        { sectionId: s1, checkId: 'pontos', passedAt: day(8).toISOString(), tries: 5 },
        { sectionId: s2, checkId: 'extra', passedAt: null, tries: 1 },
      ],
      quiz: { passed: 2, scoreSum: 190, attempts: 4, passedAt: day(6).toISOString() },
    })
    expect(anaFacts?.lessons[1]?.completedAt).toBe(day(3).toISOString())
    expect(anaFacts?.lessons[2]?.completedAt).toBe(day(9).toISOString())
    const json = JSON.stringify(response)
    for (const secret of [
      'PROJETO-SECRETO',
      'REGRA-SECRETA',
      'RESPOSTA-SECRETA',
      'DICA-SECRETA',
      other,
    ])
      expect(json.includes(secret)).toBe(false)

    // O corte no dia 7: a verificação e a conclusão de depois ficam de fora.
    const cut = await evidence().read({ ...request, until: day(7).toISOString() })
    const anaCut = cut.profiles[1]
    expect(anaCut?.lessons[0]?.verifications).toBe(5)
    expect(anaCut?.lessons[0]?.objectives[1]).toEqual({
      sectionId: s1,
      checkId: 'pontos',
      passedAt: null,
      tries: 4,
    })
    expect(anaCut?.lessons[0]?.quiz).toEqual({
      passed: 2,
      scoreSum: 150,
      attempts: 3,
      passedAt: day(6).toISOString(),
    })
    expect(anaCut?.lessons[2]?.completedAt).toBeNull()

    // Aula de curso adulto no pedido: recusa antes de ler qualquer fato.
    let refused: unknown = null
    try {
      await evidence().read({ ...request, lessonIds: [l2, adultLesson] })
    } catch (error) {
      refused = error
    }
    expect((refused as { code?: string } | null)?.code).toBe('LESSON_EVIDENCE_INVALID')

    // Nada mexeu no ledger, nas conquistas, nas matrículas nem nas evidências.
    expect(await counts()).toEqual(before)
  })

  // Lote 19 (contrato `docs/familias-e-escolas/contratos/lote-19-area.md`, 6.1, 6.2 e 15.2).
  test('lote 19: as três leituras da linha do tempo, o skillFactsInLessons e o journey-levels', async () => {
    const { db } = conn
    // A parte concluída de Ana (conta nenhuma filtra) e a de um perfil que ninguém pergunta.
    await db.insert(lessonSectionProgress).values([
      {
        userId: ana,
        subjectKind: 'learner_profile' as const,
        accountId: randomUUID(),
        lessonId: l2,
        sectionId: s1,
        revision: 'r2',
        completedAt: day(6),
      },
      {
        userId: other,
        subjectKind: 'learner_profile' as const,
        accountId: account,
        lessonId: l2,
        sectionId: s1,
        revision: 'r2',
        completedAt: day(6),
      },
    ])
    await db.insert(kidsJourneyEarned).values({
      userId: ana,
      accountId: account,
      level: 'hacker',
      capabilities: [],
      policyVersion: 1,
      updatedAt: day(2),
    })
    const tables = [
      'xp_events',
      'coin_events',
      'user_badges',
      'gamification_profiles',
      'entitlements',
      'lesson_completions',
      'lesson_evidence',
      'lesson_section_progress',
      'quiz_attempts',
      'lesson_navigation',
      'kids_journey_earned',
    ]
    const counts = async () =>
      Promise.all(
        tables.map(
          async (table) =>
            (await conn.sql.unsafe(`select count(*)::int as n from members.${table}`))[0]?.n,
        ),
      )
    const before = await counts()

    const request = {
      institutionId: randomUUID(),
      lessonIds: [l2, l1, l3],
      profileIds: [ana],
      timelineSince: day(4, 0).toISOString(),
      skillsSince: day(1, 3).toISOString(),
    }
    const response = await evidence().read(request)
    expect(
      parseLessonEvidenceResponse(response, request, { timeline: true, skills: true }),
    ).toEqual(response)
    const profile = response.profiles[0]
    const ev = (
      n: number,
      hour: number,
      lessonId: string,
      kind: LessonEvidenceTimelineKind,
      passed: boolean,
    ) => ({
      at: day(n, hour).toISOString(),
      lessonId,
      kind,
      passed,
    })
    expect(profile?.timeline).toEqual([
      ev(4, 9, l2, 'verificou', false),
      // `results` que não é lista (a parte 1) e a parte 2 sem cumprir: os dois `false`.
      ev(4, 10, l2, 'verificou', false),
      ev(4, 10, l2, 'verificou', false),
      // Um item que não é objeto derruba o `bool_and`.
      ev(5, 10, l2, 'verificou', false),
      ev(6, 10, l2, 'verificou', true),
      ev(6, 10, l2, 'quiz', true),
      // O texto "true" passa, como no `r ->> 'passed' = 'true'` do lote 18.
      ev(8, 10, l2, 'verificou', true),
      ev(9, 10, l3, 'concluiu', true),
      ev(9, 10, l2, 'quiz', true),
    ])
    expect(profile?.timelineTruncated).toBe(false)
    // A parte concluída no dia 6 (a parte marca `passos`); os objetivos não marcam habilidade.
    expect(profile?.skills).toEqual([{ skill: 'passos', times: 1 }])
    const json = JSON.stringify(response)
    for (const secret of ['PROJETO-SECRETO', 'REGRA-SECRETA', 'RESPOSTA-SECRETA', other])
      expect(json.includes(secret)).toBe(false)

    // O teto: com `limit` 2, cada leitura traz no máximo 3 e marca o corte.
    const reader = new DrizzleLessonEvidenceRepository(conn.db)
    const tight = await reader.timeline({
      profileId: ana,
      lessonIds: [l2, l1, l3],
      quizBlocks: [
        { blockId: quizA, lessonId: l2 },
        { blockId: quizB, lessonId: l2 },
      ],
      since: day(1),
      until: NOW,
      limit: 2,
    })
    expect(tight.cut).toBe(true)
    expect(tight.rows.filter((row) => row.kind === 'verificou')).toHaveLength(3)

    // O skillFactsInLessons só lê as aulas pedidas e só o perfil pedido.
    const facts = await reader.skillFacts({
      profileId: ana,
      lessonIds: [l1],
      since: day(1),
      until: NOW,
    })
    expect(facts).toEqual({ lessons: [], completions: [], verifications: [], passedBefore: [] })

    // O posto guardado, pela PK; perfil sem linha não volta.
    const levels = await new DrizzleJourneyLevelsRepository(conn.db).levels([bia, ana])
    expect(levels).toEqual([{ profileId: ana, level: 'hacker' }])

    // Só leitura: nada mudou em nenhuma tabela.
    expect(await counts()).toEqual(before)
  })

  test('007: resultado ausente ou nulo não passa pelo bool_and; true textual legado continua aceito', async () => {
    const profileId = randomUUID()
    const tails = [
      { checkId: 'ausente' },
      { checkId: 'nulo', passed: null },
      { checkId: 'texto-invalido', passed: 'false' },
      { checkId: 'texto-legado', passed: 'true' },
      { checkId: 'booleano', passed: true },
    ]
    const start = day(6).getTime()
    await conn.db.insert(lessonEvidence).values(
      tails.map((tail, index) => ({
        id: randomUUID(),
        userId: profileId,
        subjectKind: 'learner_profile' as const,
        accountId: account,
        lessonId: l2,
        blockId: null,
        sectionId: s1,
        kind: 'section_project' as const,
        revision: 'r1',
        payload: {
          results: [{ checkId: 'valido', passed: true }, tail],
          project: { code: 'PROJETO-PRIVADO-007' },
          checks: [{ rule: 'REGRA-PRIVADA-007' }],
        },
        createdAt: new Date(start + index * 1000),
      })),
    )
    const response = await evidence().read({
      institutionId: randomUUID(),
      profileIds: [profileId],
      lessonIds: [l2],
      timelineSince: day(6, 0).toISOString(),
    })
    expect(response.profiles[0]?.timeline?.map((item) => item.passed)).toEqual([
      false,
      false,
      false,
      true,
      true,
    ])
    const projected = JSON.stringify(response)
    expect(projected).not.toContain('PROJETO-PRIVADO-007')
    expect(projected).not.toContain('REGRA-PRIVADA-007')
  })

  test('a aula arquivada como a sincronização faz e a aula apagada pelo deleteLesson de hoje', async () => {
    const set = await admin().create(
      { courseId: naveId, title: 'Para apagar', lessonIds: [l1, l3] },
      ADMIN,
    )
    await admin().update(set.id, { status: 'publicado' }, ADMIN)

    // A sincronização arquiva: `archived_at`, `is_published = false` (`course-sync.ts`).
    await conn.sql`update members.lessons set archived_at = ${NOW.toISOString()}, is_published = false where id = ${l3}`
    const archived = await admin().get(set.id)
    expect(archived.lessons).toEqual([
      { id: l1, number: 1, title: 'A nave se move', available: true },
      { id: l3, number: null, title: 'A nave acelera', available: false },
    ])
    expect(archived.issues).toEqual(['aula-fora-do-ar'])
    expect(archived.usable).toBe(false)
    const offline = await evidence().read({
      institutionId: randomUUID(),
      lessonIds: [l3],
      profileIds: [ana],
    })
    expect(offline.lessons[0]).toMatchObject({
      lessonId: l3,
      title: 'A nave acelera',
      available: false,
    })
    expect(offline.profiles[0]?.lessons[0]?.completedAt).toBeNull()

    // Apagar a aula pelo caminho de hoje não é recusado: a FK leva o item do conjunto junto.
    const deleted = await new DrizzleContentAdminRepository(conn.db).deleteLesson(l3)
    expect(deleted).toBe(true)
    const items =
      await conn.sql`select lesson_id from members.lesson_set_items where set_id = ${set.id}`
    expect(items.map((row) => row.lesson_id)).toEqual([l1])
    expect((await admin().get(set.id)).usable).toBe(true)
    const gone = await evidence().read({
      institutionId: randomUUID(),
      lessonIds: [l3],
      profileIds: [ana],
    })
    expect(gone.lessons[0]).toEqual({
      lessonId: l3,
      title: null,
      available: false,
      objectives: [],
      quizzes: 0,
    })
  })
  test('revisão: a aula de um módulo arquivado sai do ar no conjunto e nas evidências (a mesma régua)', async () => {
    const set = await admin().create(
      { courseId: naveId, title: 'Módulo arquivado', lessonIds: [l1] },
      ADMIN,
    )
    await conn.sql`update members.modules set archived_at = ${NOW.toISOString()} where id = ${naveModule}`
    try {
      const view = await admin().get(set.id)
      expect(view.lessons[0]?.available).toBe(false)
      expect(view.issues).toContain('aula-fora-do-ar')
      const read = await evidence().read({
        institutionId: randomUUID(),
        lessonIds: [l1],
        profileIds: [ana],
      })
      expect(read.lessons[0]).toMatchObject({ lessonId: l1, available: false, objectives: [] })
    } finally {
      await conn.sql`update members.modules set archived_at = null where id = ${naveModule}`
    }
  })
})
