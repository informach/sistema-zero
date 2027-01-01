import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleCourseEquivalenceRepository } from '../../src/infrastructure/persistence/drizzle/course-equivalence.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Jornada única (J4a) no PostgreSQL real, com as migrations oficiais 0249-0251: a distribuição
 * explícita de cada curso (origem e destino), o preenchimento e a compatibilidade com a versão que
 * ainda cria curso sem esses campos durante o deploy.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Distribuição dos cursos (Jornada única)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  // Como a versão anterior grava: sem origem nem destino.
  async function legacyCourse(
    audience: 'kids' | 'adult',
    learner: 'child' | 'parents' = 'child',
    metadata: Record<string, unknown> | null = null,
  ) {
    const id = randomUUID()
    await database.connection.sql`insert into members.courses
      (id, slug, title, audience, learner, status, metadata, created_at, updated_at)
      values (${id}, ${`distribuicao-${id}`}, 'Curso', ${audience}, ${learner}, 'draft',
        ${metadata === null ? null : JSON.stringify(metadata)}::jsonb, now(), now())`
    return id
  }
  async function distribution(id: string) {
    const [row] = await database.connection.sql<{ origin: string; destination: string | null }[]>`
      select origin, destination from members.courses where id = ${id}`
    return row
  }

  test('curso criado sem distribuição recebe o destino pelo público e pelo tipo de aluno', async () => {
    expect(await distribution(await legacyCourse('kids'))).toEqual({
      origin: 'app_specific',
      destination: 'kids',
    })
    expect(await distribution(await legacyCourse('adult'))).toEqual({
      origin: 'app_specific',
      destination: 'familia',
    })
    expect(await distribution(await legacyCourse('kids', 'parents'))).toEqual({
      origin: 'app_specific',
      destination: 'familia',
    })
  })

  test('o banco recusa origem e destino que não combinam', async () => {
    const id = await legacyCourse('kids')
    const refused = async (origin: string, destination: string | null) =>
      database.connection
        .sql`update members.courses set origin = ${origin}, destination = ${destination}
        where id = ${id}`.then(
        () => false,
        () => true,
      )
    expect(await refused('shared_journey', 'kids')).toBe(true)
    expect(await refused('journey_copy', 'kids')).toBe(true)
    expect(await refused('app_specific', null)).toBe(true)
    expect(await refused('escola', null)).toBe(true)
    expect(await refused('shared_journey', null)).toBe(false)
    // O curso da Jornada é o canônico: não vira curso adulto nem curso para pais.
    const { sql } = database.connection
    const changes = async (statement: Promise<unknown>) =>
      statement.then(
        () => true,
        () => false,
      )
    expect(await changes(sql`update members.courses set audience = 'adult' where id = ${id}`)).toBe(
      false,
    )
    const copy = await legacyCourse('adult')
    expect(
      await changes(
        sql`update members.courses set origin = 'journey_copy', destination = 'familia', audience = 'kids' where id = ${copy}`,
      ),
    ).toBe(false)
  })

  test('curso específico que muda de público ou de tipo de aluno troca de destino', async () => {
    const { sql } = database.connection
    const id = await legacyCourse('kids')
    await sql`update members.courses set learner = 'parents' where id = ${id}`
    expect(await distribution(id)).toEqual({ origin: 'app_specific', destination: 'familia' })
    await sql`update members.courses set learner = 'child' where id = ${id}`
    expect(await distribution(id)).toEqual({ origin: 'app_specific', destination: 'kids' })
    // Curso do Escola só muda pela edição explícita.
    await sql`update members.courses set destination = 'escola' where id = ${id}`
    await sql`update members.courses set learner = 'parents' where id = ${id}`
    expect(await distribution(id)).toEqual({ origin: 'app_specific', destination: 'escola' })
  })

  test('o currículo e o seed não compartilham novos cursos, a equivalência provada continua válida', async () => {
    const { sql } = database.connection
    const cited = await legacyCourse('kids')
    const canonical = await legacyCourse('kids')
    const copy = await legacyCourse('adult')
    const unproven = await legacyCourse('adult')
    const parents = await legacyCourse('kids', 'parents')
    const seeded = await legacyCourse('kids', 'child', { creatorSeed: { key: 'k' } })
    const cloned = await legacyCourse('kids', 'child', {
      creatorSeed: { key: 'k' },
      clonedFrom: 'jornada-k',
    })
    const [{ next } = { next: 1 }] = await sql<{ next: number }[]>`
      select coalesce(max(version), 0)::int + 1 as next from members.creator_journey_curriculum_revisions`
    await sql`insert into members.creator_journey_curriculum_revisions
      (version, previous_version, curriculum, curriculum_hash, kids_policy_version, source)
      values (${next}, ${next > 1 ? next - 1 : null},
        ${JSON.stringify({ stages: [{ base2dCourseId: cited, extras: [{ courseId: parents }] }] })}::jsonb,
        ${'b'.repeat(64)}, 1, 'kids_publication')`
    await sql`insert into members.course_equivalences
      (legacy_course_id, canonical_course_id, source, proof, proof_hash, recorded_by)
      values (${copy}, ${canonical}, 'content_mirror', '{}'::jsonb, ${'c'.repeat(64)}, 'prova J4')`
    // A regra única do banco (0250), a mesma da publicação da Jornada e da equivalência.
    await sql`select members.sync_course_distribution()`

    expect(await distribution(cited)).toEqual({ origin: 'app_specific', destination: 'kids' })
    expect(await distribution(canonical)).toEqual({ origin: 'shared_journey', destination: null })
    expect(await distribution(copy)).toEqual({ origin: 'journey_copy', destination: 'familia' })
    // A compra da cópia vale no canônico (J4c): a consulta das cópias pela equivalência.
    expect(
      await new DrizzleCourseEquivalenceRepository(database.connection.db).adultCopiesOf(canonical),
    ).toEqual([{ id: copy, slug: `distribuicao-${copy}` }])
    // Sem prova, a cópia continua específica do Família; curso para pais nunca é da Jornada.
    expect(await distribution(unproven)).toEqual({ origin: 'app_specific', destination: 'familia' })
    expect(await distribution(parents)).toEqual({ origin: 'app_specific', destination: 'familia' })
    // Nem o seed nem o seu clone concedem acesso em outro aplicativo.
    expect(await distribution(seeded)).toEqual({ origin: 'app_specific', destination: 'kids' })
    expect(await distribution(cloned)).toEqual({ origin: 'app_specific', destination: 'kids' })
  })

  test('J6: o curso preso à Jornada não muda de origem; o solto muda', async () => {
    const { db, sql } = database.connection
    const anchored = await legacyCourse('kids')
    const loose = await legacyCourse('kids')
    await sql`update members.courses set origin = 'shared_journey', destination = null
      where id in (${anchored}, ${loose})`
    // A última revisão do currículo cita o primeiro curso.
    const [{ next } = { next: 1 }] = await sql<{ next: number }[]>`
      select coalesce(max(version), 0)::int + 1 as next from members.creator_journey_curriculum_revisions`
    const curriculum = JSON.stringify({ stages: [{ base2dCourseId: anchored }] })
    await sql`insert into members.creator_journey_curriculum_revisions
      (version, previous_version, curriculum, curriculum_hash, kids_policy_version, source, created_at)
      values (${next}, ${next > 1 ? next - 1 : null}, ${curriculum}::jsonb,
        encode(sha256(convert_to(${curriculum}::jsonb::text, 'UTF8')), 'hex'), 1, 'kids_publication', now())`
    const content = new DrizzleContentAdminRepository(db)
    const courses = new DrizzleCourseRepository(db)
    const current = async (id: string) => {
      const course = await courses.findCourseById(id)
      if (!course) throw new Error('Curso ausente')
      return course
    }
    const refused = await content.updateCourse(await current(anchored), 'kids').then(
      () => null,
      (error: unknown) => error,
    )
    expect(refused instanceof Error && refused.message.includes('a origem dele não muda')).toBe(
      true,
    )
    expect(await distribution(anchored)).toEqual({ origin: 'shared_journey', destination: null })
    expect(await content.updateCourse(await current(loose), 'kids')).toBe(true)
    expect(await distribution(loose)).toEqual({ origin: 'app_specific', destination: 'kids' })
    // E volta para a Jornada pela escolha do cadastro.
    expect(await content.updateCourse(await current(loose), 'shared_journey')).toBe(true)
    expect(await distribution(loose)).toEqual({ origin: 'shared_journey', destination: null })
  })

  test('J7: depois da conversão, a vitrine adulta lê o canônico e a cópia leva a ele', async () => {
    const { db, sql } = database.connection
    const canonical = await legacyCourse('kids')
    const copy = await legacyCourse('adult')
    const lessonCopy = randomUUID()
    const lessonCanonical = randomUUID()
    await sql`update members.courses set status = 'published', origin = 'shared_journey', destination = null
      where id = ${canonical}`
    await sql`update members.courses set status = 'published', origin = 'journey_copy', destination = 'familia'
      where id = ${copy}`
    const proof = JSON.stringify({ maps: { lessons: { [lessonCopy]: lessonCanonical } } })
    await sql`insert into members.course_equivalences
      (legacy_course_id, canonical_course_id, source, proof, proof_hash, recorded_by)
      values (${copy}, ${canonical}, 'content_mirror', ${proof}::jsonb, ${'d'.repeat(64)}, 'prova J7')`
    const courses = new DrizzleCourseRepository(db)
    const equivalences = new DrizzleCourseEquivalenceRepository(db)
    const adultSlugs = async () =>
      (await courses.listPublishedCourses('adult')).map((course) => course.id)
    const [canonicalSlug] = await sql<
      { slug: string }[]
    >`select slug from members.courses where id = ${canonical}`
    const [copySlug] = await sql<
      { slug: string }[]
    >`select slug from members.courses where id = ${copy}`
    // Antes da conversão: a cópia na vitrine adulta, nenhum apelido, nenhum endereço novo.
    expect(await adultSlugs()).toContain(copy)
    expect(await adultSlugs()).not.toContain(canonical)
    expect(await courses.adultJourneyReading()).toEqual({ converted: false, aliases: new Map() })
    expect(await equivalences.movedJourneyCopy(copySlug!.slug)).toBeNull()
    expect(await equivalences.adultJourneyConverted()).toBe(false)
    // Uma conversão aplicada vira a chave.
    await sql`insert into members.journey_history_conversion_runs
      (id, state, equivalences, counts, pending, actor, applied_at)
      values (${randomUUID()}, 'applied', '[]'::jsonb, '{}'::jsonb, '[]'::jsonb, 'prova J7', now())`
    expect(await adultSlugs()).toContain(canonical)
    expect(await adultSlugs()).not.toContain(copy)
    expect((await courses.adultJourneyReading()).aliases.get(copySlug!.slug)).toBe(
      canonicalSlug!.slug,
    )
    expect(await equivalences.movedJourneyCopy(copySlug!.slug)).toEqual({
      courseSlug: canonicalSlug!.slug,
      lessons: { [lessonCopy]: lessonCanonical },
    })
    expect(await equivalences.adultJourneyConverted()).toBe(true)
    // A vitrine Kids não muda.
    expect((await courses.listPublishedCourses('kids')).map((course) => course.id)).toContain(
      canonical,
    )
    await sql`delete from members.journey_history_conversion_runs where actor = 'prova J7'`
  })
})
