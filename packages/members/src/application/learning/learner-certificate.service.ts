import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningOwnReadReceiptSchema } from '@sistemazero/core/learning-identity'
import { generateSerial } from '../../domain/certificate/certificate'
import {
  CertificateBlockNotFoundError,
  CertificateRevokedError,
  ContentNotFoundError,
  LessonNotFoundError,
} from '../../domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type {
  LearningCertificateIssuance,
  LearningCertificateTarget,
} from '../../domain/ports/learning-certificate-issuance.port'
import type {
  LearningCertificate,
  LearningCertificateRepository,
} from '../../domain/ports/learning-certificate-repository.port'
import { presenterNameField, toCertificateView } from '../mappers/views'
import type { LearnerCertificateNameService } from './learner-certificate-name.service'
import type {
  LearningCourseAuthorization,
  LearningCourseRequest,
} from './learning-course-authorization'
import type { LearningOwnIdentityService } from './learning-own-identity.service'
import { isStaffLearningPreviewActor } from './staff-learning-preview'

function issuedState(certificate: LearningCertificate) {
  return {
    viewMode: 'study' as const,
    eligible: true,
    issued: true,
    revoked: certificate.revokedAt !== null,
    serial: certificate.serial,
    issuedAt: certificate.issuedAt.toISOString(),
    revokedAt: certificate.revokedAt?.toISOString() ?? null,
    certificateId: certificate.id,
  }
}

/** Conquista emitida é permanente. Apenas a nova emissão precisa de curso e licença atuais. */
export class LearnerCertificateService {
  constructor(
    private readonly deps: {
      own: Pick<LearningOwnIdentityService, 'resolve'>
      authorization: Pick<LearningCourseAuthorization, 'course'>
      certificates: LearningCertificateRepository
      issuance: LearningCertificateIssuance
      names: Pick<LearnerCertificateNameService, 'resolve'>
      courses: Pick<CourseRepository, 'findLessonWithContent' | 'findPublishedCertificateBlock'> &
        Partial<Pick<CourseRepository, 'findCoursesByIds' | 'countPublishedLessonsByCourseIds'>>
      clock: () => Date
    },
  ) {}

  async list(request: LearningCourseRequest, input?: { after?: { issuedAt: string; id: string } }) {
    const own = await this.deps.own.resolve(request),
      result = await this.deps.certificates.list(own.context, input)
    own.assertCurrent()
    // Só a lista do adulto ganha os dois campos: o perfil da criança lê como antes.
    const courseFacts =
      own.context.kind === 'learner_profile'
        ? null
        : await this.courseFacts(result.certificates.map((c) => c.courseId))
    return {
      ...result,
      certificates: result.certificates.map((certificate) => {
        const view = toCertificateView(certificate),
          facts = courseFacts?.get(certificate.courseId)
        if (!courseFacts) return view
        return {
          ...view,
          presenterName: facts?.presenterName ?? null,
          lessonCount: facts?.lessonCount ?? null,
        }
      }),
      readReceipt: this.receipt(own),
    }
  }

  /**
   * Quem apresenta e quantas aulas no ar tem cada curso da lista (Mesa da família, lote 4), em
   * melhor esforço DEPOIS da leitura autorizada: sem o repositório ou com a leitura falhando, a
   * lista sai como antes, sem os dois campos. Curso que saiu do catálogo = `null` nos dois.
   */
  private async courseFacts(
    courseIds: string[],
  ): Promise<Map<string, { presenterName: string | null; lessonCount: number | null }> | null> {
    const { findCoursesByIds, countPublishedLessonsByCourseIds } = this.deps.courses
    if (!findCoursesByIds || !countPublishedLessonsByCourseIds) return null
    const ids = [...new Set(courseIds)]
    if (ids.length === 0) return new Map()
    try {
      const [courses, counts] = await Promise.all([
        findCoursesByIds.call(this.deps.courses, ids),
        countPublishedLessonsByCourseIds.call(this.deps.courses, ids),
      ])
      return new Map(
        courses.map((course) => [
          course.id,
          {
            presenterName: presenterNameField(course).presenterName ?? null,
            lessonCount: counts.get(course.id) ?? 0,
          },
        ]),
      )
    } catch {
      return null
    }
  }

  async exported(request: LearningCourseRequest, certificateInput: string) {
    const certificateId = IdentityUuidSchema.parse(certificateInput),
      own = await this.deps.own.resolve(request),
      certificate = await this.deps.certificates.byId(own.context, certificateId)
    if (!certificate) throw new ContentNotFoundError('Certificado não encontrado.')
    if (certificate.revokedAt) throw new CertificateRevokedError()
    const config = await this.deps.courses.findPublishedCertificateBlock(certificate.courseId)
    own.assertCurrent()
    return { certificate: toCertificateView(certificate), config, readReceipt: this.receipt(own) }
  }

  private receipt(
    own: Awaited<ReturnType<LearningOwnIdentityService['resolve']>>,
    context = own.context,
  ) {
    if (!own.authority || !context.executionWindow) throw new LearningIdentityUnavailableError()
    return LearningOwnReadReceiptSchema.parse({
      authority: own.authority,
      ...context.executionWindow,
    })
  }

  private async target(lessonInput: string, blockInput: string) {
    const lessonId = IdentityUuidSchema.parse(lessonInput),
      blockId = IdentityUuidSchema.parse(blockInput),
      lesson = await this.deps.courses.findLessonWithContent(lessonId),
      block = lesson?.blocks.find((item) => item.id === blockId)
    if (!lesson) throw new LessonNotFoundError()
    if (block?.content.kind !== 'certificate') throw new CertificateBlockNotFoundError()
    return { lesson, blockId, config: block.content }
  }

  async state(request: LearningCourseRequest, lessonId: string, blockId: string) {
    if (isStaffLearningPreviewActor(request.actor)) {
      const target = await this.target(lessonId, blockId),
        scope = await this.deps.authorization.course(request, {
          kind: 'id',
          courseId: target.lesson.courseId,
        })
      if (scope.mode !== 'content_preview') throw new ForbiddenError()
      scope.assertCurrent()
      return { viewMode: 'content_preview' as const, config: target.config }
    }
    const own = await this.deps.own.resolve(request),
      target = await this.target(lessonId, blockId),
      existing = await this.deps.certificates.find(own.context, target.lesson.courseId)
    if (existing) {
      own.assertCurrent()
      return issuedState(existing)
    }
    const scope = await this.deps.authorization.course(
      { ...request, storage: { resolve: async () => own.context } },
      { kind: 'id', courseId: target.lesson.courseId },
    )
    if (
      scope.mode !== 'study' ||
      (scope.liveLessonIds && !scope.liveLessonIds.has(target.lesson.id))
    )
      throw new ForbiddenError()
    const result = await this.deps.issuance.inspect(scope.context, {
      courseId: scope.course.id,
      courseVersion: scope.course.version,
      lessonId: target.lesson.id,
      blockId: target.blockId,
    })
    own.assertCurrent()
    scope.assertCurrent()
    return {
      viewMode: 'study' as const,
      eligible: result.eligible,
      issued: false,
      revoked: false,
      serial: null,
      issuedAt: null,
      revokedAt: null,
      certificateId: null,
    }
  }

  async issue(
    request: LearningCourseRequest,
    lessonId: string,
    blockId: string,
    adultStudentName: string,
  ) {
    if (isStaffLearningPreviewActor(request.actor))
      throw new ForbiddenError('A prévia da equipe não emite certificado de aluno.')
    const own = await this.deps.own.resolve(request),
      target = await this.target(lessonId, blockId),
      existing = await this.deps.certificates.find(own.context, target.lesson.courseId)
    if (existing) {
      if (existing.revokedAt) throw new CertificateRevokedError()
      own.assertCurrent()
      return {
        certificate: toCertificateView(existing),
        config: target.config,
        readReceipt: this.receipt(own),
      }
    }
    const scope = await this.deps.authorization.course(
      { ...request, storage: { resolve: async () => own.context } },
      { kind: 'id', courseId: target.lesson.courseId },
    )
    if (
      scope.mode !== 'study' ||
      (scope.liveLessonIds && !scope.liveLessonIds.has(target.lesson.id))
    )
      throw new ForbiddenError()
    let context = scope.context,
      studentName = adultStudentName
    if (context.kind === 'learner_profile') {
      const name = await this.deps.names.resolve(context)
      context = name.context
      studentName = name.fullName
    }
    own.assertCurrent()
    scope.assertCurrent()
    const finalWindow = captureLearningStorageWindow(context, this.deps.clock),
      command: LearningCertificateTarget = {
        courseId: scope.course.id,
        courseVersion: scope.course.version,
        lessonId: target.lesson.id,
        blockId: target.blockId,
      },
      result = await this.deps.issuance.issue(context, {
        ...command,
        id: randomUUID(),
        serial: generateSerial(this.deps.clock()),
        studentName,
      })
    own.assertCurrent()
    scope.assertCurrent()
    finalWindow.assertCurrent()
    return {
      certificate: toCertificateView(result.certificate),
      config: result.config,
      readReceipt: this.receipt(own, context),
    }
  }
}
