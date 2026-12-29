import { LessonNotFoundError } from '../../domain/course/course.errors'
import { isSubmissionBlockKind } from '../../domain/course/lesson-block'
import { legacyLessonFactKind } from '../../domain/learning/legacy-lesson-fact-kind'
import {
  assertLessonRequirements,
  learningLessonRequirements,
} from '../../domain/learning/lesson-completion'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { ProgressRepository } from '../../domain/ports/progress-repository.port'
import type { QuizAttemptRepository } from '../../domain/ports/quiz-attempt-repository.port'
import type { StudioSubmissionRepository } from '../../domain/ports/studio-submission-repository.port'
import { computeProgress } from '../../domain/progress/progress'
import type { CheckAccessService } from '../access/check-access.service'
import type { AwardGamificationService } from '../gamification/award-gamification.service'
import type { LearningService } from '../learning/learning.service'
import type { LearnerGateSubject } from '../learning/lesson-section-gate'
import { assertLessonUnlockedFromState } from '../lesson-locking/lesson-locking'
import { type LessonCompleteView, toCourseProgressView } from '../mappers/views'

/**
 * Marca a aula como concluída (idempotente) e devolve o progresso atualizado
 * + o delta de gamificação (XP/streak/badges — campo aditivo, `null` se o
 * award falhou). GATE: aula com bloco de quiz COM `passingScore` exige
 * tentativa aprovada (409 QUIZ_GATE_NOT_PASSED). Quiz sem `passingScore` é
 * fixação (não bloqueia). Aula JÁ concluída nunca é barrada (não regride
 * estado se o quiz mudou depois).
 */
export class MarkLessonCompleteService {
  constructor(
    private readonly checkAccess: CheckAccessService,
    private readonly courses: CourseRepository,
    private readonly progress: ProgressRepository,
    private readonly quizAttempts: QuizAttemptRepository,
    private readonly studioSubmissions: StudioSubmissionRepository,
    private readonly gamification: AwardGamificationService,
    private readonly clock: () => Date,
    private readonly learning: LearningService,
  ) {}

  async execute(
    subject: LearnerGateSubject,
    userId: string,
    lessonId: string,
    privileged = false,
    accountId?: string,
  ): Promise<LessonCompleteView> {
    const lesson = await this.courses.findLessonWithContent(lessonId)
    // Aula rascunho não pode ser concluída pelo aluno → 404 (consistente com o GET).
    if (!lesson?.isPublished) throw new LessonNotFoundError()
    // Acesso pela CONTA (sessão de perfil); progresso/XP pelo userId (o perfil).
    const { course } = await this.checkAccess.requireById(
      accountId ?? userId,
      lesson.courseId,
      privileged,
      userId,
      { lessonId },
    )

    const completedIds = await this.progress.listCompletedLessonIds(userId, course.id)
    if (!completedIds.includes(lessonId)) {
      const outline = await this.courses.findOutline(course.id, { publishedOnly: true })
      assertLessonUnlockedFromState(
        course,
        lessonId,
        {
          completedLessonIds: completedIds,
          orderedPublishedLessonIds: outline.flatMap((m) => m.lessons.map((l) => l.id)),
        },
        privileged,
      )

      const [learning, quizStates, studioStates, certificateIssued] = await Promise.all([
        this.learning.read(
          { userId, accountId: accountId ?? userId, subjectKind: legacyLessonFactKind(course) },
          lesson,
        ),
        this.quizAttempts.summarizeByBlockIds(
          userId,
          lesson.blocks.filter((b) => b.kind === 'quiz').map((b) => b.id),
        ),
        this.studioSubmissions.summarizeByBlockIds(
          userId,
          lesson.blocks.filter((b) => isSubmissionBlockKind(b.kind)).map((b) => b.id),
        ),
        // Aula sem critério de seção (layout antigo) julga o certificado bloco a bloco.
        this.learning.sections.certificateIssued(userId, lesson),
      ])
      // A EQUIPE abre a aula sem progresso por seção (`get-lesson` com `privileged`) e vê os
      // requisitos bloco a bloco; concluir confere a MESMA régua. Com a seção aqui, o botão que a
      // tela da equipe mostrava aceso devolvia 409 por um vídeo que ninguém pediu na tela.
      const sectionProgress =
        privileged || learning.legacyLayout
          ? undefined
          : await this.learning.gate.read(subject, lesson, { settle: 'all' })
      const requirements = learningLessonRequirements(
        lesson,
        {
          structure: learning,
          learning: learning.progress,
          quizzes: quizStates,
          submissions: studioStates,
          certificateIssued,
          lessonCompleted: false,
        },
        sectionProgress,
      )
      assertLessonRequirements(requirements)
    }

    await this.progress.markComplete(
      userId,
      lessonId,
      lesson.courseId,
      this.clock(),
      legacyLessonFactKind(course),
    )

    // Numerador e denominador sobre o MESMO conjunto (aulas publicadas).
    const [total, completed, last, moduleLessonIds] = await Promise.all([
      this.courses.countPublishedLessons(course.id),
      this.progress.countCompletedPublished(userId, course.id),
      this.progress.lastCompletedAt(userId, course.id),
      this.courses.listPublishedLessonIds(lesson.moduleId),
    ])

    // Fechou a unidade? TODAS as aulas publicadas do módulo concluídas. Isso NÃO
    // paga nada: o prêmio é do baú da trilha, que a criança abre com um clique.
    const completedSet = new Set([...completedIds, lessonId])
    const unitCompleted =
      moduleLessonIds.length > 0 && moduleLessonIds.every((id) => completedSet.has(id))
    const courseCompleted = total > 0 && completed === total

    // Award SEMPRE (não só na 1ª conclusão): o ledger idempotente dedupa e
    // auto-cura o caso "conclusão gravada mas award perdido" (fail-open).
    const gamification = await this.gamification.awardLessonCompletion({
      userId,
      accountId: accountId ?? userId,
      lessonId,
      moduleId: lesson.moduleId,
      courseId: course.id,
      audience: course.audience,
      unitCompleted,
      courseCompleted,
      privileged,
      modality: course.modality,
      learner: course.learner,
    })

    // Vitrine (Mural): a aula tem um bloco de estúdio marcado p/ publicação? Então o
    // front mostra o botão "Publicar no Mural" (o BFF re-busca o conteúdo autoritativo).
    const showcaseBlock = lesson.blocks.find(
      (b) => b.content.kind === 'studio' && b.content.showcase?.enabled === true,
    )
    const showcase =
      showcaseBlock && showcaseBlock.content.kind === 'studio'
        ? {
            blockId: showcaseBlock.id,
            title: showcaseBlock.content.showcase?.title?.trim() || lesson.title,
          }
        : null

    return {
      ...toCourseProgressView(computeProgress(completed, total), last),
      // O delta vem do ledger e não sabe de unidade fechada (o evento do baú só
      // nasce no clique). Quem sabe é aqui, pelo outline.
      gamification: gamification ? { ...gamification, unitCompleted } : null,
      showcase,
    }
  }
}
