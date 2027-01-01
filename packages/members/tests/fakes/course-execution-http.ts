/**
 * Dublê de transporte para os cenários HTTP V1 existentes. A coorte destas fixtures é declarada
 * pelo buildApp; isto não qualifica origem financeira, concorrência SQL ou autoridade Auth.
 * Essas fronteiras usam os testes SQL próprios e o probe Auth/Members real da E6/E7.
 */
import { releaseView } from '@sistemazero/core/course-tools'
import { ForbiddenError } from '@sistemazero/core/http'
import { LearningOwnReadReceiptSchema } from '@sistemazero/core/learning-identity'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { toCertificateView } from '../../src/application/mappers/views'
import { isCourseAccessible } from '../../src/domain/course/course'
import {
  CertificateBlockNotFoundError,
  CertificateRevokedError,
  ContentNotFoundError,
  CourseNotFoundError,
} from '../../src/domain/course/course.errors'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { captureLearningStorageWindow } from '../../src/domain/learning/learning-storage-window'
import type { CertificateRepository } from '../../src/domain/ports/certificate-repository.port'
import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type { MembersRoutesDeps } from '../../src/interfaces/http/routes/members.routes'

type Legacy = Pick<
  MembersRoutesDeps,
  | 'listMyCourses'
  | 'getMyCourse'
  | 'getProgress'
  | 'getCourseRating'
  | 'saveCourseRating'
  | 'getCertificate'
  | 'issueCertificate'
  | 'resolveAttachment'
  | 'resolveEbook'
  | 'recordMaterialDownload'
>
export function createCourseExecutionHttpFixture(input: {
  legacy: Legacy
  courses: CourseRepository
  certificates: CertificateRepository
  clock: () => Date
  materialActors: MembersRoutesDeps['courseExecution']['materialActors']
  parentCatalog: MembersRoutesDeps['courseExecution']['parentCatalog']
  downloads?: MembersRoutesDeps['courseExecution']['downloads']
  /** "Minha lista": o serviço real com identidade própria sintética e repositório em memória. */
  saved: MembersRoutesDeps['courseExecution']['saved']
  /** C2: the badge course projection (`LearnerCourseService.schoolDetail`). */
  schoolDetail?: MembersRoutesDeps['courseExecution']['courses']['schoolDetail']
  /** Onde parei e ideia para casa (Mesa da família, lote 4): o serviço real, quando o teste dá. */
  nextStep?: MembersRoutesDeps['courseExecution']['nextStep']
}): MembersRoutesDeps['courseExecution'] {
  const { legacy, courses, certificates, clock } = input
  async function own(request: LearningCourseRequest) {
    const context = await request.storage.resolve(),
      window = captureLearningStorageWindow(context, clock),
      actor = request.actor,
      userId =
        context.kind === 'learner_profile' ? context.scope.identity.profileId : context.accountId,
      creator =
        context.kind === 'learner_profile'
          ? context.scope.identity.creatorAccountSnapshotId
          : context.accountId,
      sessionKind = context.kind === 'learner_profile' ? 'study' : 'regular',
      readReceipt = LearningOwnReadReceiptSchema.parse({
        authority: {
          actor: {
            userId:
              context.kind === 'learner_profile' ? context.scope.actor.userId : context.accountId,
            sessionId:
              context.kind === 'learner_profile'
                ? context.scope.actor.sessionId
                : actor.regularSessionId,
          },
          subject:
            context.kind === 'learner_profile'
              ? { kind: 'learner_profile', profileId: userId }
              : { kind: 'adult_account', accountId: userId },
          sessionKind,
          jwtExpiresAt: actor.sessionExpiresAt,
        },
        checkedAt: window.started.toISOString(),
        validUntil: new Date(
          Math.min(window.deadline, Date.parse(actor.sessionExpiresAt ?? '')),
        ).toISOString(),
      })
    return { context, userId, creator, readReceipt }
  }
  async function forCourse(request: LearningCourseRequest, slug: string) {
    const scope = await own(request),
      course = await courses.findCourseBySlug(slug)
    if (!course) throw new CourseNotFoundError()
    if (
      (scope.context.kind === 'learner_profile') !==
      (course.audience === 'kids' && course.learner === 'child')
    )
      throw new AccessDeniedError()
    return scope
  }
  async function target(lessonId: string, blockId: string) {
    const lesson = await courses.findLessonWithContent(lessonId),
      block = lesson?.blocks.find((item) => item.id === blockId)
    if (!lesson || block?.content.kind !== 'certificate') throw new CertificateBlockNotFoundError()
    return { lesson, config: block.content }
  }
  return {
    parentCatalog: input.parentCatalog,
    collection: {
      previousPurchases: async () => ({ items: [] }),
      list: async (request, audience = 'adult', learner = 'child') => {
        if (request.actor.privileged) {
          const rows = await courses.listPublishedCourses(audience, learner)
          return {
            viewMode: 'content_preview',
            courses: rows.map((course) => ({
              courseId: course.id,
              courseSlug: course.slug,
              title: course.title,
              subtitle: course.subtitle,
              description: course.description,
              coverImageUrl: course.coverImageUrl,
              audience: course.audience,
              level: course.level,
              track: course.track,
              salesPageUrl: null,
              createdAt: course.createdAt.toISOString(),
            })),
          }
        }
        const scope = await own(request)
        if (learner === 'parents' && scope.context.kind === 'learner_profile')
          return { viewMode: 'study', courses: [] }
        if (scope.context.kind === 'adult_account' && audience === 'kids' && learner !== 'parents')
          throw new AccessDeniedError()
        return {
          viewMode: 'study',
          courses: await legacy.listMyCourses.execute(
            request.actor.userId,
            false,
            audience,
            request.actor.accountId,
            learner,
          ),
        }
      },
    },
    materialActors: input.materialActors,
    saved: input.saved,
    ...(input.nextStep ? { nextStep: input.nextStep } : {}),
    courses: {
      // C2: the badge projection is a separate school source; tests inject it explicitly.
      schoolDetail:
        input.schoolDetail ??
        (async () => {
          throw new ForbiddenError('O curso escolar está indisponível.')
        }),
      detail: async (request, slug, audience) => {
        if (request.actor.privileged) {
          const course = await courses.findCourseBySlug(slug)
          if (
            !course ||
            !isCourseAccessible(course.status) ||
            (audience && course.audience !== audience)
          )
            throw new CourseNotFoundError()
          const { courseTools, ...detail } = course
          return {
            viewMode: 'content_preview',
            ...detail,
            ...(courseTools?.enabled.length
              ? {
                  courseTools: releaseView(
                    courseTools,
                    [],
                    new Set(),
                    courseTools.enabled,
                    false,
                    null,
                  ),
                }
              : {}),
            access: { accessType: 'staff_preview', expiresAt: null },
            modules: await courses.findOutline(course.id, { publishedOnly: true }),
            progress: null,
            myRating: null,
            continueLessonId: null,
            salesPageUrl: null,
          }
        }
        await forCourse(request, slug)
        return {
          ...(await legacy.getMyCourse.execute(
            request.actor.userId,
            slug,
            false,
            request.actor.accountId,
            audience,
          )),
          viewMode: 'study',
          ratingState: 'known',
          accessPeriod: null,
        }
      },
      progress: async (request, slug) => {
        if (request.actor.privileged) throw new ForbiddenError()
        await forCourse(request, slug)
        return legacy.getProgress.execute(
          request.actor.userId,
          slug,
          false,
          request.actor.accountId,
        )
      },
      rating: async (request, slug) => {
        if (request.actor.privileged) throw new ForbiddenError()
        await forCourse(request, slug)
        return {
          rating: await legacy.getCourseRating.execute(
            request.actor.userId,
            slug,
            false,
            request.actor.accountId,
          ),
          legacyState: 'known',
          classificationReasons: [],
        }
      },
      saveRating: async (request, slug, fields) => {
        if (request.actor.privileged) throw new ForbiddenError()
        await forCourse(request, slug)
        return legacy.saveCourseRating.execute(
          request.actor.userId,
          slug,
          fields,
          false,
          request.actor.accountId,
        )
      },
    },
    certificates: {
      state: async (request, lessonId, blockId) => {
        const t = await target(lessonId, blockId)
        if (request.actor.privileged) return { viewMode: 'content_preview', config: t.config }
        const scope = await own(request),
          existing = await certificates.findByUserAndCourse(scope.userId, t.lesson.courseId)
        if (existing?.accountId !== undefined && existing.accountId !== scope.creator)
          throw new AccessDeniedError()
        if (existing)
          return {
            viewMode: 'study',
            eligible: true,
            issued: true,
            revoked: existing.revokedAt !== null,
            serial: existing.serial,
            issuedAt: existing.issuedAt.toISOString(),
            revokedAt: existing.revokedAt?.toISOString() ?? null,
            certificateId: existing.id,
          }
        const state = await legacy.getCertificate.execute({
          userId: request.actor.userId,
          accountId: request.actor.accountId,
          lessonId,
          blockId,
          privileged: false,
          subject: { storage: request.storage, preview: false },
        })
        return {
          viewMode: 'study',
          eligible: state.eligible,
          issued: false,
          revoked: false,
          serial: null,
          issuedAt: null,
          revokedAt: null,
          certificateId: null,
        }
      },
      issue: async (request, lessonId, blockId, studentName) => {
        if (request.actor.privileged) throw new ForbiddenError()
        const scope = await own(request),
          t = await target(lessonId, blockId),
          existing = await certificates.findByUserAndCourse(scope.userId, t.lesson.courseId)
        if (existing) {
          if (existing.accountId !== scope.creator) throw new AccessDeniedError()
          if (existing.revokedAt) throw new CertificateRevokedError()
          return {
            certificate: toCertificateView(existing),
            config: t.config,
            readReceipt: scope.readReceipt,
          }
        }
        return {
          ...(await legacy.issueCertificate.execute({
            userId: request.actor.userId,
            accountId: request.actor.accountId,
            profileSession: scope.context.kind === 'learner_profile',
            lessonId,
            blockId,
            studentName,
            privileged: false,
          })),
          readReceipt: scope.readReceipt,
        }
      },
      list: async (request) => {
        const scope = await own(request)
        return {
          certificates: (await certificates.listByUser(scope.userId))
            .filter((row) => row.accountId === scope.creator)
            .map(toCertificateView),
          nextCursor: null,
          legacyState: 'known',
          readReceipt: scope.readReceipt,
        }
      },
      exported: async (request, id) => {
        const scope = await own(request),
          record = await certificates.findById(id)
        if (!record || record.userId !== scope.userId || record.accountId !== scope.creator)
          throw new ContentNotFoundError()
        if (record.revokedAt) throw new CertificateRevokedError()
        return {
          certificate: toCertificateView(record),
          config: await courses.findPublishedCertificateBlock(record.courseId),
          readReceipt: scope.readReceipt,
        }
      },
    },
    downloads: input.downloads ?? {
      attachment: async (request, slug, lessonId, id) => {
        const scope = await own(request)
        if (!request.actor.privileged) await forCourse(request, slug)
        return {
          ...(await legacy.resolveAttachment.execute(
            request.actor.userId,
            slug,
            lessonId,
            id,
            request.actor.privileged,
            request.actor.accountId,
          )),
          readReceipt: scope.readReceipt,
        }
      },
      ebook: async (request, slug, lessonId, blockId) => {
        const scope = await own(request)
        if (!request.actor.privileged) await forCourse(request, slug)
        return {
          ...(await legacy.resolveEbook.execute(
            { storage: request.storage, preview: request.actor.privileged },
            request.actor.userId,
            slug,
            lessonId,
            blockId,
            request.actor.privileged,
            request.actor.accountId,
          )),
          readReceipt: scope.readReceipt,
        }
      },
      material: async (request, command) => {
        if (request.actor.privileged) throw new ForbiddenError()
        await forCourse(request, command.courseSlug)
        return legacy.recordMaterialDownload.execute({
          ...command,
          userId: request.actor.userId,
          accountId: request.actor.accountId,
        })
      },
    },
  }
}
