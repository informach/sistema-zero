import { lessonCompletionRequirements } from '@sistemazero/core/learning'
import type { CourseAudience } from '../../domain/course/course'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import { hasComingSoonBlock, isSubmissionBlockKind } from '../../domain/course/lesson-block'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import { legacyLessonFactKind } from '../../domain/learning/legacy-lesson-fact-kind'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { ProgressRepository } from '../../domain/ports/progress-repository.port'
import type { QuizAttemptRepository } from '../../domain/ports/quiz-attempt-repository.port'
import type { StudioSubmissionRepository } from '../../domain/ports/studio-submission-repository.port'
import type { VideoPositionRepository } from '../../domain/ports/video-position-repository.port'
import type { CheckAccessService } from '../access/check-access.service'
import type { LearningService } from '../learning/learning.service'
import type { LearnerGateSubject } from '../learning/lesson-section-gate'
import { assertLessonUnlockedFromState, usesSequentialLock } from '../lesson-locking/lesson-locking'
import type { LessonDetailView } from '../mappers/views'
import { buildLessonBaseView, decorateLessonDetailView } from './lesson-detail-projection'

/** Detalhe da aula com o conteúdo COMPLETO (blocos + anexos) — exige acesso ativo. */
export class GetLessonService {
  constructor(
    private readonly checkAccess: CheckAccessService,
    private readonly courses: CourseRepository,
    private readonly progress: ProgressRepository,
    private readonly positions: VideoPositionRepository,
    private readonly quizAttempts: QuizAttemptRepository,
    private readonly studioSubmissions: StudioSubmissionRepository,
    private readonly clock: () => Date,
    private readonly learning: LearningService,
  ) {}

  async execute(
    subject: LearnerGateSubject,
    userId: string,
    courseSlug: string,
    lessonId: string,
    privileged = false,
    accountId?: string,
    audience?: CourseAudience,
  ): Promise<LessonDetailView> {
    if (audience === 'adult' && userId !== (accountId ?? userId)) throw new LessonNotFoundError()
    const { course, entitlement } = await this.checkAccess.requireBySlug(
      accountId ?? userId,
      courseSlug,
      privileged,
      userId,
      { lessonId },
    )
    const lesson = await this.courses.findLessonWithContent(lessonId)
    if (audience && course.audience !== audience) throw new LessonNotFoundError()
    // Aula rascunho é invisível ao aluno (mesmo por URL direta) → 404.
    if (!lesson || lesson.courseId !== course.id || !lesson.isPublished) {
      throw new LessonNotFoundError()
    }

    const quizBlockIds = lesson.blocks.filter((b) => b.content.kind === 'quiz').map((b) => b.id)
    // Estúdio, Pinta e Molda entregam na MESMA tabela, então uma consulta só cobre os três; o
    // mapper separa em `studioState`/`pintaState`/`moldaState` pelo kind do bloco.
    const studioBlockIds = lesson.blocks
      .filter((b) => isSubmissionBlockKind(b.content.kind))
      .map((b) => b.id)
    // O outline só alimenta o gate da trava sequencial; equipe (privileged) e curso
    // com a trava desligada ignoram o estado (early-return em assertLessonUnlockedFromState).
    // Carregar a árvore do curso à toa no caminho MAIS quente (toda abertura de aula)
    // é desperdício — espelha o curto-circuito de assertLessonUnlocked.
    const needsLock = usesSequentialLock(course) && !privileged
    const [completedIds, positionSeconds, summaries, studioSummaries, outline] = await Promise.all([
      this.progress.listCompletedLessonIds(userId, course.id),
      this.positions.findPosition(userId, lessonId, legacyLessonFactKind(course)),
      this.quizAttempts.summarizeByBlockIds(userId, quizBlockIds),
      this.studioSubmissions.summarizeByBlockIds(userId, studioBlockIds),
      needsLock
        ? this.courses.findOutline(course.id, { publishedOnly: true })
        : Promise.resolve<Awaited<ReturnType<CourseRepository['findOutline']>>>([]),
    ])

    // Trava sequencial (estilo Duolingo): a aula só abre quando todas as aulas
    // publicadas anteriores estão concluídas. Equipe interna (privileged) ignora a
    // trava; curso com a trava desligada também. Gate em profundidade — a UI já
    // esconde os links, mas isto barra URL direta / mini-trilha lateral.
    assertLessonUnlockedFromState(
      course,
      lessonId,
      {
        completedLessonIds: completedIds,
        orderedPublishedLessonIds: outline.flatMap((m) => m.lessons.map((l) => l.id)),
      },
      privileged,
    )

    const accessSource = entitlement.toSnapshot()
    const view = {
      commerceAccessSource: privileged
        ? null
        : {
            entitlementId: accessSource.id,
            sourceKind: accessSource.sourceKind,
            sourceId: accessSource.sourceId,
            subscriptionId: accessSource.subscriptionId,
          },
      ...buildLessonBaseView({
        lesson,
        course,
        completed: completedIds.includes(lessonId),
        positionSeconds,
        summaries,
        studioSummaries,
        now: this.clock(),
        privileged,
      }),
    }
    if (hasComingSoonBlock(lesson.blocks) && !privileged)
      return { ...view, requirements: lessonCompletionRequirements(view) }
    const structure = await this.learning.read(
      { userId, accountId: accountId ?? userId, subjectKind: legacyLessonFactKind(course) },
      lesson,
    )
    const { sectionProgress, accessible } = privileged
      ? { sectionProgress: undefined, accessible: null }
      : await this.learning.gate.readAccessible(subject, lesson)
    if (sectionProgress && structure.revision !== sectionProgress.revision)
      throw new LearningConflictError()
    // Sem progresso por seção (conta da equipe, aula de layout antigo) os requisitos saem bloco a
    // bloco, aqui E na tela, que os recalcula a partir de `blocks`. Por isso o estado do
    // certificado vai DENTRO do bloco: só no `requirements` ele não chegava ao botão, e o
    // "Concluir aula" ficava apagado mesmo com o certificado pego. Com progresso por seção quem
    // decide é a seção, que já o consulta.
    const certificateIssued = sectionProgress
      ? false
      : await this.learning.sections.certificateIssued(userId, lesson)
    return decorateLessonDetailView({
      view,
      lesson,
      course,
      completed: completedIds.includes(lessonId),
      structure,
      sectionProgress,
      accessible,
      certificateIssued,
      privileged,
    })
  }
}
