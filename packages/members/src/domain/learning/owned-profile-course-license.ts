import type { ResourceRef } from '@sistemazero/core/access-rights'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { licenseCoverage } from '../access-rights/access-decision'
import { type GrantEvidence, GrantEvidenceSchema } from '../access-rights/access-facts'
import type { Course } from '../course/course'
import { isSchoolCourse } from '../course/course-distribution'
import {
  type LearningCourseLicenseCoverage,
  learningCoursePeriodForCoverage,
} from './learning-course-period'

export type OwnedProfileCourse = Pick<
  Course,
  'id' | 'status' | 'origin' | 'destination' | 'modality'
>

export function ownedProfileCourseResources(course: OwnedProfileCourse): readonly ResourceRef[] {
  if (course.modality !== 'recorded' || isSchoolCourse(course)) return []
  return [
    { kind: 'course', courseId: course.id },
    ...(course.origin === 'shared_journey'
      ? [{ kind: 'journey' as const, audience: 'kids' as const }]
      : []),
  ]
}

/** Ownership grants no institutional delegation. A catalog grant needs current publication. */
export function ownedProfileCourseLicenseCoverage(
  profileId: string,
  course: OwnedProfileCourse,
  evidence: readonly GrantEvidence[],
  at: Date,
): LearningCourseLicenseCoverage {
  const eligible = evidence.filter(
    (item) =>
      item.grant.beneficiary.kind !== 'institution' &&
      item.grant.source.kind !== 'institution_link' &&
      item.grant.source.kind !== 'institution_contract' &&
      (course.status === 'published' || item.grant.resource.kind !== 'digital_catalog'),
  )
  let unavailable = false
  for (const resource of ownedProfileCourseResources(course)) {
    const coverage = licenseCoverage({ profileId, resource, action: 'read' }, eligible, at)
    if (coverage.state === 'unavailable') unavailable = true
    if (coverage.state === 'covered')
      return { ...coverage, period: learningCoursePeriodForCoverage(coverage) }
  }
  return { state: unavailable ? 'unavailable' : 'not_covered' }
}

/** Bounded inventory, indexed once; published catalogs do not re-evaluate every grant per course. */
export class OwnedProfileCourseLicenseSnapshot {
  private readonly catalog: GrantEvidence[] = []
  private readonly journey: GrantEvidence[] = []
  private readonly direct = new Map<string, GrantEvidence[]>()

  private constructor(
    private readonly profileId: string,
    evidence: readonly GrantEvidence[],
  ) {
    for (const item of evidence) {
      if (
        item.grant.beneficiary.kind === 'institution' ||
        item.grant.source.kind === 'institution_link' ||
        item.grant.source.kind === 'institution_contract'
      )
        continue
      const resource = item.grant.resource
      if (resource.kind === 'digital_catalog') this.catalog.push(item)
      else if (resource.kind === 'journey' && resource.audience === 'kids') this.journey.push(item)
      else if (resource.kind === 'course') {
        const group = this.direct.get(resource.courseId) ?? []
        group.push(item)
        this.direct.set(resource.courseId, group)
      }
    }
  }

  static capture(profileId: string, evidence: readonly GrantEvidence[]) {
    const identity = IdentityUuidSchema.safeParse(profileId),
      facts = z.array(GrantEvidenceSchema).max(1000).safeParse(evidence)
    return identity.success &&
      facts.success &&
      new Set(facts.data.map((item) => item.grant.id)).size === facts.data.length
      ? new OwnedProfileCourseLicenseSnapshot(identity.data, facts.data)
      : null
  }

  get directCourseIds(): readonly string[] {
    return [...this.direct.keys()].sort()
  }
  get includesPublishedCourses() {
    return this.catalog.length > 0 || this.journey.length > 0
  }

  projectCourses(courses: readonly OwnedProfileCourse[], at: Date) {
    const result = new Map<string, LearningCourseLicenseCoverage>(),
      rawCatalog = licenseCoverage(
        {
          profileId: this.profileId,
          resource: { kind: 'digital_catalog', audience: 'family' },
          action: 'read',
        },
        this.catalog,
        at,
      ),
      catalog: LearningCourseLicenseCoverage =
        rawCatalog.state === 'covered'
          ? { ...rawCatalog, period: learningCoursePeriodForCoverage(rawCatalog) }
          : rawCatalog,
      shared = courses.find(
        (course) =>
          course.origin === 'shared_journey' && ownedProfileCourseResources(course).length,
      ),
      journey = shared
        ? ownedProfileCourseLicenseCoverage(this.profileId, shared, this.journey, at)
        : null
    for (const course of courses) {
      if (!ownedProfileCourseResources(course).length) continue
      const direct = this.direct.get(course.id)
      if (direct) {
        result.set(
          course.id,
          ownedProfileCourseLicenseCoverage(
            this.profileId,
            course,
            [...this.catalog, ...this.journey, ...direct],
            at,
          ),
        )
        continue
      }
      const publishedCatalog = course.status === 'published' ? catalog : null,
        sharedJourney = course.origin === 'shared_journey' ? journey : null,
        coverage =
          publishedCatalog?.state === 'covered'
            ? publishedCatalog
            : sharedJourney?.state === 'covered'
              ? sharedJourney
              : publishedCatalog?.state === 'unavailable' || sharedJourney?.state === 'unavailable'
                ? { state: 'unavailable' as const }
                : { state: 'not_covered' as const }
      result.set(course.id, coverage)
    }
    return result
  }
}
