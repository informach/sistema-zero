import type {
  PensaBoardHistory,
  PensaBoardSave,
  PensaBoardSaveResult,
  PensaBoardView,
  PensaFaiscaSummary,
  PensaOpenQuestion,
} from '@sistemazero/core/pensa'
import type { LearningCreationContext } from '../creations/learning-creation-context'

export interface PensaBoardRepository {
  list(context: LearningCreationContext): Promise<
    Array<{
      id: string
      title: string
      revision: number
      updatedAt: string
      /** A miniatura desenhada do quadro (Marco C, C3b); `null` no quadro salvo antes dela. */
      thumb: string | null
      /** O resumo do quadro da Faísca (lugares e figuras); `null` fora dela ou no salvo antes. */
      faisca: PensaFaiscaSummary | null
    }>
  >
  get(context: LearningCreationContext, id: string): Promise<PensaBoardView>
  history(context: LearningCreationContext, id: string): Promise<PensaBoardHistory>
  version(context: LearningCreationContext, id: string, revision: number): Promise<PensaBoardView>
  save(
    context: LearningCreationContext,
    id: string,
    input: PensaBoardSave,
  ): Promise<PensaBoardSaveResult>
  delete(context: LearningCreationContext, id: string): Promise<void>
  /** As dúvidas em aberto dos quadros do dono (registros do tipo Dúvida sem `resolved`). */
  openQuestions(context: LearningCreationContext): Promise<PensaOpenQuestion[]>
}
