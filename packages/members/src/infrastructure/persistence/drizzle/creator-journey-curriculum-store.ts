import { randomUUID } from 'node:crypto'
import type { CreatorJourneyCurriculum } from '@sistemazero/core/journey'
import { and, desc, eq, sql } from 'drizzle-orm'
import {
  adultCopiesByCanonical,
  translateCreatorCurriculum,
} from '../../../domain/journey-unification/curriculum-translation'
import { syncAdultJourneyCurriculum } from './adult-journey.repository'
import type { Database } from './db'
import {
  courseEquivalences,
  courses,
  creatorJourneyAdultSyncs,
  creatorJourneyCurriculumRevisions,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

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
export async function publishCreatorJourneyCurriculum(
  tx: Transaction,
  input: { curriculum: CreatorJourneyCurriculum; kidsPolicyVersion: number; now: Date },
): Promise<{ curriculumVersion: number; created: boolean; adult: CreatorJourneyAdultSyncOutcome }> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended('creator-journey-curriculum', 0))`,
  )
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
  const translated = translateCreatorCurriculum(
    input.curriculum,
    adultCopiesByCanonical(equivalences),
  )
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
