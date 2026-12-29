import {
  LESSON_LEARNER_NOTE_MAX,
  type LessonLearnerNote,
  type LessonLearnerNoteKind,
  LessonLearnerNoteSavedSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { apiSend } from './api'

/** O tipo na conta e o fim da chave antiga do aparelho. */
const PARTES = [
  ['aprendi_sei', 'sei'],
  ['aprendi_suponho', 'suponho'],
  ['aprendi_verificar', 'verificar'],
] as const satisfies readonly (readonly [LessonLearnerNoteKind, string])[]

/**
 * Sobe para a conta o "aprendi" do Inventor que estava só no aparelho (a parte que ainda não tem
 * texto na conta). A chave do aparelho sai quando a conta confirma; se falhar, fica para a próxima
 * abertura.
 */
export async function subirAprendiDoAparelho({
  viewerId,
  lessonId,
  base,
  textoDe,
  aoGuardar,
}: {
  viewerId: string
  lessonId: string
  base: string
  textoDe: (kind: LessonLearnerNoteKind, sectionId: string | null) => string
  aoGuardar: (nota: LessonLearnerNote) => void
}) {
  for (const [kind, fim] of PARTES) {
    const chave = `${base}:${fim}`
    try {
      const texto = (window.localStorage.getItem(chave) ?? '')
        .trim()
        .slice(0, LESSON_LEARNER_NOTE_MAX)
      if (!texto || textoDe(kind, null)) continue
      const body = await apiSend<unknown>(
        `/api/members/lessons/${encodeURIComponent(lessonId)}/learner-notes`,
        'PUT',
        { kind, sectionId: null, text: texto, spoken: false },
        { 'x-sz-viewer': viewerId },
      )
      const salvo = LessonLearnerNoteSavedSchema.safeParse(body)
      if (!salvo.success) return
      window.localStorage.removeItem(chave)
      aoGuardar(salvo.data.note)
    } catch {
      return
    }
  }
}
