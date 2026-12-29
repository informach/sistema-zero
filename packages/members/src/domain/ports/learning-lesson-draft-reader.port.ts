import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CreationDraftState, CreationTool } from '../creations/creation'

export type LessonDraftTool = Extract<
  CreationTool,
  'lesson-studio' | 'lesson-pinta' | 'lesson-molda' | 'lesson-pensa'
>

export interface LearningLessonDraftReader {
  read(
    context: LearningStorageContext,
    lessonId: string,
    tool: LessonDraftTool,
    blockIds: readonly string[],
    /**
     * Virada, lote V6: de onde o perfil da escola (sem criador) lê. Ausente = o canônico (a
     * verificação de projeto); `legacy` = a régua antiga (a guarda do envio antigo do Pinta).
     */
    options?: { schoolProfile?: 'canonical' | 'legacy' },
  ): Promise<(CreationDraftState & { formatVersion: number })[]>
}
