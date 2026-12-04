/**
 * Jornada única (J1): inventário e equivalências das cópias `-adulto`.
 *
 *   JORNADA_UNICA_DATABASE_URL=... bun scripts/jornada-unica.ts inventory
 *   JORNADA_UNICA_DATABASE_URL=... bun scripts/jornada-unica.ts inventory --holders
 *   JORNADA_UNICA_DATABASE_URL=... bun scripts/jornada-unica.ts apply-equivalences \
 *     --expect-database <nome> --actor <quem>
 *
 * `inventory` só lê: políticas, cursos adultos (cópias e avulsos), prova de equivalência de cada
 * cópia, fatos de aluno e direitos por curso. `--holders` acrescenta os ids dos direitos (sem
 * e-mail nem nome) para a conferência da transição da comunidade adulta.
 * `apply-equivalences` grava só as provas válidas, de forma idempotente. Sem URL explícita não
 * roda; sem `--expect-database` igual ao banco da URL não escreve nada.
 */
import {
  type CourseEquivalenceProof,
  type EquivalenceRefusal,
  expectedCanonicalSlug,
  proveCourseEquivalence,
} from '../src/domain/journey-unification/course-equivalence'
import {
  CourseEquivalenceConflictError,
  DrizzleCourseEquivalenceRepository,
} from '../src/infrastructure/persistence/drizzle/course-equivalence.repository'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'

const args = process.argv.slice(2)
const command = args.shift() ?? 'inventory'
if (!['inventory', 'apply-equivalences'].includes(command))
  throw new Error('Use inventory | apply-equivalences.')
const options = new Map<string, string>()
while (args.length) {
  const name = args.shift()!
  if (!['--expect-database', '--actor', '--holders'].includes(name) || options.has(name))
    throw new Error(`Argumento inválido: ${name}`)
  if (name === '--holders') options.set(name, 'true')
  else {
    const value = args.shift()
    if (!value || value.startsWith('--')) throw new Error(`Falta o valor de ${name}`)
    options.set(name, value)
  }
}

const databaseUrl = process.env.JORNADA_UNICA_DATABASE_URL?.trim()
if (!databaseUrl) throw new Error('Defina JORNADA_UNICA_DATABASE_URL explicitamente.')
const target = new URL(databaseUrl)
if (!['postgres:', 'postgresql:'].includes(target.protocol))
  throw new Error('A URL deve ser PostgreSQL.')
const databaseName = decodeURIComponent(target.pathname.slice(1))
if (command === 'apply-equivalences') {
  if (options.get('--expect-database') !== databaseName)
    throw new Error(
      'Confirme o nome exato do banco com --expect-database. Nenhuma escrita foi feita.',
    )
  if (!options.get('--actor')) throw new Error('Informe --actor (quem grava as provas).')
}

/** Tabelas de fatos por aula e por curso. A coluna de ligação é conferida no próprio banco. */
const LESSON_FACT_TABLES = [
  'lesson_navigation',
  'lesson_section_progress',
  'lesson_block_progress',
  'learning_attempts',
  'lesson_completions',
  'lesson_progress',
  'quiz_attempts',
  'studio_submissions',
  'lesson_evidence',
  'lesson_material_downloads',
] as const
const COURSE_FACT_TABLES = [
  'certificates_issued',
  'course_ratings',
  'learning_course_ratings',
  'creator_journey_course_grants',
] as const

const connection = createDbConnection(databaseUrl, {
  max: 2,
  ssl: process.env.DATABASE_SSL === 'true',
  statementTimeoutMs: 120_000,
})
const { sql } = connection

async function columnsOf(table: string) {
  const rows = await sql<{ column_name: string }[]>`
    select column_name from information_schema.columns
    where table_schema = 'members' and table_name = ${table}`
  return new Set(rows.map((row) => row.column_name))
}

/** Tabelas que não puderam ser contadas: vão para o relatório, nunca somem caladas. */
const skippedTables: string[] = []

async function factCounts(courseIds: string[]) {
  const counts = new Map<string, Record<string, { rows: number; people: number }>>()
  const add = (courseId: string, table: string, rows: number, people: number) => {
    const entry = counts.get(courseId) ?? {}
    entry[table] = { rows, people }
    counts.set(courseId, entry)
  }
  if (!courseIds.length) return counts
  type Row = { course_id: string; rows: string; people: string }
  for (const table of LESSON_FACT_TABLES) {
    const columns = await columnsOf(table)
    if (!columns.has('user_id')) {
      skippedTables.push(table)
      continue
    }
    // O curso vem do próprio fato ou, quando falta (coluna opcional), da aula ou do bloco.
    const courseOf = columns.has('course_id')
      ? columns.has('lesson_id')
        ? sql`coalesce(f.course_id, l.course_id)`
        : sql`f.course_id`
      : sql`l.course_id`
    const join = columns.has('lesson_id')
      ? sql`left join members.lessons l on l.id = f.lesson_id`
      : columns.has('block_id')
        ? sql`left join members.lesson_blocks b on b.id = f.block_id left join members.lessons l on l.id = b.lesson_id`
        : null
    if (!join && !columns.has('course_id')) {
      skippedTables.push(table)
      continue
    }
    const rows = await sql<Row[]>`
      select ${courseOf} as course_id, count(*) as rows, count(distinct f.user_id) as people
      from ${sql('members')}.${sql(table)} f ${join ?? sql``}
      where ${courseOf} = any(${courseIds}::uuid[])
      group by 1`
    for (const row of rows) add(row.course_id, table, Number(row.rows), Number(row.people))
  }
  for (const table of COURSE_FACT_TABLES) {
    const columns = await columnsOf(table)
    // Tabelas nativas guardam o dono em subject_id; as antigas, em user_id.
    const owner = columns.has('user_id')
      ? 'user_id'
      : columns.has('subject_id')
        ? 'subject_id'
        : null
    if (!columns.has('course_id') || !owner) {
      skippedTables.push(table)
      continue
    }
    const rows = await sql<Row[]>`
      select course_id, count(*) as rows, count(distinct ${sql(owner)}) as people
      from ${sql('members')}.${sql(table)}
      where course_id = any(${courseIds}::uuid[]) group by course_id`
    for (const row of rows) add(row.course_id, table, Number(row.rows), Number(row.people))
  }
  const xp = await sql<{ source_id: string; rows: string; people: string }[]>`
    select source_id, count(*) as rows, count(distinct user_id) as people
    from members.xp_events
    where source_type in ('course_complete', 'course_showcased')
      and source_id = any(${courseIds}::uuid[])
    group by source_id`
  for (const row of xp) add(row.source_id, 'xp_events_course', Number(row.rows), Number(row.people))
  return counts
}

async function rightsBySlug(slugs: string[], holders: boolean) {
  const rows = await sql<
    {
      id: string
      course_ref: string
      status: string
      source_kind: string
      user_id: string
      granted_at: Date
      expires_at: Date | null
      revoked_at: Date | null
    }[]
  >`
    select id, course_ref, status, source_kind, user_id, granted_at, expires_at, revoked_at
    from members.entitlements
    where access_type = 'course' and course_ref = any(${slugs}::text[])
    order by course_ref, granted_at`
  const now = Date.now()
  const result = new Map<string, unknown>()
  for (const slug of slugs) {
    const own = rows.filter((row) => row.course_ref === slug)
    if (!own.length) continue
    const vigentes = own.filter(
      (row) =>
        row.status === 'active' &&
        !row.revoked_at &&
        (!row.expires_at || row.expires_at.getTime() > now),
    )
    result.set(slug, {
      total: own.length,
      pessoas: new Set(own.map((row) => row.user_id)).size,
      vigentes: vigentes.length,
      porOrigem: Object.fromEntries(
        [...new Set(own.map((row) => row.source_kind))].map((kind) => [
          kind,
          own.filter((row) => row.source_kind === kind).length,
        ]),
      ),
      porEstado: Object.fromEntries(
        [...new Set(own.map((row) => row.status))].map((status) => [
          status,
          own.filter((row) => row.status === status).length,
        ]),
      ),
      primeiraConcessao: own[0]?.granted_at.toISOString(),
      ...(holders
        ? {
            direitos: own.map((row) => ({
              entitlementId: row.id,
              estado: row.status,
              origem: row.source_kind,
              inicio: row.granted_at.toISOString(),
              fim: row.expires_at?.toISOString() ?? null,
              revogadoEm: row.revoked_at?.toISOString() ?? null,
            })),
          }
        : {}),
    })
  }
  return result
}

try {
  const repo = new DrizzleCourseEquivalenceRepository(connection.db)
  const adult = await repo.listAdultCourses()
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const mirrorOf = (course: (typeof adult)[number]) => {
    const mirror = course.metadata?.contentMirror
    // `null` e ausência são a mesma coisa: curso sem mapa de cópia.
    return mirror === undefined || mirror === null ? null : (mirror as { sourceCourseId?: unknown })
  }
  const sourceOf = (course: (typeof adult)[number]) => {
    const id = mirrorOf(course)?.sourceCourseId
    return typeof id === 'string' && UUID.test(id) ? id.toLowerCase() : null
  }
  const canonicalIds = [...new Set(adult.map(sourceOf).filter((id): id is string => id !== null))]
  const canonical = await repo.findCourses(canonicalIds)
  const lessonsByCourse = await repo.lessonIdsByCourse(adult.map((course) => course.id))
  const current = await repo.currentIds([...adult.map((course) => course.id), ...canonicalIds])
  const proven: CourseEquivalenceProof[] = []
  const pending: {
    legacyCourseId: string
    slug: string
    reason: EquivalenceRefusal | 'canonical_missing' | 'source_invalid'
  }[] = []
  for (const course of adult) {
    const mirror = mirrorOf(course)
    if (mirror === null) continue
    const sourceId = sourceOf(course)
    if (!sourceId) {
      pending.push({ legacyCourseId: course.id, slug: course.slug, reason: 'source_invalid' })
      continue
    }
    const source = canonical.get(sourceId)
    if (!source) {
      pending.push({ legacyCourseId: course.id, slug: course.slug, reason: 'canonical_missing' })
      continue
    }
    const result = proveCourseEquivalence({
      legacy: course,
      canonical: source,
      legacyLessonIds: lessonsByCourse.get(course.id) ?? [],
      current: {
        canonical: current.get(source.id) ?? {},
        legacy: current.get(course.id) ?? {},
      },
    })
    if (result.ok) proven.push(result.proof)
    else pending.push({ legacyCourseId: course.id, slug: course.slug, reason: result.reason })
  }

  if (command === 'apply-equivalences') {
    const actor = options.get('--actor')!
    const receipts = []
    for (const proof of proven) {
      // Uma prova que mudou depois de gravada não interrompe as outras: vira "conflict".
      let outcome: 'recorded' | 'unchanged' | 'conflict'
      try {
        outcome = await repo.record(proof, actor)
      } catch (error) {
        if (!(error instanceof CourseEquivalenceConflictError)) throw error
        outcome = 'conflict'
      }
      receipts.push({
        legacyCourseId: proof.legacyCourseId,
        canonicalCourseId: proof.canonicalCourseId,
        outcome,
      })
    }
    console.log(JSON.stringify({ database: databaseName, receipts, pending }, null, 2))
  } else {
    const [adultPolicy] = await sql<
      { version: number; has_curriculum: boolean; updated_at: Date }[]
    >`
      select version, (policy -> 'curriculum') is not null as has_curriculum, updated_at
      from members.adult_journey_policy`
    const [kidsPolicy] = await sql<
      { version: number; phase: string; has_curriculum: boolean; updated_at: Date }[]
    >`
      select version, phase, (policy -> 'curriculum') is not null as has_curriculum, updated_at
      from members.kids_journey_policy`
    const facts = await factCounts(adult.map((course) => course.id))
    const rights = await rightsBySlug(
      adult.map((course) => course.slug),
      options.has('--holders'),
    )
    const recorded = new Map(
      (await repo.listEquivalences()).map((row) => [row.legacyCourseId, row]),
    )
    const report = {
      database: databaseName,
      geradoEm: new Date().toISOString(),
      politicas: { adulto: adultPolicy ?? null, kids: kidsPolicy ?? null },
      resumo: {
        cursosAdultos: adult.length,
        copiasComMapa: proven.length + pending.length,
        copiasProvadas: proven.length,
        copiasPendentes: pending.length,
        avulsosSemMapa: adult.filter((course) => mirrorOf(course) === null).length,
        equivalenciasGravadas: recorded.size,
      },
      cursos: adult.map((course) => {
        const proof = proven.find((item) => item.legacyCourseId === course.id.toLowerCase())
        const refusal = pending.find((item) => item.legacyCourseId === course.id)
        return {
          id: course.id,
          slug: course.slug,
          learner: course.learner,
          origemEsperadaPeloSlug: expectedCanonicalSlug(course.slug),
          equivalencia: proof
            ? {
                canonico: proof.canonicalCourseId,
                aulasSemMapa: proof.unmappedLegacyLessonIds.length,
                itensAmbiguos: Object.values(proof.ambiguousLegacyIds).flat().length,
                entradasAntigasDescartadas: Object.values(proof.staleEntries).reduce(
                  (a, b) => a + b,
                  0,
                ),
                gravada: recorded.has(course.id),
              }
            : refusal
              ? { pendente: refusal.reason }
              : { semCopia: 'curso adulto sem mapa de cópia: decisão editorial na transição' },
          fatos: facts.get(course.id) ?? {},
          direitos: rights.get(course.slug) ?? null,
        }
      }),
      tabelasNaoContadas: skippedTables,
      observacoes: [
        'Contas de teste não ficam no Members: conferir com a lista de exclusões do Payments antes de conciliar.',
        'Origem "manual" é concessão; "payment" é compra; "subscription" é assinatura.',
        'Fatos em aulas sem mapa ficam pendentes; nada é atribuído por aproximação.',
      ],
    }
    console.log(JSON.stringify(report, null, 2))
  }
} finally {
  await connection.close()
}
