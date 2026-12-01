import { awaitWithSignal } from '@sistemazero/core/http'
import { isPintaLessonDelivery, pintaLessonDeliveryForOwner } from '@sistemazero/core/learning'
import {
  PintaLessonModelSchema,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { MembersClient } from '../server/clients'
import { pintaLessonReadView } from '../server/pinta-lesson-read-view'
import { r2PresignGetPrivate, r2PresignGetUgc } from '../server/r2'
import type { SessionModule } from '../server/session'

/** Sign only a snapshot returned by the authorized own-submission/chain service. */
export function createPintaLessonReadRoutes(
  session: Pick<SessionModule, 'getSession'>,
  members: Pick<MembersClient, 'getOwnPintaSubmission' | 'getPintaCarryover' | 'getArtSlots'>,
  sign: typeof r2PresignGetUgc = r2PresignGetUgc,
) {
  const respond = (status: number, body: unknown) =>
    NextResponse.json(body, {
      status,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  const route = (kind: 'own' | 'chain' | 'art') => ({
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
        if (kind === 'art') {
          const result = await owned(() => members.getArtSlots(lessonId, blockId))
          if (result.status !== 200) return respond(result.status, result.body)
          if (!result.body || !Array.isArray(result.body.slots))
            throw Error('Invalid authorized art slots')
          const slots = []
          for (const slot of result.body.slots) {
            const raw = slot.asset
            if (
              raw &&
              typeof raw === 'object' &&
              'kind' in raw &&
              raw.kind === 'pinta-lesson-delivery'
            ) {
              if (!isPintaLessonDelivery(raw)) throw Error('Invalid authorized art document')
              const view = await pintaLessonReadView(
                raw,
                { userId: user.id, blockId: raw.source.itemId },
                sign,
                signal,
              )
              slots.push({ ...slot, ...view })
            } else slots.push(slot)
          }
          return respond(200, { slots })
        }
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
        return respond(
          200,
          await pintaLessonReadView(snapshot, { userId: user.id, blockId: expected }, sign, signal),
        )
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
  return { own: route('own'), chain: route('chain'), art: route('art') }
}

/** Private didactic model chosen by the freshly authorized lesson/block; URL query keys are ignored. */
export function createPintaLessonModelReadRoute(
  session: Pick<SessionModule, 'getSession'>,
  members: Pick<MembersClient, 'getPintaModel'>,
  sign: typeof r2PresignGetPrivate = r2PresignGetPrivate,
) {
  const respond = (status: number, body: unknown) =>
    NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
  return {
    GET: async (
      request: Request,
      context: { params: Promise<{ lessonId: string; blockId: string }> },
    ) => {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)]),
        owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
      try {
        const user = await owned(() => session.getSession())
        if (!user) return respond(401, { error: { code: 'UNAUTHORIZED' } })
        if (user.status !== 'active') return respond(403, { error: { code: 'FORBIDDEN' } })
        const { lessonId, blockId } = await owned(() => context.params)
        if (![lessonId, blockId].every((id) => z.uuid().safeParse(id).success))
          return respond(400, { error: { code: 'VALIDATION_ERROR' } })
        const result = await owned(() => members.getPintaModel(lessonId, blockId, signal))
        if (result.status !== 200) return respond(result.status, result.body)
        const model = PintaLessonModelSchema.parse(result.body?.model)
        const downloadUrl = await owned(() =>
          sign(pintaLessonModelKey(model.sha256), {
            expiresInSeconds: 300,
            responseCacheControl: 'private, no-store',
          }),
        )
        return respond(200, { model, downloadUrl })
      } catch {
        return respond(request.signal.aborted ? 499 : 503, {
          error: {
            code: request.signal.aborted ? 'REQUEST_CANCELLED' : 'PINTA_MODEL_UNAVAILABLE',
            message: 'Não consegui abrir o modelo completo. Seus dados foram mantidos.',
          },
        })
      }
    },
  }
}
