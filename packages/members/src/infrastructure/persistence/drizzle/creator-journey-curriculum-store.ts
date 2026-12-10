import type { CreatorJourneyCurriculum } from '@sistemazero/core/journey'
import { and, desc, eq, sql } from 'drizzle-orm'
import {
  adultCopiesByCanonical,
  translateCreatorCurriculum,
} from '../../../domain/journey-unification/curriculum-translation'
import type { Database } from './db'
import { courseEquivalences, courses, creatorJourneyCurriculumRevisions } from './schema'

/**
 * Lote FK (07/12/2026): a publicação da Jornada (que gravava a fonte única e levava o currículo à
 * Jornada adulta) saiu com os editores. Ficam as leituras da conversão do histórico (J5).
 */

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** A trava da fonte curricular: a conversão do histórico (J5c) passa por ela. */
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
