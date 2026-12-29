import type { AuthorizedLessonCreationContext } from '../creations/lesson-creation-context'

/** Fonte curricular por operação. Não escreve índice, não importa histórico e não autoriza byte proof. */
export interface LessonCreationAccess {
  authorize(request: unknown): Promise<AuthorizedLessonCreationContext>
}

/** Para a persistência futura: toda SQL preserva o checkpoint e a menor janela originais. */
export interface LessonCreationSqlWindow {
  readonly validUntil: string
  assertCurrent(): number
  beforeSql(): Promise<void>
}
