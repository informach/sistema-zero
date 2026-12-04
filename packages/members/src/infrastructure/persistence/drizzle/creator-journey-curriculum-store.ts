import { randomUUID } from 'node:crypto'
import type { CreatorJourneyCurriculum } from '@sistemazero/core/journey'
import { and, desc, eq, sql } from 'drizzle-orm'
import {
  adultCopiesByCanonical,
  translateCreatorCurriculum,
} from '../../../domain/journey-unification/curriculum-translation'
import { KidsJourneyCatalogBusyError } from '../../../domain/kids-journey/kids-journey.errors'
import { syncAdultJourneyCurriculum } from './adult-journey.repository'
import type { Database } from './db'
import { lockUnavailable } from './kids-journey-catalog-fence'
import {
  courseEquivalences,
  courses,
  creatorJourneyAdultSyncs,
  creatorJourneyCurriculumRevisions,
  journeyHistoryConversionRuns,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** A trava da fonte curricular: publicação e conversão do histórico (J5c) passam por ela. */
export async function lockCreatorJourneyCurriculum(tx: Transaction) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended('creator-journey-curriculum', 0))`,
  )
}

/** A última revisão do currículo da fonte única, se houver. */
export async function latestCreatorJourneyCurriculum(
  tx: Transaction,
): Promise<{ version: number; curriculum: CreatorJourneyCurriculum } | undefined> {
  const [row] = await tx
    .select({
      version: creatorJourneyCurriculumRevisions.version,
      curriculum: creatorJourneyCurriculumRevisions.curriculum,
    })
    .from(creatorJourneyCurriculumRevisions)
    .orderBy(desc(creatorJourneyCurriculumRevisions.version))
    .limit(1)
  return row
}

/**
 * Jornada única (J5c): com uma conversão do histórico aplicada, os fatos dos adultos estão nos
 * cursos canônicos e a Jornada adulta cita os mesmos ids da fonte única, sem tradução.
 */
export async function adultJourneyIsCanonical(tx: Transaction): Promise<boolean> {
  const [row] = await tx
    .select({ id: journeyHistoryConversionRuns.id })
    .from(journeyHistoryConversionRuns)
    .where(eq(journeyHistoryConversionRuns.state, 'applied'))
    .limit(1)
  return row !== undefined
}

/** O currículo da fonte única traduzido para as cópias `-adulto` (antes da conversão). */
export async function translateForAdultCopies(
  tx: Transaction,
  curriculum: CreatorJourneyCurriculum,
) {
  const equivalences = await tx
    .select({
      legacyCourseId: courseEquivalences.legacyCourseId,
      canonicalCourseId: courseEquivalences.canonicalCourseId,
    })
    .from(courseEquivalences)
    // Só cópias que a Jornada adulta aceita: cursos adultos gravados (a regra da validação adulta).
    .innerJoin(
      courses,
      and(
        eq(courses.id, courseEquivalences.legacyCourseId),
        eq(courses.audience, 'adult'),
        eq(courses.modality, 'recorded'),
      ),
    )
  return translateCreatorCurriculum(curriculum, adultCopiesByCanonical(equivalences))
}

export type CreatorJourneyAdultSyncOutcome =
  | { outcome: 'synced' | 'unchanged'; adultPolicyVersion: number }
  | { outcome: 'pending_equivalence'; missingCourseIds: string[] }
  | { outcome: 'pending_adult_policy' }

/**
 * Jornada única (J3): grava o currículo publicado na fonte única e o leva à Jornada adulta, na
 * transação da publicação Kids (que já segura a trava exclusiva da política e a cerca do catálogo).
 * - Currículo igual ao da última revisão não cria revisão nova (o hash é do PostgreSQL).
 * - A Jornada adulta recebe a revisão traduzida pelas equivalências provadas; faltando prova, ela
 *   fica como está e o recibo lista os cursos sem equivalência.
 */
/**
 * Jornada única (J4): aplica a regra única da distribuição (`members.sync_course_distribution()`,
 * migration 0250). Na publicação, a transação já segura a trava SHARE da cerca do catálogo; a
 * ROW EXCLUSIVE de `courses` é pedida sem esperar (NOWAIT), porque esperar segurando a cerca pode
 * travar com outra transação que também a segura. Ocupado vira o erro de catálogo ocupado.
 */
export async function syncCourseDistribution(tx: Transaction, opts: { nowait: boolean }) {
  if (opts.nowait) {
    try {
      await tx.execute(sql`lock table ${courses} in row exclusive mode nowait`)
    } catch (error) {
      if (lockUnavailable(error)) throw new KidsJourneyCatalogBusyError()
      throw error
    }
  }
  await tx.execute(sql`select members.sync_course_distribution()`)
}

export async function publishCreatorJourneyCurriculum(
  tx: Transaction,
  input: { curriculum: CreatorJourneyCurriculum; kidsPolicyVersion: number; now: Date },
): Promise<{ curriculumVersion: number; created: boolean; adult: CreatorJourneyAdultSyncOutcome }> {
  await lockCreatorJourneyCurriculum(tx)
  const json = JSON.stringify(input.curriculum)
  const [hashed] = await tx.execute<{ hash: string }>(
    sql`select encode(sha256(convert_to(${json}::jsonb::text, 'UTF8')), 'hex') as hash`,
  )
  const [latest] = await tx
    .select({
      version: creatorJourneyCurriculumRevisions.version,
      hash: creatorJourneyCurriculumRevisions.curriculumHash,
    })
    .from(creatorJourneyCurriculumRevisions)
    .orderBy(desc(creatorJourneyCurriculumRevisions.version))
    .limit(1)
  let curriculumVersion = latest?.version ?? 0
  const created = latest?.hash !== hashed?.hash
  if (created) {
    curriculumVersion += 1
    await tx.execute(sql`
      insert into ${creatorJourneyCurriculumRevisions}
        (version, previous_version, curriculum, curriculum_hash, kids_policy_version, source, created_at)
      values (${curriculumVersion}, ${latest?.version ?? null}, ${json}::jsonb,
        encode(sha256(convert_to(${json}::jsonb::text, 'UTF8')), 'hex'),
        ${input.kidsPolicyVersion}, 'kids_publication', ${input.now.toISOString()}::timestamptz)`)
  }
  // Curso citado pela primeira vez no currículo passa a ser da Jornada compartilhada.
  await syncCourseDistribution(tx, { nowait: true })

  // Depois da conversão do histórico (J5c), a Jornada adulta recebe o currículo como está.
  const translated = (await adultJourneyIsCanonical(tx))
    ? ({ ok: true, curriculum: input.curriculum } as const)
    : await translateForAdultCopies(tx, input.curriculum)
  let adult: CreatorJourneyAdultSyncOutcome
  if (!translated.ok)
    adult = { outcome: 'pending_equivalence', missingCourseIds: translated.missingCourseIds }
  else {
    const synced = await syncAdultJourneyCurriculum(tx, translated.curriculum, input.now)
    adult =
      synced.state === 'no_policy'
        ? { outcome: 'pending_adult_policy' }
        : {
            outcome: synced.state === 'changed' ? 'synced' : 'unchanged',
            adultPolicyVersion: synced.version,
          }
  }
  await tx.insert(creatorJourneyAdultSyncs).values({
    id: randomUUID(),
    curriculumVersion,
    outcome: adult.outcome,
    adultPolicyVersion:
      adult.outcome === 'synced' || adult.outcome === 'unchanged' ? adult.adultPolicyVersion : null,
    missingCourseIds: adult.outcome === 'pending_equivalence' ? adult.missingCourseIds : [],
    createdAt: input.now,
  })
  return { curriculumVersion, created, adult }
}
