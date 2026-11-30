import 'server-only'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  type PintaLessonDeliveryReadView,
  pintaLessonDeliveryForOwner,
} from '@sistemazero/core/learning'
import { NextResponse } from 'next/server'
import { z } from 'zod'

export type PintaLessonFileSigner = (
  key: string,
  options: { expiresInSeconds: number; responseContentType: string },
) => Promise<string>

/** Authorization of the containing lesson/review must happen before calling this signer. */
export async function pintaLessonReadView(
  raw: unknown,
  owner: { userId: string; blockId: string },
  sign: PintaLessonFileSigner,
  signal: AbortSignal,
): Promise<PintaLessonDeliveryReadView> {
  signal.throwIfAborted()
  const snapshot = pintaLessonDeliveryForOwner(raw, owner)
  if (!snapshot) throw Error('A cópia do desenho não corresponde à entrega autorizada.')
  const downloadUrl = await awaitWithSignal(
    () =>
      sign(snapshot.source.storageKey, {
        expiresInSeconds: 300,
        responseContentType: 'application/gzip',
      }),
    signal,
  )
  signal.throwIfAborted()
  return { asset: snapshot, document: { snapshot, downloadUrl } }
}

type AuthorizedReview =
  | { ok: true; owner: { userId: string; blockId: string }; snapshot: unknown }
  | { ok: false; status: number; body: unknown }

/** A current/previous/evidence reader reauthorizes its record, then matches the displayed generation. */
export function createPintaLessonReviewRead<Params>(
  authorize: (
    params: Params,
    version: 'current' | 'previous',
    signal: AbortSignal,
    query: URLSearchParams,
  ) => Promise<AuthorizedReview>,
  sign: PintaLessonFileSigner,
) {
  const respond = (status: number, body: unknown) =>
    NextResponse.json(body, {
      status,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  return async (request: Request, context: { params: Promise<Params> }) => {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)])
    try {
      const query = new URL(request.url).searchParams
      const requestId = query.get('requestId'),
        generation = query.get('copyGeneration')
      const version = query.get('version') ?? 'current'
      if (
        !z.uuid().safeParse(requestId).success ||
        !z.uuid().safeParse(generation).success ||
        (version !== 'current' && version !== 'previous')
      )
        return respond(400, { error: { code: 'VALIDATION_ERROR', message: 'Cópia inválida.' } })
      const params = await awaitWithSignal(() => context.params, signal)
      const result = await awaitWithSignal(() => authorize(params, version, signal, query), signal)
      if (!result.ok) return respond(result.status, result.body)
      const snapshot = pintaLessonDeliveryForOwner(result.snapshot, result.owner)
      if (!snapshot || snapshot.requestId !== requestId || snapshot.copyGeneration !== generation)
        return respond(409, {
          error: {
            code: 'PINTA_COPY_CHANGED',
            message: 'A entrega mudou. Abra de novo para ver a cópia atual.',
          },
        })
      return respond(200, await pintaLessonReadView(snapshot, result.owner, sign, signal))
    } catch {
      return request.signal.aborted
        ? respond(499, {
            error: { code: 'REQUEST_CANCELLED', message: 'A leitura foi cancelada.' },
          })
        : respond(503, {
            error: {
              code: 'PINTA_DOCUMENT_UNAVAILABLE',
              message: 'Não consegui abrir a cópia do desenho. Tente novamente.',
            },
          })
    }
  }
}
