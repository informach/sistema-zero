import { awaitWithSignal, readTextBodyWithLimit } from '@sistemazero/core/http'
import { isPintaLessonDelivery, pintaLessonDeliveryForOwner } from '@sistemazero/core/learning'
import { pintaAssetFromWire } from '@sistemazero/pinta/assets'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import type { FetchLike } from './creations-cloud'
import { LessonDraftOutdatedError } from './lesson-draft-cloud'

/** One complete seed representation; the native codec remains the only drawing serializer. */
export async function decodePintaLessonSeed(raw: unknown) {
  let json: string
  if (typeof raw === 'string') json = raw
  else if (raw && typeof raw === 'object' && 'format' in raw && raw.format === 'pinta-lesson')
    json = JSON.stringify(raw)
  else {
    const asset = pintaAssetFromWire(raw)
    const encoded = asset && (await writePintaLessonDocument(asset, [asset]))
    if (!encoded || !encoded.ok)
      throw Error('O desenho e todas as suas peças precisam estar completos.')
    json = encoded.json
  }
  const decoded = await readPintaLessonDocument(json)
  if (!decoded.ok) {
    if (decoded.reason === 'unsupported') throw new LessonDraftOutdatedError()
    throw Error('O desenho e todas as suas peças precisam estar completos.')
  }
  return { json, root: decoded.root, assets: decoded.assets }
}

/** The containing submission/chain must already have been authorized by its BFF route. */
export async function loadPintaLessonDelivery(
  view: unknown,
  owner: { userId: string; blockId?: string },
  options: { signal?: AbortSignal; request?: FetchLike; allowLoopbackHttp?: boolean } = {},
) {
  const lifetime = new AbortController()
  const signal = AbortSignal.any([
    lifetime.signal,
    AbortSignal.timeout(50_000),
    ...(options.signal ? [options.signal] : []),
  ])
  const owned = <T>(operation: () => Promise<T>) => awaitWithSignal(operation, signal)
  let response: Response | undefined
  let pipeline: ReadableStream<Uint8Array<ArrayBuffer>> | undefined
  try {
    signal.throwIfAborted()
    if (
      !view ||
      typeof view !== 'object' ||
      !('asset' in view) ||
      !isPintaLessonDelivery(view.asset) ||
      !('document' in view) ||
      !view.document ||
      typeof view.document !== 'object' ||
      !('snapshot' in view.document) ||
      !('downloadUrl' in view.document) ||
      typeof view.document.downloadUrl !== 'string' ||
      view.document.downloadUrl.length > 8192
    )
      throw Error('Invalid lesson download')
    const expected = { userId: owner.userId, blockId: owner.blockId ?? view.asset.source.itemId }
    const asset = pintaLessonDeliveryForOwner(view.asset, expected)
    const snapshot = pintaLessonDeliveryForOwner(view.document.snapshot, expected)
    if (!asset || !snapshot || JSON.stringify(asset) !== JSON.stringify(snapshot))
      throw Error('Wrong lesson download')
    const url = new URL(view.document.downloadUrl)
    const loopback =
      options.allowLoopbackHttp && url.protocol === 'http:' && url.hostname === '127.0.0.1'
    if (
      (url.protocol !== 'https:' && !loopback) ||
      url.username ||
      url.password ||
      url.hash ||
      !url.pathname.endsWith('/' + snapshot.source.storageKey)
    )
      throw Error('Wrong lesson URL')
    const request = options.request ?? fetch
    response = await owned(() =>
      request(url, { signal, redirect: 'error', credentials: 'omit', cache: 'no-store' }),
    )
    if (!response.ok || !response.body) throw Error('Missing lesson copy')
    const compressedLimit = 40 * 1024 * 1024
    if (Number(response.headers.get('content-length')) > compressedLimit)
      throw Error('Large lesson copy')
    let received = 0
    const bounded = response.body.pipeThrough(
      new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
        transform(chunk, controller) {
          received += chunk.byteLength
          if (received > compressedLimit) throw Error('Large lesson copy')
          controller.enqueue(chunk)
        },
      }),
    )
    pipeline = bounded
    const utf8 = new TextDecoder('utf-8', { fatal: true })
    const plain = bounded.pipeThrough(new DecompressionStream('gzip')).pipeThrough(
      new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
        transform(chunk, controller) {
          utf8.decode(chunk, { stream: true })
          controller.enqueue(chunk)
        },
        flush() {
          utf8.decode()
        },
      }),
    )
    pipeline = plain
    const json = await readTextBodyWithLimit(
      { headers: new Headers(), body: plain },
      MAX_PINTA_LESSON_DOCUMENT_BYTES,
      signal,
    )
    return await owned(() => decodePintaLessonSeed(json))
  } catch (error) {
    if (options.signal?.aborted) throw options.signal.reason
    if (error instanceof LessonDraftOutdatedError) throw error
    throw Error('Não consegui abrir a cópia completa do desenho. Seus dados foram mantidos.')
  } finally {
    lifetime.abort()
    if (pipeline && !pipeline.locked) void pipeline.cancel().catch(() => {})
    if (response?.body && !response.body.locked) void response.body.cancel().catch(() => {})
  }
}
