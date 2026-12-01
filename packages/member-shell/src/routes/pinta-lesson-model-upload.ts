import {
  awaitWithSignal,
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import {
  PintaLessonModelSchema,
  PintaLessonModelUploadSchema,
  pintaLessonModelKey,
  pintaLessonModelUploadKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { PintaCausalStorage } from '../server/pinta-causal-proof'
import { sealPintaLessonModel } from '../server/pinta-lesson-model-seal'

const Input = PintaLessonModelUploadSchema.omit({ userId: true, lessonId: true })
type Authorization = { ok: true; userId: string } | { ok: false; status: number; body: unknown }
interface Ports {
  authorize(lessonId: string, signal: AbortSignal): Promise<Authorization>
  presign(key: string, bytes: number, signal: AbortSignal): Promise<string>
  sign(key: string, signal: AbortSignal): Promise<string>
  storage: PintaCausalStorage
}
/** Direct private upload and confirmation; no course content or personal account is written here. */
export function createPintaLessonModelUploadRoutes(ports: Ports) {
  const respond = (status: number, body: unknown) =>
    NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
  const handler =
    (prepare: boolean) =>
    async (request: Request, context: { params: Promise<{ id: string }> }) => {
      const lifetime = new AbortController()
      const signal = AbortSignal.any([request.signal, lifetime.signal, AbortSignal.timeout(50_000)])
      const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
      try {
        const { id } = await owned(() => context.params)
        if (!z.uuid().safeParse(id).success)
          return respond(400, { error: { code: 'VALIDATION_ERROR' } })
        const authorization = await owned(() => ports.authorize(id, signal))
        if (!authorization.ok) return respond(authorization.status, authorization.body)
        if (!z.uuid().safeParse(authorization.userId).success) throw Error('Invalid staff identity')
        const parsed = Input.safeParse(await readJsonBodyWithLimit(request, 16_384, signal))
        if (!parsed.success)
          return respond(400, {
            error: { code: 'VALIDATION_ERROR', message: 'O arquivo do modelo não confere.' },
          })
        const ticket = PintaLessonModelUploadSchema.parse({
          ...parsed.data,
          userId: authorization.userId,
          lessonId: id,
        })
        if (prepare) {
          const key = pintaLessonModelUploadKey(ticket.userId, ticket.lessonId, ticket.requestId)
          const uploadUrl = await owned(() => ports.presign(key, ticket.bytes, signal))
          signal.throwIfAborted()
          return respond(200, { uploadUrl, contentType: 'application/gzip', ticket })
        }
        const model = await owned(() => sealPintaLessonModel(ports.storage, ticket, signal))
        const sourceURL = await owned(() =>
          ports.sign(model.storageRef.slice('r2priv:'.length), signal),
        )
        signal.throwIfAborted()
        return respond(200, { model, sourceURL })
      } catch (error) {
        if (request.signal.aborted) return respond(499, { error: { code: 'REQUEST_CANCELLED' } })
        if (error instanceof RequestBodyTooLargeError)
          return respond(413, { error: { code: 'PAYLOAD_TOO_LARGE' } })
        if (error instanceof InvalidJsonBodyError)
          return respond(400, { error: { code: 'VALIDATION_ERROR' } })
        return respond(503, {
          error: {
            code: 'PINTA_MODEL_UNAVAILABLE',
            message: 'Não consegui confirmar o modelo completo da aula. O desenho foi mantido.',
          },
        })
      } finally {
        lifetime.abort()
      }
    }
  return { PUT: handler(true), POST: handler(false) }
}

/** The queue stores only the command. Mint its private read grant at each send/retry. */
export async function preparePintaLessonModelCommand(
  command: unknown,
  sign: Ports['sign'],
  signal: AbortSignal,
) {
  if (
    !command ||
    typeof command !== 'object' ||
    !('change' in command) ||
    !command.change ||
    typeof command.change !== 'object' ||
    !('type' in command.change) ||
    command.change.type !== 'pinta-model'
  )
    throw new InvalidJsonBodyError()
  const model = PintaLessonModelSchema.safeParse(
    'model' in command.change ? command.change.model : null,
  )
  if (!model.success) throw new InvalidJsonBodyError()
  const sourceURL = await awaitWithSignal(
    () => sign(pintaLessonModelKey(model.data.sha256), signal),
    signal,
  )
  signal.throwIfAborted()
  return { ...command, change: { ...command.change, model: model.data }, modelSourceURL: sourceURL }
}

/** Staff previews select a block from the authorized current/published document, never a browser reference. */
export function createPintaLessonModelPreviewRoute(
  ports: Pick<Ports, 'sign'> & {
    read(
      lessonId: string,
      source: 'draft' | 'published',
      signal: AbortSignal,
    ): Promise<{ status: number; body: unknown }>
  },
) {
  const respond = (status: number, body: unknown) =>
    NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
  return {
    GET: async (request: Request, context: { params: Promise<{ id: string }> }) => {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)]),
        owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
      try {
        const { id } = await owned(() => context.params),
          query = new URL(request.url).searchParams,
          blockId = query.get('blockId'),
          source = query.get('source') ?? 'draft'
        if (
          !z.uuid().safeParse(id).success ||
          !z.uuid().safeParse(blockId).success ||
          !['draft', 'published'].includes(source)
        )
          return respond(400, { error: { code: 'VALIDATION_ERROR' } })
        const result = await owned(() => ports.read(id, source as 'draft' | 'published', signal))
        if (result.status !== 200) return respond(result.status, result.body)
        const body = result.body,
          document = body && typeof body === 'object' && 'document' in body ? body.document : null
        const blocks =
          document &&
          typeof document === 'object' &&
          'blocks' in document &&
          Array.isArray(document.blocks)
            ? document.blocks
            : []
        const block: unknown = blocks.find(
          (item) => item && typeof item === 'object' && 'id' in item && item.id === blockId,
        )
        const content =
          block && typeof block === 'object' && 'content' in block ? block.content : null
        if (
          !content ||
          typeof content !== 'object' ||
          !('kind' in content) ||
          content.kind !== 'pinta' ||
          !('initialAsset' in content)
        )
          return respond(404, { error: { code: 'NOT_FOUND' } })
        const model = PintaLessonModelSchema.safeParse(content.initialAsset)
        if (!model.success) return respond(404, { error: { code: 'NOT_FOUND' } })
        const downloadUrl = await owned(() =>
          ports.sign(pintaLessonModelKey(model.data.sha256), signal),
        )
        return respond(200, { model: model.data, downloadUrl })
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
