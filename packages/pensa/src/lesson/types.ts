import type { PensaBoardDocument } from '@sistemazero/core/pensa'

export interface PensaLessonHandle {
  /** `null` enquanto há texto sem aplicar, conflito ou gravação que não foi confirmada. */
  flush(): Promise<PensaBoardDocument | null>
}
