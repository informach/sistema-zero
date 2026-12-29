import type { SectionProjectLiveContext } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { StudioProjectCuration } from '@sistemazero/core/studio/project-capabilities'
import type { StudioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'

/** Sessão, autoria e vínculo reais do projeto. A licença do curso continua separada. */
export interface LearningLiveProjectReader {
  read(
    context: LearningStorageContext,
    input: {
      lessonId: string
      live: SectionProjectLiveContext
      subject: StudioRuntimeSubject
    },
  ): Promise<{
    baselineId: string
    curation: StudioProjectCuration
    checkedAt: string
    validUntil: string
  }>
}
