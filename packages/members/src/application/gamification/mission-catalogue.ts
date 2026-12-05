import type { CourseAudience } from '../../domain/course/course'
import type { EntitlementReadModel } from '../../domain/entitlement/entitlement-read-model'
import { independentCourseAccessReason } from '../../domain/entitlement/independent-course-access'
import { ESTUDIO_ACCESS_REF, type MissionAccessPredicate } from '../../domain/gamification/missions'
import {
  adultJourneyCopySlugs,
  adultSharedJourneyEntitlement,
  courseEnrollments,
  NO_ADULT_JOURNEY_READING,
} from '../../domain/learning/course-enrollment'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import { journeyLockViews } from '../journey-course-locking/journey-course-locking'
import type { KidsJourneyQueryService } from '../kids-journey/kids-journey-query.service'

/** Metadados e pedagogia compartilhados; active é V1 real e owner continua A, nunca C. */
export async function readMissionCatalogue(input: {
  owner: { userId: string; accountId: string | null }
  audience: CourseAudience
  privileged: boolean
  active: readonly EntitlementReadModel[]
  hasAccess: MissionAccessPredicate
  now: () => Date
  courses: Pick<
    CourseRepository,
    'listPublishedCourses' | 'findAccessibleCoursesBySlugs' | 'adultJourneyReading'
  >
  kids: Pick<KidsJourneyQueryService, 'get' | 'courseState'>
  adult: Pick<AdultJourneyService, 'get' | 'courseState'>
}) {
  const { owner, audience, privileged, active, courses } = input,
    capabilities =
      audience === 'kids'
        ? (await input.kids.get(owner)).earned.capabilities
        : (await input.adult.get(owner.userId, privileged)).capabilities,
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
    ids = matching.map((course) => course.id),
    state = privileged
      ? null
      : audience === 'kids'
        ? await input.kids.courseState(owner, ids)
        : await input.adult.courseState(owner.userId, ids),
    locks = journeyLockViews(matching, state?.locks ?? null),
    courseSlugs = matching
      .filter(
        (course) =>
          privileged ||
          (sharedForAdult(course)
            ? adultJourneyCopySlugs(course.slug, reading)
            : [course.slug]
          ).some((slug) => independentCourseAccessReason(slug, active, input.now())) ||
          locks.get(course.id)?.locked === false,
      )
      .map((course) => course.slug)
  return {
    courseSlugs,
    freeCreation: capabilities.includes('studio') && input.hasAccess(ESTUDIO_ACCESS_REF),
  }
}
