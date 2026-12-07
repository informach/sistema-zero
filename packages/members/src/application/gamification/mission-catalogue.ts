import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import type { CourseAudience } from '../../domain/course/course'
import type { EntitlementAggregate } from '../../domain/entitlement/entitlement.aggregate'
import { ESTUDIO_ACCESS_REF, type MissionAccessPredicate } from '../../domain/gamification/missions'
import {
  adultSharedJourneyEntitlement,
  courseEnrollments,
  NO_ADULT_JOURNEY_READING,
} from '../../domain/learning/course-enrollment'
import type { CourseRepository } from '../../domain/ports/course-repository.port'

/** Metadados e pedagogia compartilhados; active é V1 real e owner continua A, nunca C. */
export async function readMissionCatalogue(input: {
  owner: { userId: string; accountId: string | null }
  audience: CourseAudience
  privileged: boolean
  active: readonly EntitlementAggregate[]
  hasAccess: MissionAccessPredicate
  courses: Pick<
    CourseRepository,
    'listPublishedCourses' | 'findAccessibleCoursesBySlugs' | 'adultJourneyReading'
  >
  /** Trilhas por faixa (T8): as ferramentas de quem aprende (a faixa, o guardado e a Jornada). */
  capabilities: readonly CreatorCapability[]
}) {
  const { audience, privileged, active, courses, capabilities } = input,
    // Jornada única (J7): depois da conversão, o adulto tem o curso da Jornada no lugar da cópia.
    reading = audience === 'adult' ? await courses.adultJourneyReading() : NO_ADULT_JOURNEY_READING,
    selected = courseEnrollments(active, audience, reading.aliases),
    sharedForAdult = (course: { origin?: string | null }) =>
      audience === 'adult' && course.origin === 'shared_journey',
    candidates =
      privileged || selected.master
        ? await courses.listPublishedCourses(audience)
        : await courses.findAccessibleCoursesBySlugs([...selected.bySlug.keys()])
  if (!privileged && selected.master && selected.bySlug.size) {
    const present = new Set(candidates.map((course) => course.slug)),
      missing = [...selected.bySlug.keys()].filter((slug) => !present.has(slug))
    if (missing.length) candidates.push(...(await courses.findAccessibleCoursesBySlugs(missing)))
  }
  const matching = candidates.filter(
      (course) =>
        course.modality === 'recorded' &&
        !(reading.converted && course.origin === 'journey_copy') &&
        (course.audience === audience ||
          (sharedForAdult(course) &&
            reading.converted &&
            (privileged || adultSharedJourneyEntitlement(course.slug, active, reading) !== null))),
    ),
    // Trilhas por faixa (T7): nenhum curso é travado pela posição na Jornada.
    courseSlugs = matching.map((course) => course.slug)
  return {
    courseSlugs,
    freeCreation: capabilities.includes('studio') && input.hasAccess(ESTUDIO_ACCESS_REF),
  }
}
