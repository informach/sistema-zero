import { canonicalJson, creationStorageKey } from '@sistemazero/core/creations'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import { awaitWithSignal, readTextBodyWithLimit } from '@sistemazero/core/http'
import { isPintaLessonDelivery, pintaLessonDeliveryForOwner } from '@sistemazero/core/learning'
import {
  type PintaLessonModel,
  PintaLessonModelSchema,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { pintaAssetFromWire } from '@sistemazero/pinta/assets'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { z } from 'zod'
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

type LessonFileOptions = { signal?: AbortSignal; request?: FetchLike; allowLoopbackHttp?: boolean }
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

/** The containing submission/chain must already have been authorized by its BFF route. */
export async function loadPintaLessonDelivery(
  view: unknown,
  owner: { userId: string; blockId?: string },
  options: LessonFileOptions = {},
) {
  try {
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
    return await loadPintaLessonFile(
      { downloadUrl: view.document.downloadUrl, storageKey: snapshot.source.storageKey },
      options,
    )
  } catch (error) {
    if (options.signal?.aborted) throw options.signal.reason
    if (error instanceof LessonDraftOutdatedError) throw error
    throw Error('Não consegui abrir a cópia completa do desenho. Seus dados foram mantidos.')
  }
}

/** The own-account ticket is authorized by the BFF; its URL must still match this profile/block. */
export async function loadPintaLessonDraft(
  view: unknown,
  owner: { userId: string; blockId: string; audience: 'kids' | 'adult' },
  options: LessonFileOptions = {},
) {
  try {
    options.signal?.throwIfAborted()
    if (
      ![owner.userId, owner.blockId].every((id) => z.uuid().safeParse(id).success) ||
      !['kids', 'adult'].includes(owner.audience)
    )
      throw Error('Invalid lesson owner')
    if (
      !record(view) ||
      !record(view.item) ||
      view.item.tool !== 'lesson-pinta' ||
      view.item.itemId !== owner.blockId ||
      !Number.isSafeInteger(view.revision) ||
      Number(view.revision) < 1 ||
      view.item.revision !== view.revision ||
      typeof view.downloadUrl !== 'string' ||
      view.downloadUrl.length > 8192 ||
      (view.parts !== undefined && (!Array.isArray(view.parts) || view.parts.length !== 0))
    )
      throw Error('Invalid lesson draft ticket')
    if (view.item.formatVersion !== 8) {
      if (typeof view.item.formatVersion === 'number' && view.item.formatVersion > 8)
        throw new LessonDraftOutdatedError()
      throw Error('Not a complete lesson draft')
    }
    if (
      view.pintaLessonStorage !== undefined &&
      view.pintaLessonStorage !== PINTA_LESSON_STORAGE_PROTOCOL
    )
      throw new LessonDraftOutdatedError()
    const storageKey =
      view.pintaLessonStorage === PINTA_LESSON_STORAGE_PROTOCOL
        ? pintaLessonDraftSealedKey(
            owner.userId,
            owner.blockId,
            Number(view.revision),
            owner.audience,
          )
        : creationStorageKey(
            owner.userId,
            'lesson-pinta',
            owner.blockId,
            Number(view.revision),
            owner.audience,
          )
    return await loadPintaLessonFile({ downloadUrl: view.downloadUrl, storageKey }, options)
  } catch (error) {
    if (options.signal?.aborted) throw options.signal.reason
    if (error instanceof LessonDraftOutdatedError) throw error
    throw Error('Não consegui abrir o desenho completo da conta. Seus dados foram mantidos.')
  }
}
/** The BFF selected this didactic reference from the authorized block, never from a browser key. */
export async function loadPintaLessonModel(
  view: unknown,
  expected: unknown,
  options: LessonFileOptions = {},
) {
  try {
    options.signal?.throwIfAborted()
    const model = PintaLessonModelSchema.safeParse(expected)
    const offered = PintaLessonModelSchema.safeParse(record(view) ? view.model : null)
    if (
      !model.success ||
      !offered.success ||
      canonicalJson(model.data) !== canonicalJson(offered.data) ||
      !record(view) ||
      typeof view.downloadUrl !== 'string' ||
      view.downloadUrl.length > 8192
    )
      throw Error('Invalid model view')
    const document = await loadPintaLessonFile(
      { downloadUrl: view.downloadUrl, storageKey: pintaLessonModelKey(model.data.sha256) },
      options,
      model.data,
    )
    if (
      document.root.id !== model.data.root.id ||
      document.root.kind !== model.data.root.kind ||
      document.root.name !== model.data.root.name ||
      (await pintaLessonDocumentFingerprint(document)) !== model.data.contentFingerprint
    )
      throw Error('Wrong model content')
    return document
  } catch (error) {
    if (options.signal?.aborted) throw options.signal.reason
    if (error instanceof LessonDraftOutdatedError) throw error
    throw Error('Não consegui abrir o modelo completo da aula. Seus dados foram mantidos.')
  }
}

/** One bounded gzip/UTF8/codec pipeline for already authorized lesson files. */
async function loadPintaLessonFile(
  location: { downloadUrl: string; storageKey: string },
  options: LessonFileOptions = {},
  expectedModel?: PintaLessonModel,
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
    const url = new URL(location.downloadUrl)
    const loopback =
      options.allowLoopbackHttp && url.protocol === 'http:' && url.hostname === '127.0.0.1'
    if (
      (url.protocol !== 'https:' && !loopback) ||
      url.username ||
      url.password ||
      url.hash ||
      !url.pathname.endsWith('/' + location.storageKey)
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
    const compressedChunks: Uint8Array<ArrayBuffer>[] | undefined = expectedModel ? [] : undefined
    let received = 0
    const bounded = response.body.pipeThrough(
      new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
        transform(chunk, controller) {
          received += chunk.byteLength
          if (received > compressedLimit || (expectedModel && received > expectedModel.bytes))
            throw Error('Large lesson copy')
          compressedChunks?.push(Uint8Array.from(chunk))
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
    if (expectedModel && compressedChunks) {
      if (received !== expectedModel.bytes) throw Error('Wrong model bytes')
      const compressed = new Uint8Array(received)
      let offset = 0
      for (const chunk of compressedChunks) {
        compressed.set(chunk, offset)
        offset += chunk.byteLength
      }
      compressedChunks.length = 0
      const digest = new Uint8Array(await owned(() => crypto.subtle.digest('SHA-256', compressed)))
      const sha256 = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
      if (sha256 !== expectedModel.sha256) throw Error('Wrong model digest')
    }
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
