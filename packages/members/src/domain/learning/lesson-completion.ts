import {
  isLegacyMaterialLesson,
  isVideoOnlySection,
  lessonCompletionRequirements,
  type SectionProgressView,
} from '@sistemazero/core/learning'
import type { LessonWithContent } from '../course/course'
import {
  CertificateGateNotIssuedError,
  LessonComingSoonError,
  MoldaGateNotSubmittedError,
  PensaGateNotSubmittedError,
  PintaGateNotSubmittedError,
  QuizGateNotPassedError,
  StudioGateNotSubmittedError,
} from '../course/course.errors'
import { LearningGateError, SectionGateError } from './learning.errors'
import type { CalculateSectionProgressInput } from './section-progress-calculation'

type CompletionFacts = Pick<
  CalculateSectionProgressInput,
  | 'structure'
  | 'learning'
  | 'quizzes'
  | 'submissions'
  | 'certificateIssued'
  | 'lessonCompleted'
  | 'mediatedSectionIds'
>

/** Same criteria for public legacy completion and the native learner pipeline. */
export function learningLessonRequirements(
  lesson: LessonWithContent,
  facts: CompletionFacts,
  sectionProgress: SectionProgressView | undefined,
) {
  const { structure } = facts
  return lessonCompletionRequirements({
    sectionProgress,
    videoBlockIds: structure.legacyLayout
      ? structure.sections
          .filter((section) => isVideoOnlySection(section, lesson.blocks))
          .flatMap((section) => section.completion?.blockIds ?? [])
      : [],
    // Instrução mediada no encontro ao vivo: o vídeo da parte aberta pela professora.
    mediatedBlockIds: structure.sections
      .filter((section) => facts.mediatedSectionIds?.has(section.id))
      .flatMap((section) => section.blockIds),
    materialBlockIds:
      structure.legacyLayout && isLegacyMaterialLesson(lesson.blocks)
        ? lesson.blocks.filter((block) => block.kind === 'ebook').map((block) => block.id)
        : [],
    completed: facts.lessonCompleted,
    sections: structure.sections,
    learningProgress: facts.learning,
    blocks: lesson.blocks.map((block) => ({
      ...block,
      blockRevision: block.contentRevision,
      quizState: { passed: facts.quizzes.get(block.id)?.everPassed ?? false },
      studioState: { submitted: facts.submissions.has(block.id) },
      pintaState: { submitted: facts.submissions.has(block.id) },
      moldaState: { submitted: facts.submissions.has(block.id) },
      pensaState: { submitted: facts.submissions.has(block.id) },
      certificateState: { issued: facts.certificateIssued },
    })),
  })
}

export function assertLessonRequirements(
  requirements: ReturnType<typeof lessonCompletionRequirements>,
) {
  const missing = requirements.find((requirement) => !requirement.complete)
  if (!missing) return
  switch (missing.reason) {
    case 'SECTION_GATE_INCOMPLETE':
    case 'VIDEO_GATE_NOT_WATCHED':
    case 'MATERIAL_GATE_NOT_ACCESSED':
      throw new SectionGateError()
    case 'LESSON_COMING_SOON':
      throw new LessonComingSoonError()
    case 'LEARNING_GATE_INCOMPLETE':
      throw new LearningGateError()
    case 'QUIZ_GATE_NOT_PASSED':
      throw new QuizGateNotPassedError()
    case 'STUDIO_GATE_NOT_SUBMITTED':
      throw new StudioGateNotSubmittedError()
    case 'PINTA_GATE_NOT_SUBMITTED':
      throw new PintaGateNotSubmittedError()
    case 'PENSA_GATE_NOT_SUBMITTED':
      throw new PensaGateNotSubmittedError()
    case 'MOLDA_GATE_NOT_SUBMITTED':
      throw new MoldaGateNotSubmittedError()
    case 'CERTIFICATE_GATE_NOT_ISSUED':
      throw new CertificateGateNotIssuedError()
  }
}
