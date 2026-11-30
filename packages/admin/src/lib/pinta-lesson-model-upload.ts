import { canonicalJson } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  PINTA_LESSON_MODEL_PROTOCOL,
  type PintaLessonModel,
  PintaLessonModelSchema,
  PintaLessonModelUploadSchema,
  pintaLessonModelUploadKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'

interface Ports {
  send(method: 'PUT' | 'POST', body: unknown, signal: AbortSignal): Promise<unknown>
  put(url: string, bytes: Uint8Array<ArrayBuffer>, signal: AbortSignal): Promise<void>
  allowLoopbackHttp?: boolean
}
interface Prepared {
  json: string
  gzip: Uint8Array<ArrayBuffer>
  input: {
    protocol: typeof PINTA_LESSON_MODEL_PROTOCOL
    requestId: string
    bytes: number
    sha256: string
    root: PintaLessonModel['root']
    contentFingerprint: string
  }
  confirmed?: PintaLessonModel
}
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const sameContent = (model: PintaLessonModel, input: Prepared['input']) =>
  canonicalJson(model.root) === canonicalJson(input.root) &&
  model.contentFingerprint === input.contentFingerprint

/** One owner per form opening. An uncertain confirmation keeps its exact gzip/requestId for retry. */
export class PintaLessonModelUpload {
  private prepared: Prepared | null = null
  private running: Promise<PintaLessonModel> | null = null
  constructor(
    private readonly lessonId: string,
    private readonly ports: Ports,
    private readonly authorId: string,
  ) {}
  upload(
    json: string,
    signal: AbortSignal,
    assertCurrent: () => void,
    previous?: unknown,
  ): Promise<PintaLessonModel> {
    const preceding = this.running
    const job = (async () => {
      if (preceding)
        await awaitWithSignal(
          () =>
            preceding.then(
              () => {},
              () => {},
            ),
          signal,
        )
      return this.performUpload(json, signal, assertCurrent, previous)
    })()
    this.running = job
    const clear = () => {
      if (this.running === job) this.running = null
    }
    void job.then(clear, clear)
    return job
  }
  private async performUpload(
    json: string,
    signal: AbortSignal,
    assertCurrent: () => void,
    previous?: unknown,
  ): Promise<PintaLessonModel> {
    const current = () => {
      signal.throwIfAborted()
      assertCurrent()
    }
    const owned = async <T>(operation: () => Promise<T>) => {
      current()
      const result = await awaitWithSignal(operation, signal)
      current()
      return result
    }
    current()
    const document = await owned(() => readPintaLessonDocument(json))
    if (!document.ok)
      throw Error('O modelo e todas as peças precisam estar completos. A edição foi mantida.')
    const contentFingerprint = await owned(() => pintaLessonDocumentFingerprint(document))
    if (!contentFingerprint) throw Error('Não foi possível conferir o modelo completo.')
    const root = { id: document.root.id, name: document.root.name, kind: document.root.kind }
    if (this.prepared?.json !== json) {
      const gzip = new Uint8Array(
        await owned(() =>
          new Response(
            new Blob([json]).stream().pipeThrough(new CompressionStream('gzip')),
          ).arrayBuffer(),
        ),
      )
      if (!gzip.length || gzip.length > 40 * 1024 * 1024)
        throw Error('O modelo completo excede o tamanho permitido. A edição foi mantida.')
      const digest = new Uint8Array(await owned(() => crypto.subtle.digest('SHA-256', gzip)))
      const sha256 = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
      this.prepared = {
        json,
        gzip,
        input: {
          protocol: PINTA_LESSON_MODEL_PROTOCOL,
          requestId: crypto.randomUUID(),
          bytes: gzip.length,
          sha256,
          root,
          contentFingerprint,
        },
      }
    }
    const prepared = this.prepared
    if (!prepared) throw Error('A captura do modelo não está disponível.')
    const old = PintaLessonModelSchema.safeParse(previous)
    // A progress fingerprint excludes asset names; only the complete compressed file proves this model is unchanged.
    if (
      old.success &&
      sameContent(old.data, prepared.input) &&
      old.data.sha256 === prepared.input.sha256 &&
      old.data.bytes === prepared.input.bytes
    )
      return old.data
    if (prepared.confirmed) return structuredClone(prepared.confirmed)
    const target = await owned(() => this.ports.send('PUT', prepared.input, signal))
    if (!object(target) || typeof target.uploadUrl !== 'string')
      throw Error('Não foi possível preparar o arquivo privado.')
    const ticket = PintaLessonModelUploadSchema.safeParse(target.ticket)
    if (!ticket.success || ticket.data.lessonId !== this.lessonId)
      throw Error('A autorização do arquivo pertence a outra aula.')
    if (ticket.data.userId !== this.authorId)
      throw Error(
        'A sessão da autoria mudou. Reabra a aula nesta conta; seu desenho local foi mantido.',
      )
    const { userId, lessonId, ...echo } = ticket.data
    if (canonicalJson(echo) !== canonicalJson(prepared.input))
      throw Error('A autorização difere da captura completa.')
    const url = new URL(target.uploadUrl),
      key = pintaLessonModelUploadKey(userId, lessonId, prepared.input.requestId)
    const loopback =
      this.ports.allowLoopbackHttp && url.protocol === 'http:' && url.hostname === '127.0.0.1'
    if (
      (url.protocol !== 'https:' && !loopback) ||
      url.username ||
      url.password ||
      url.hash ||
      !url.pathname.endsWith('/' + key)
    )
      throw Error('O destino privado não confere.')
    await owned(() => this.ports.put(url.href, prepared.gzip, signal))
    const confirmation = await owned(() => this.ports.send('POST', prepared.input, signal))
    const parsed = PintaLessonModelSchema.safeParse(
      object(confirmation) ? confirmation.model : null,
    )
    if (
      !parsed.success ||
      !sameContent(parsed.data, prepared.input) ||
      parsed.data.bytes !== prepared.input.bytes ||
      parsed.data.sha256 !== prepared.input.sha256
    )
      throw Error('A confirmação não corresponde ao modelo completo. A edição foi mantida.')
    prepared.confirmed = parsed.data
    return structuredClone(parsed.data)
  }
}
