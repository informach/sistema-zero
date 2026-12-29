import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import { hasSectionProgression } from '@sistemazero/core/learning'
import {
  eligibleForCertificate,
  generateSerial,
  precedingPublishedLessonIds,
} from '../../domain/certificate/certificate'
import type { Course, LessonWithContent } from '../../domain/course/course'
import {
  CertificateBlockNotFoundError,
  CertificateNotEligibleError,
  CertificateRevokedError,
  LessonComingSoonError,
  LessonNotFoundError,
  ProfileIdentityRequiredError,
  ProfileIdentityUnavailableError,
} from '../../domain/course/course.errors'
import { type CertificateBlock, hasComingSoonBlock } from '../../domain/course/lesson-block'
import type { AuthGateway } from '../../domain/ports/auth-gateway.port'
import type { CertificateRepository } from '../../domain/ports/certificate-repository.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type { ProgressRepository } from '../../domain/ports/progress-repository.port'
import type { CheckAccessService } from '../access/check-access.service'
import type { AwardGamificationService } from '../gamification/award-gamification.service'
import type { SectionProgressionService } from '../learning/section-progression.service'
import { assertLessonUnlockedFromState } from '../lesson-locking/lesson-locking'
import { type CertificateView, toCertificateView } from '../mappers/views'

export interface IssueCertificateInput {
  /** Perfil/aluno (dados). */
  userId: string
  /** Conta do responsável (acesso). Default → userId no caller. */
  accountId: string
  /** Trusted session classification; legacy profiles can share the account UUID. */
  profileSession: boolean
  lessonId: string
  blockId: string
  /** Nome de EXIBIÇÃO do aluno — vem dos headers confiáveis do gateway (NÃO do corpo). */
  studentName: string
  privileged: boolean
}

export interface IssueCertificateResult {
  certificate: CertificateView
  /** Config de autoria do bloco — o BFF usa p/ montar o PDF da marca. */
  config: CertificateBlock
}

const SERIAL_INSERT_ATTEMPTS = 3

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    if ((current as { code?: unknown }).code === '23505') return true
    current = (current as { cause?: unknown }).cause
  }
  return false
}

/**
 * Emite o certificado de conclusão (idempotente por aluno+curso). A 1ª emissão congela
 * um registro imutável (nº de série + nome + título do curso). Nas aulas com progresso
 * por seção, a emissão conclui o critério do certificado; a aula termina pelo botão
 * Concluir aula depois dos demais critérios. Nas aulas legadas, a emissão conclui a aula.
 * Reemissão devolve o MESMO registro (o BFF rebaixa o mesmo PDF). GATE: aulas publicadas
 * ANTERIORES concluídas (`CERTIFICATE_NOT_ELIGIBLE` → 409). Aula rascunho / bloco inexistente → 404.
 */
export class IssueCertificateService {
  constructor(
    private readonly checkAccess: CheckAccessService,
    private readonly courses: CourseRepository,
    private readonly progress: ProgressRepository,
    private readonly certificates: CertificateRepository,
    private readonly gamification: AwardGamificationService,
    private readonly clock: () => Date,
    private readonly learning: LearningRepository,
    private readonly sections: SectionProgressionService,
    private readonly identities?: Pick<AuthGateway, 'getCertificateIdentity'>,
  ) {}

  async execute(input: IssueCertificateInput): Promise<IssueCertificateResult> {
    const lesson = await this.courses.findLessonWithContent(input.lessonId)
    if (!lesson?.isPublished) throw new LessonNotFoundError()
    const block = lesson.blocks.find(
      (b) => b.id === input.blockId && b.content.kind === 'certificate',
    )
    if (block?.content.kind !== 'certificate') throw new CertificateBlockNotFoundError()
    const config = block.content

    const { course } = await this.checkAccess.requireById(
      input.accountId,
      lesson.courseId,
      input.privileged,
      input.userId,
      { lessonId: input.lessonId },
    )

    // Idempotente: já emitido → replay da conclusão/award (auto-cura falha pós-insert)
    // e devolve o vigente, sem reavaliar elegibilidade histórica.
    const existing = await this.certificates.findByUserAndCourse(input.userId, course.id)
    if (existing) {
      if (existing.revokedAt) throw new CertificateRevokedError()
      await this.completeCertificateLesson(input, lesson, course)
      return { certificate: toCertificateView(existing), config }
    }

    if (hasComingSoonBlock(lesson.blocks)) throw new LessonComingSoonError()

    let studentName = input.studentName.trim()
    if (input.profileSession) {
      if (!this.identities?.getCertificateIdentity) throw new ProfileIdentityUnavailableError()
      let identity: { fullName: string; confirmed: boolean } | null
      try {
        identity = await this.identities.getCertificateIdentity(input.accountId, input.userId)
      } catch {
        throw new ProfileIdentityUnavailableError()
      }
      if (!identity?.confirmed || !identity.fullName.trim())
        throw new ProfileIdentityRequiredError()
      studentName = identity.fullName.trim()
    }
    if (studentName.length === 0) {
      throw new ValidationError('Nome do aluno ausente para o certificado')
    }

    // Elegibilidade: todas as aulas publicadas ANTES da do certificado concluídas
    // (aulas depois não entram no gate — o certificado não precisa ser a última aula).
    const [completedIds, outline] = await Promise.all([
      this.progress.listCompletedLessonIds(input.userId, course.id),
      this.courses.findOutline(course.id, { publishedOnly: true }),
    ])
    const orderedLessonIds = outline.flatMap((m) => m.lessons.map((l) => l.id))
    assertLessonUnlockedFromState(
      course,
      input.lessonId,
      { completedLessonIds: completedIds, orderedPublishedLessonIds: orderedLessonIds },
      input.privileged,
    )
    const preceding = precedingPublishedLessonIds(orderedLessonIds, input.lessonId)
    if (!eligibleForCertificate(preceding, completedIds)) {
      throw new CertificateNotEligibleError()
    }

    // A primeira emissão respeita a revisão anterior da própria aula. Downloads de
    // certificados já emitidos seguem no caminho idempotente acima, sem novo requisito.
    await this.sections.assertBlock(
      {
        userId: input.userId,
        accountId: input.accountId,
        // Jornada única (J4c): o tipo do sujeito é o da sessão (classificação confiável).
        subjectKind: certificateSubjectKind(input),
      },
      lesson,
      input.blockId,
      input.privileged,
    )

    const now = this.clock()
    const record = await this.insertCertificate(input, course, studentName, now)
    if (record.revokedAt) throw new CertificateRevokedError()

    await this.completeCertificateLesson(input, lesson, course, completedIds, now)

    return { certificate: toCertificateView(record), config }
  }

  private async insertCertificate(
    input: IssueCertificateInput,
    course: Course,
    studentName: string,
    now: Date,
  ) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.certificates.insertIfAbsent({
          id: randomUUID(),
          userId: input.userId,
          accountId: input.accountId,
          courseId: course.id,
          courseRef: course.slug,
          serial: generateSerial(now),
          studentName,
          courseTitle: course.title,
          // Carga horária congelada na emissão (o curso pode mudar depois).
          workloadHours: course.workloadHours,
          completedAt: now,
          issuedAt: now,
          revokedAt: null,
        })
      } catch (error) {
        if (attempt < SERIAL_INSERT_ATTEMPTS - 1 && isUniqueViolation(error)) continue
        throw error
      }
    }
  }

  private async completeCertificateLesson(
    input: IssueCertificateInput,
    lesson: LessonWithContent,
    course: Course,
    completedIdsBefore?: string[],
    now = this.clock(),
  ): Promise<void> {
    // Em aulas com seções, emitir conclui somente o critério do certificado. O vídeo e o
    // botão Concluir aula permanecem no fluxo comum de progressão.
    const structure = await this.learning.getStructure(lesson.id)
    if (structure && hasSectionProgression(structure.sections)) return
    // Conclui a aula do certificado. Se ela for a última pendente, o curso fecha (100% +
    // badge course-complete); havendo aulas DEPOIS do certificado, o curso segue incompleto
    // (courseCompleted é calculado abaixo pela contagem real). `markComplete` é idempotente
    // e devolve se a conclusão é NOVA; o award é FAIL-OPEN (nunca derruba a emissão).
    const newlyCompleted = await this.progress.markComplete(
      input.userId,
      input.lessonId,
      course.id,
      now,
      certificateSubjectKind(input),
    )

    // Replay (re-baixar o PDF de um certificado JÁ emitido) com a aula já concluída: não há
    // o que curar → pula as 3 contagens + o award (idempotentes, mas trabalho à toa — o BFF
    // chama o members a CADA download, antes de checar o cache do PDF). A 1ª emissão
    // (`completedIdsBefore` definido) e a auto-cura de crash pós-insert (markComplete acabou
    // de inserir → `newlyCompleted`) seguem para o award. Trade-off aceito: um award que
    // tenha FALHADO na 1ª emissão não é re-tentado no download (é fail-open/cosmético).
    if (!newlyCompleted && completedIdsBefore === undefined) return

    const completedIds =
      completedIdsBefore ?? (await this.progress.listCompletedLessonIds(input.userId, course.id))
    const [total, completed, moduleLessonIds] = await Promise.all([
      this.courses.countPublishedLessons(course.id),
      this.progress.countCompletedPublished(input.userId, course.id),
      this.courses.listPublishedLessonIds(lesson.moduleId),
    ])
    // Na vitrine KIDS isto não paga nada (o prêmio é o baú da trilha, no clique);
    // na ADULTA, que não tem trilha, o comportamento antigo continua valendo.
    const completedSet = new Set([...completedIds, input.lessonId])
    const unitCompleted =
      moduleLessonIds.length > 0 && moduleLessonIds.every((id) => completedSet.has(id))
    await this.gamification.awardLessonCompletion({
      userId: input.userId,
      accountId: input.accountId,
      lessonId: input.lessonId,
      moduleId: lesson.moduleId,
      courseId: course.id,
      audience: course.audience,
      unitCompleted,
      courseCompleted: total > 0 && completed === total,
      privileged: input.privileged,
      modality: course.modality,
      learner: course.learner,
    })
  }
}

/**
 * Jornada única (J4c): o dono dos fatos do certificado é o da sessão, pela classificação confiável
 * (o perfil antigo pode ter o mesmo UUID da conta). O curso canônico serve adulto e criança.
 */
function certificateSubjectKind(
  input: Pick<IssueCertificateInput, 'profileSession'>,
): 'learner_profile' | 'adult_account' {
  return input.profileSession ? 'learner_profile' : 'adult_account'
}
