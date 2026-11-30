import { awaitWithSignal } from '@sistemazero/core/http'
import { isPintaLessonDelivery, pintaLessonDeliveryForOwner } from '@sistemazero/core/learning'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { MembersClient } from '../server/clients'
import { r2PresignGetUgc } from '../server/r2'
import type { SessionModule } from '../server/session'

/** Sign only a snapshot returned by the authorized own-submission/chain service. */
export function createPintaLessonReadRoutes(
  session: Pick<SessionModule, 'getSession'>,
  members: Pick<MembersClient, 'getOwnPintaSubmission' | 'getPintaCarryover'>,
  sign: typeof r2PresignGetUgc = r2PresignGetUgc,
) {
  const respond = (status: number, body: unknown) =>
    NextResponse.json(body, {
      status,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  const route = (kind: 'own' | 'chain') => ({
    GET: async (
      request: Request,
      context: { params: Promise<{ lessonId: string; blockId: string }> },
    ) => {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)])
      const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
      try {
        const user = await owned(() => session.getSession())
        if (!user)
          return respond(401, { error: { code: 'UNAUTHORIZED', message: 'Sessão expirada.' } })
        if (user.status !== 'active')
          return respond(403, {
            error: { code: 'FORBIDDEN', message: 'Esta sessão não pode abrir o desenho.' },
          })
        const { lessonId, blockId } = await owned(() => context.params)
        if (![lessonId, blockId].every((id) => z.uuid().safeParse(id).success))
          return respond(400, {
            error: { code: 'VALIDATION_ERROR', message: 'Atividade inválida.' },
          })
        const result = await owned(() =>
          kind === 'own'
            ? members.getOwnPintaSubmission(lessonId, blockId)
            : members.getPintaCarryover(lessonId, blockId),
        )
        if (result.status !== 200) return respond(result.status, result.body)
        const raw = result.body?.asset
        if (
          !raw ||
          typeof raw !== 'object' ||
          !('kind' in raw) ||
          raw.kind !== 'pinta-lesson-delivery'
        )
          return respond(result.status, result.body ?? { asset: null })
        // In a chain the preceding block is selected by Members, never by query/client storage keys.
        const expected =
          kind === 'own' ? blockId : isPintaLessonDelivery(raw) ? raw.source.itemId : blockId
        const snapshot = pintaLessonDeliveryForOwner(raw, { userId: user.id, blockId: expected })
        if (!snapshot) throw Error('Invalid authorized snapshot')
        const downloadUrl = await owned(() =>
          sign(snapshot.source.storageKey, {
            expiresInSeconds: 300,
            responseContentType: 'application/gzip',
          }),
        )
        return respond(200, { asset: snapshot, document: { snapshot, downloadUrl } })
      } catch {
        return request.signal.aborted
          ? respond(499, {
              error: { code: 'REQUEST_CANCELLED', message: 'A leitura foi cancelada.' },
            })
          : respond(503, {
              error: {
                code: 'PINTA_DOCUMENT_UNAVAILABLE',
                message: 'Não consegui abrir o desenho guardado. Seus dados foram mantidos.',
              },
            })
      }
    },
  })
  return { own: route('own'), chain: route('chain') }
}
