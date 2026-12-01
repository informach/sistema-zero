import 'server-only'
import { creationStorageKey } from '@sistemazero/core/creations'
import {
  PintaLessonDraftTicketSchema,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import type { PintaCausalStorage } from './pinta-causal-proof'
import { sealVerifiedPintaLessonFile } from './pinta-lesson-file'

export class PintaLessonSealError extends Error {
  constructor() {
    super(
      'Não consegui confirmar o desenho completo para guardar na conta. Seus dados foram mantidos.',
    )
  }
}

/** Same complete-file admission as teacher models; the account reservation still owns its identity. */
export async function sealPintaLessonDraft(
  storage: PintaCausalStorage,
  raw: unknown,
  ownerSignal: AbortSignal,
) {
  const parsed = PintaLessonDraftTicketSchema.safeParse(raw)
  if (!parsed.success) throw new PintaLessonSealError()
  const ticket = parsed.data
  try {
    const winner = await sealVerifiedPintaLessonFile(
      storage,
      {
        staged: creationStorageKey(
          ticket.userId,
          'lesson-pinta',
          ticket.blockId,
          ticket.revision,
          ticket.audience,
        ),
        final: pintaLessonDraftSealedKey(
          ticket.userId,
          ticket.blockId,
          ticket.revision,
          ticket.audience,
        ),
      },
      ticket,
      ownerSignal,
    )
    return { ticket, sha256: winner.sha256 }
  } catch {
    if (ownerSignal.aborted) throw ownerSignal.reason
    throw new PintaLessonSealError()
  }
}
