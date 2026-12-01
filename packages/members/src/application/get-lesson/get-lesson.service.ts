import {
  lessonCompletionRequirements,
  readVideoCoverage,
  sectionCompletionView,
} from '@sistemazero/core/learning'
import type { CourseAudience } from '../../domain/course/course'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import { hasComingSoonBlock, isSubmissionBlockKind } from '../../domain/course/lesson-block'
import { computeRetryAvailableAt } from '../../domain/course/quiz'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { ProgressRepository } from '../../domain/ports/progress-repository.port'
import type { QuizAttemptRepository } from '../../domain/ports/quiz-attempt-repository.port'
import type { StudioSubmissionRepository } from '../../domain/ports/studio-submission-repository.port'
import type { VideoPositionRepository } from '../../domain/ports/video-position-repository.port'
import type { CheckAccessService } from '../access/check-access.service'
import type { LearningService } from '../learning/learning.service'
import { assertLessonUnlockedFromState, usesSequentialLock } from '../lesson-locking/lesson-locking'
import {
  type LessonDetailView,
  type QuizStateView,
  type StudioStateView,
  toLessonDetailView,
} from '../mappers/views'
import { resumeSectionId } from './resume-section'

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
      this.positions.findPosition(userId, lessonId),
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

    const now = this.clock()
    const quizStates = new Map<string, QuizStateView>()
    for (const [blockId, s] of summaries) {
      quizStates.set(blockId, {
        lastScore: s.lastScore,
        passed: s.everPassed,
        attemptsCount: s.attemptsCount,
        retryAvailableAt: computeRetryAvailableAt(s, now)?.toISOString() ?? null,
      })
    }

    // Estado da entrega por bloco de estúdio (submitted?) — sem o projeto, que é pesado; o
    // continuar usa o rascunho local.
    const studioStates = new Map<string, StudioStateView>()
    for (const blockId of studioBlockIds) {
      const state = studioSummaries.get(blockId)
      studioStates.set(blockId, {
        submitted: state != null,
        // A data do envio entra na decisão de qual versão abrir (rascunho da conta × envio).
        submittedAt: state?.submittedAt.toISOString() ?? null,
        contentFingerprint: state?.contentFingerprint ?? null,
        // O carimbo do professor vale para a entrega ATUAL: um reenvio depois
        // dele apaga o selo (a versão nova ainda não foi conferida).
        reviewed: state?.reviewedAt != null && state.reviewedAt >= state.submittedAt,
      })
    }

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
      ...toLessonDetailView(
        lesson,
        course.slug,
        completedIds.includes(lessonId),
        positionSeconds,
        quizStates,
        studioStates,
        // Aula "em breve" esconde o resto do conteúdo do ALUNO; a equipe vê tudo
        // (é assim que a autoria confere a aula pelo "Ver como aluno").
        privileged,
      ),
      // A equipe confere a aula inteira sem esperar vídeo nenhum.
      videoBeforeActivity: course.videoBeforeActivity && !privileged,
    }
    if (hasComingSoonBlock(lesson.blocks) && !privileged)
      return { ...view, requirements: lessonCompletionRequirements(view) }
    const structure = await this.learning.read({ userId, accountId: accountId ?? userId }, lesson)
    for (const block of view.blocks) {
      if (
        block.quizState &&
        !structure.legacyLayout &&
        structure.sections.some((section) => section.completion?.blockIds.includes(block.id))
      )
        block.quizState.retryAvailableAt = null
    }
    const owner = { userId, accountId: accountId ?? userId }
    const sectionProgress = privileged
      ? undefined
      : await this.learning.sections.read(owner, lesson)
    if (sectionProgress && structure.revision !== sectionProgress.revision)
      throw new LearningConflictError()
    const accessible =
      sectionProgress && !privileged
        ? await this.learning.sections.accessibleBlockIds(lesson, sectionProgress)
        : null
    // Sem progresso por seção (conta da equipe, aula de layout antigo) os requisitos saem bloco a
    // bloco, aqui E na tela, que os recalcula a partir de `blocks`. Por isso o estado do
    // certificado vai DENTRO do bloco: só no `requirements` ele não chegava ao botão, e o
    // "Concluir aula" ficava apagado mesmo com o certificado pego. Com progresso por seção quem
    // decide é a seção, que já o consulta.
    const certificateState = sectionProgress
      ? null
      : { issued: await this.learning.sections.certificateIssued(userId, lesson) }
    const withCertificateState = (blocks: LessonDetailView['blocks']) =>
      certificateState
        ? blocks.map((block) =>
            block.kind === 'certificate' ? { ...block, certificateState } : block,
          )
        : blocks
    const sectionState = (id: string) => sectionProgress?.sections.find((s) => s.id === id)
    const savedSection = structure.sections.find(
      (section) => section.id === structure.progress.sectionId,
    )
    const savedVideoPending =
      savedSection?.blockIds.some((id) => {
        const block = lesson.blocks.find((candidate) => candidate.id === id)
        if (block?.content.kind !== 'video') return false
        const video = structure.progress.blocks.find((candidate) => candidate.blockId === id)
        const duration =
          readVideoCoverage(video?.answers ?? {})?.duration ?? block.content.durationSeconds
        // O limiar que libera a próxima parte é 90%, não o fim do vídeo. Na dúvida,
        // mantenha a parte salva; só avance quando a posição arredondada chegou ao fim.
        return (
          video?.positionSeconds == null ||
          typeof duration !== 'number' ||
          duration <= 0 ||
          video.positionSeconds < Math.floor(duration)
        )
      }) ?? false
    const sectionId = resumeSectionId({
      saved: structure.progress.sectionId,
      progress: sectionProgress,
      lessonCompleted: completedIds.includes(lessonId),
      live: course.modality === 'live',
      savedVideoPending,
      // Nos cursos Kids e adultos, a parte escolhida também é o lugar de continuar
      // desenhando/programando. O avanço das partes prontas é da jornada dos pais.
      advanceCompleted: course.audience === 'kids' && course.learner === 'parents',
    })
    return {
      ...view,
      ...(sectionProgress ? { sectionProgress } : {}),
      blocks: withCertificateState(
        accessible ? view.blocks.filter((b) => accessible.has(b.id)) : view.blocks,
      ),
      sections: structure.sections.map(
        ({ id, title, blockIds, workspaceBlockId, externalTool, completion }) => ({
          id,
          title,
          blockIds: !privileged && sectionState(id)?.status === 'locked' ? [] : blockIds,
          workspaceBlockId:
            !privileged && sectionState(id)?.status === 'locked' ? null : workspaceBlockId,
          externalTool: !privileged && sectionState(id)?.status === 'locked' ? null : externalTool,
          // A criança recebe a VISTA do critério: os objetivos vão com rótulo, dica e tipo,
          // nunca com a regra (o que o servidor confere não sai do members).
          ...(completion &&
          (!sectionProgress || privileged || sectionState(id)?.status !== 'locked')
            ? { completion: sectionCompletionView(completion) }
            : {}),
        }),
      ),
      structureRevision: structure.revision,
      legacyLayout: structure.legacyLayout,
      requirements: lessonCompletionRequirements({
        ...view,
        blocks: withCertificateState(view.blocks),
        sections: structure.sections,
        learningProgress: {
          ...structure.progress,
          sectionId,
          blocks: accessible
            ? structure.progress.blocks.filter((b) => accessible.has(b.blockId))
            : structure.progress.blocks,
        },
        sectionProgress,
      }),
      learningProgress: {
        ...structure.progress,
        sectionId,
        blocks: accessible
          ? structure.progress.blocks.filter((b) => accessible.has(b.blockId))
          : structure.progress.blocks,
      },
    }
  }
}
