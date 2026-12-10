import { pintaLessonSourceKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  PintaLessonDeliveryInputSchema,
  type PintaLessonDeliveryPlan,
  pintaLessonDeliveryForOwner,
} from '@sistemazero/core/learning'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import type { CallOpts, GatewayModule, GatewayResponse } from '../server/gateway'
import { readLearningDeliverySession } from '../server/learning-delivery-session'
import { r2CopyObjectUgc, r2PresignGetUgc } from '../server/r2'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '../server/read-json-body'
import type { SessionModule } from '../server/session'

/** Small public request; the full drawing travels only between private storage and Members. */
export function createPintaLessonDeliveryRoutes(
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken' | 'audience'>,
  gateway: {
    gatewayFetch(path: string, opts: CallOpts): Promise<GatewayResponse<PintaLessonDeliveryPlan>>
    gatewayFetchHmac(path: string, opts: CallOpts): Promise<GatewayResponse>
    refreshSession: GatewayModule['refreshSession']
  },
  storage: { copy: typeof r2CopyObjectUgc; sign: typeof r2PresignGetUgc } = {
    copy: r2CopyObjectUgc,
    sign: r2PresignGetUgc,
  },
) {
  const respond = (status: number, body: unknown) =>
    NextResponse.json(body, {
      status,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  const denied = (status: number, code: string, message: string) =>
    respond(status, { error: { code, message } })
  return {
    POST: async (
      request: Request,
      context: { params: Promise<{ lessonId: string; blockId: string }> },
    ) => {
      const lifetime = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)])
      const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, lifetime)
      try {
        const current = await owned(() => readLearningDeliverySession(session, gateway))
        if (current.state !== 'resolved')
          return denied(current.status, current.code, current.message)
        const { user, actor } = current
        if (user.status !== 'active' || isReadonlyImpersonation(user))
          return denied(403, 'FORBIDDEN', 'Não é possível enviar nesta sessão.')
        if (request.headers.get('x-sz-viewer') !== user.id)
          return denied(409, 'VIEWER_CHANGED', 'O perfil mudou. Abra esta página de novo.')
        const { lessonId, blockId } = await owned(() => context.params)
        if (![lessonId, blockId].every((id) => z.uuid().safeParse(id).success))
          return denied(400, 'VALIDATION_ERROR', 'Atividade inválida.')
        let raw: unknown
        try {
          raw = await owned(() => readJsonBodyWithLimit(request, 8192, lifetime))
        } catch (error) {
          lifetime.throwIfAborted()
          return denied(
            error instanceof RequestBodyTooLargeError ? 413 : 400,
            'VALIDATION_ERROR',
            'Confira o desenho e o recado antes de enviar.',
          )
        }
        const input = PintaLessonDeliveryInputSchema.safeParse(raw)
        if (!input.success)
          return denied(
            400,
            'VALIDATION_ERROR',
            'Confira o desenho salvo e escreva até 1.000 caracteres.',
          )
        const path = '/lessons/' + lessonId + '/blocks/' + blockId
        const prepared = await owned(() =>
          gateway.gatewayFetch('/members' + path + '/pinta-document-prepare', {
            method: 'POST',
            body: input.data,
            signal: lifetime,
          }),
        )
        if (prepared.status !== 200) return respond(prepared.status, prepared.body)
        const plan = prepared.body
        if (plan.completed) return respond(200, plan.result)
        const snapshot = pintaLessonDeliveryForOwner(plan.snapshot, { userId: user.id, blockId })
        if (
          !snapshot ||
          snapshot.requestId !== input.data.requestId ||
          snapshot.copyGeneration !== plan.copyGeneration ||
          snapshot.blockRevision !== input.data.revision ||
          snapshot.source.revision !== input.data.sourceRevision ||
          plan.copies.length !== 1 ||
          plan.copies[0]?.destination !== snapshot.source.storageKey ||
          // Lote V6: o selado do V1 ou, com a fonte em `canonical`, o objeto canônico da aula do
          // próprio dono (a mesma régua do Members, no core).
          !pintaLessonSourceKey(
            plan.copies[0]?.source ?? '',
            user.id,
            blockId,
            input.data.sourceRevision,
            session.audience,
          )
        )
          return denied(
            503,
            'PINTA_DELIVERY_FAILED',
            'A cópia do desenho não pôde ser conferida. Tente novamente.',
          )
        const copy = plan.copies[0]
        if (!copy) throw Error('Missing lesson copy')
        await owned(() => storage.copy(copy.source, copy.destination))
        const url = await owned(() => storage.sign(snapshot.source.storageKey))
        const committed = await owned(() =>
          gateway.gatewayFetchHmac('/members/internal' + path + '/pinta-document-commit', {
            method: 'POST',
            signal: lifetime,
            body: {
              actor,
              input: input.data,
              copyGeneration: plan.copyGeneration,
              source: { storageKey: snapshot.source.storageKey, url },
            },
          }),
        )
        return respond(committed.status, committed.body)
      } catch {
        if (request.signal.aborted)
          return denied(499, 'REQUEST_CANCELLED', 'O envio foi cancelado.')
        // Never delete an uncertain generation or reflect private signed URLs/provider errors.
        return denied(
          503,
          'PINTA_DELIVERY_FAILED',
          'Não foi possível confirmar o envio. Seu desenho continua guardado; tente novamente.',
        )
      }
    },
  }
}
