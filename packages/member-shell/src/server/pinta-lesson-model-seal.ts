import 'server-only'
import {
  PintaLessonModelSchema,
  PintaLessonModelUploadSchema,
  pintaLessonModelKey,
  pintaLessonModelUploadKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import type { PintaCausalStorage } from './pinta-causal-proof'
import { sealVerifiedPintaLessonFile } from './pinta-lesson-file'

/** The caller authorizes the staff session/lesson before opening the didactic private bucket. */
export async function sealPintaLessonModel(
  storage: PintaCausalStorage,
  raw: unknown,
  signal: AbortSignal,
) {
  try {
    const ticket = PintaLessonModelUploadSchema.parse(raw)
    const key = pintaLessonModelKey(ticket.sha256)
    const winner = await sealVerifiedPintaLessonFile(
      storage,
      {
        staged: pintaLessonModelUploadKey(ticket.userId, ticket.lessonId, ticket.requestId),
        final: key,
      },
      {
        bytes: ticket.bytes,
        sha256: ticket.sha256,
        rootId: ticket.root.id,
        name: ticket.root.name,
        kind: ticket.root.kind,
        contentFingerprint: ticket.contentFingerprint,
      },
      signal,
    )
    return PintaLessonModelSchema.parse({
      kind: 'pinta-lesson-model',
      version: 1,
      formatVersion: 8,
      sha256: winner.sha256,
      bytes: winner.gzip.byteLength,
      contentFingerprint: winner.fingerprint,
      root: {
        id: winner.document.root.id,
        name: winner.document.root.name,
        kind: winner.document.root.kind,
      },
      storageRef: 'r2priv:' + key,
    })
  } catch {
    if (signal.aborted) throw signal.reason
    throw Error('Não consegui confirmar o modelo completo da aula. O desenho foi mantido.')
  }
}
