import {
  type FamilyInterestMap,
  type LessonLearningProgress,
  lessonCompletionRequirements,
  readVideoCoverage,
  type SectionProgressView,
  sectionCompletionView,
} from '@sistemazero/core/learning'
import type { Course, LessonWithContent } from '../../domain/course/course'
import { hasComingSoonBlock, isSubmissionBlockKind } from '../../domain/course/lesson-block'
import { computeRetryAvailableAt, type QuizAttemptSummary } from '../../domain/course/quiz'
import { scopedFamilyContext } from '../../domain/learning/family-interest-map'
import type { SectionProgressStructure } from '../../domain/learning/section-progress-calculation'
import type { StudioSubmissionState } from '../../domain/ports/studio-submission-repository.port'
import {
  type LessonDetailView,
  type QuizStateView,
  type StudioStateView,
  toLessonDetailView,
} from '../mappers/views'
import { resumeSectionId } from './resume-section'

export function buildLessonBaseView(input: {
  lesson: LessonWithContent
  course: Course
  completed: boolean
  positionSeconds: number | null
  summaries: ReadonlyMap<string, QuizAttemptSummary>
  studioSummaries: ReadonlyMap<string, StudioSubmissionState>
  now: Date
  privileged: boolean
}): LessonDetailView {
  const {
    lesson,
    course,
    completed,
    positionSeconds,
    summaries,
    studioSummaries,
    now,
    privileged,
  } = input
  const studioBlockIds = lesson.blocks
    .filter((block) => isSubmissionBlockKind(block.content.kind))
    .map((block) => block.id)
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

  return {
    ...toLessonDetailView(
      lesson,
      course.slug,
      completed,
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
}

/** Pure presentation shared by old and native flows. No authority, license or progress is manufactured here. */
export function decorateLessonDetailView(input: {
  view: LessonDetailView
  lesson: LessonWithContent
  course: Course
  completed: boolean
  structure: SectionProgressStructure & {
    progress: LessonLearningProgress
    /** Os temas do Conheça a aula já feitos em qualquer aula (ver `LearningService.read`). */
    conhecaFeitos?: readonly string[]
    familyInterests?: FamilyInterestMap
  }
  sectionProgress: SectionProgressView | undefined
  accessible: ReadonlySet<string> | null
  certificateIssued: boolean
  privileged: boolean
}): LessonDetailView {
  const {
    lesson,
    course,
    completed,
    structure,
    sectionProgress,
    accessible,
    certificateIssued,
    privileged,
  } = input
  if (hasComingSoonBlock(lesson.blocks) && !privileged)
    return { ...input.view, requirements: lessonCompletionRequirements(input.view) }
  const view = {
    ...input.view,
    blocks: input.view.blocks.map((block) =>
      block.quizState &&
      !structure.legacyLayout &&
      structure.sections.some((section) => section.completion?.blockIds.includes(block.id))
        ? { ...block, quizState: { ...block.quizState, retryAvailableAt: null } }
        : block,
    ),
  }
  const certificateState = sectionProgress ? null : { issued: certificateIssued }
  const withCertificateState = (blocks: LessonDetailView['blocks']) =>
    certificateState
      ? blocks.map((block) =>
          block.kind === 'certificate' ? { ...block, certificateState } : block,
        )
      : blocks
  const conhecaFeitos = new Set(structure.conhecaFeitos ?? [])
  const { familyInterests } = structure
  const withLearnerContext = (blocks: LessonDetailView['blocks']) =>
    conhecaFeitos.size || familyInterests
      ? blocks.map((block) => {
          if (familyInterests && block.kind === 'interactive') {
            const context = scopedFamilyContext(block.content, familyInterests)
            if (context) return { ...block, familyInterests: context }
          }
          const tema = (block.content as { tema?: unknown } | null)?.tema
          return block.kind === 'conheca' && typeof tema === 'string' && conhecaFeitos.has(tema)
            ? { ...block, conhecaJaFeito: true }
            : block
        })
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
      // O limiar que libera a próxima parte é 95%, não o fim do vídeo. Na dúvida,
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
    lessonCompleted: completed,
    live: course.modality === 'live',
    savedVideoPending,
    // Nos cursos Kids e adultos, a parte escolhida também é o lugar de continuar
    // desenhando/programando. O avanço das partes prontas é da jornada dos pais.
    advanceCompleted: course.audience === 'kids' && course.learner === 'parents',
  })
  return {
    ...view,
    ...(sectionProgress ? { sectionProgress } : {}),
    blocks: withLearnerContext(
      withCertificateState(
        accessible ? view.blocks.filter((b) => accessible.has(b.id)) : view.blocks,
      ),
    ),
    sections: structure.sections.map(
      ({ id, title, objective, blockIds, workspaceBlockId, externalTool, completion }) => ({
        id,
        title,
        // O objetivo é a frase que a autora escreveu para quem aprende: o Início do Arquiteto
        // mostra o da próxima parte ("Próxima parte: Compare. Escolha o pulo...").
        ...(objective.trim() ? { objective: objective.trim() } : {}),
        blockIds: !privileged && sectionState(id)?.status === 'locked' ? [] : blockIds,
        workspaceBlockId:
          !privileged && sectionState(id)?.status === 'locked' ? null : workspaceBlockId,
        externalTool: !privileged && sectionState(id)?.status === 'locked' ? null : externalTool,
        // A criança recebe a VISTA do critério: os objetivos vão com rótulo, dica e tipo,
        // nunca com a regra (o que o servidor confere não sai do members).
        ...(completion && (!sectionProgress || privileged || sectionState(id)?.status !== 'locked')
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
