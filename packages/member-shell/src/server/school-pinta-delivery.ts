import 'server-only'
import { gunzipSync } from 'node:zlib'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  isPintaLessonDelivery,
  PintaLessonDeliveryInputSchema,
  pintaLessonDeliveryForOwner,
} from '@sistemazero/core/learning'
import {
  PintaLessonModelSchema,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { LearningStorageIdentitySchema } from '@sistemazero/core/learning-identity'
import {
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  readPintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { CallOpts, GatewayResponse } from './gateway'
import {
  bufferFromStream,
  r2CopyObjectUgc,
  r2GetObjectUgc,
  r2PresignGetPrivate,
  r2PresignGetUgc,
} from './r2'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from './read-json-body'
import { schoolLessonActor, schoolLessonObjectKey } from './school-lesson-creation-files'
import type { SchoolTabletClaims } from './session'

const NO_STORE = { 'cache-control': 'private, no-store' }
const ERROR_CODE = /^[A-Z][A-Z0-9_]{0,63}$/
/** Os códigos de 403 do Members que a página do tablet pode ler (o resto é defeito de borda). */
const SCHOOL_403 = new Set([
  'ACCESS_DENIED',
  'SCHOOL_SEAT_REQUIRED',
  'SCHOOL_PUBLICATION_CLOSED',
  'SCHOOL_GALLERY_DELIVERY_CLOSED',
])
const COMPRESSED_LIMIT = 40 * 1024 * 1024

function error(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: { code, ...(message ? { message } : {}) } },
    { status, headers: NO_STORE },
  )
}
/** A recusa do Members vai só com o código e a frase; 401/403 estranhos no HMAC são defeito (502). */
function refusal(response: GatewayResponse<unknown>) {
  const envelope = response.body as { error?: { code?: unknown; message?: unknown } } | null
  const raw = envelope?.error?.code,
    code = typeof raw === 'string' && ERROR_CODE.test(raw) ? raw : 'UPSTREAM_ERROR'
  if (
    response.status < 400 ||
    response.status > 599 ||
    response.status === 401 ||
    (response.status === 403 && !SCHOOL_403.has(code))
  )
    return error(502, 'UPSTREAM_ERROR')
  const message = envelope?.error?.message
  return error(
    response.status,
    code,
    typeof message === 'string' && message.length <= 500 ? message : undefined,
  )
}

const Plan = z.union([
  z.strictObject({
    completed: z.literal(true),
    result: z.object({ submittedAt: z.string() }).passthrough(),
  }),
  z.strictObject({
    completed: z.literal(false),
    copyGeneration: z.uuid(),
    snapshot: z.unknown(),
    copies: z.array(z.strictObject({ source: z.string(), destination: z.string() })),
    source: z.strictObject({
      identity: z.unknown(),
      generationCreatedAt: z.iso.datetime({ precision: 6 }),
    }),
  }),
])

export interface SchoolPintaStorage {
  copy: typeof r2CopyObjectUgc
  sign: typeof r2PresignGetUgc
  open: typeof r2GetObjectUgc
  /** O modelo da professora (bucket privado), pelo endereço derivado do hash do modelo. */
  signModel: typeof r2PresignGetPrivate
}

/**
 * C2b (Sistema Zero Escola): a entrega do desenho do Pinta da sessão do crachá e a leitura do que
 * ela entregou, no BFF do tablet.
 *
 * - Entregar: o Members (transporte privado, HMAC) autoriza, lê o objeto canônico confirmado do C1,
 *   admite o perfil e reserva a cópia. O BFF confere o plano contra as claims do crachá, deriva ele
 *   mesmo o endereço de origem (sujeito, geração, ferramenta, bloco e revisão) e só copia o que bate.
 *   O Members relê a cópia e grava a entrega pelo gravador canônico. Nada é publicado.
 * - Ler: a página do tablet nunca recebe o perfil (C2), então a cópia entregue não vai como
 *   referência assinada: o BFF confere que a cópia é do perfil do crachá, lê os bytes, confere o
 *   documento completo e devolve o desenho no lugar da referência.
 */
export function createSchoolPintaDelivery(deps: {
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  storage?: SchoolPintaStorage
}) {
  const storage: SchoolPintaStorage = deps.storage ?? {
    copy: r2CopyObjectUgc,
    sign: r2PresignGetUgc,
    open: r2GetObjectUgc,
    signModel: r2PresignGetPrivate,
  }

  async function deliver(
    req: Request,
    session: SchoolTabletClaims,
    lessonId: string,
    blockId: string,
  ): Promise<Response> {
    const lifetime = AbortSignal.any([req.signal, AbortSignal.timeout(50_000)])
    const owned = <T>(work: () => Promise<T>) => awaitWithSignal(work, lifetime)
    let raw: unknown
    try {
      raw = await owned(() => readJsonBodyWithLimit(req, 8192, lifetime))
    } catch (cause) {
      if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
      return error(cause instanceof RequestBodyTooLargeError ? 413 : 400, 'VALIDATION_ERROR')
    }
    const input = PintaLessonDeliveryInputSchema.safeParse(raw)
    if (!input.success) return error(400, 'VALIDATION_ERROR')
    const actor = schoolLessonActor(session),
      path = `/members/internal/school-student/lesson-deliveries/pinta/${lessonId}/${blockId}`
    try {
      const prepared = await owned(() =>
        deps.gateway.gatewayFetchHmac(`${path}/prepare`, {
          method: 'POST',
          signal: lifetime,
          body: { actor, input: input.data },
        }),
      )
      if (prepared.status !== 200) return refusal(prepared)
      const plan = Plan.safeParse(prepared.body)
      if (!plan.success) return error(502, 'UPSTREAM_ERROR')
      if (plan.data.completed)
        return NextResponse.json(plan.data.result, { status: 200, headers: NO_STORE })
      const snapshot = pintaLessonDeliveryForOwner(plan.data.snapshot, {
          userId: session.profileId,
          blockId,
        }),
        identity = LearningStorageIdentitySchema.safeParse(plan.data.source.identity),
        copy = plan.data.copies[0]
      const expectedSource =
        identity.success &&
        identity.data.kind === 'learner_profile' &&
        identity.data.profileId === session.profileId
          ? schoolLessonObjectKey({
              identity: identity.data,
              generationCreatedAt: plan.data.source.generationCreatedAt,
              tool: 'lesson-pinta',
              blockId,
              revision: input.data.sourceRevision,
            })
          : null
      if (
        !snapshot ||
        !copy ||
        plan.data.copies.length !== 1 ||
        snapshot.requestId !== input.data.requestId ||
        snapshot.copyGeneration !== plan.data.copyGeneration ||
        snapshot.blockRevision !== input.data.revision ||
        snapshot.source.revision !== input.data.sourceRevision ||
        copy.destination !== snapshot.source.storageKey ||
        !expectedSource ||
        copy.source !== expectedSource
      )
        return error(
          503,
          'PINTA_DELIVERY_FAILED',
          'A cópia do desenho não pôde ser conferida. Tente novamente.',
        )
      await owned(() => storage.copy(copy.source, copy.destination))
      const url = await owned(() => storage.sign(snapshot.source.storageKey))
      const committed = await owned(() =>
        deps.gateway.gatewayFetchHmac(`${path}/commit`, {
          method: 'POST',
          signal: lifetime,
          body: {
            actor,
            input: input.data,
            copyGeneration: plan.data.copyGeneration,
            source: { storageKey: snapshot.source.storageKey, url },
          },
        }),
      )
      if (committed.status !== 200) return refusal(committed)
      const receipt = z.object({ submittedAt: z.string() }).passthrough().safeParse(committed.body)
      return receipt.success
        ? NextResponse.json(receipt.data, { status: 200, headers: NO_STORE })
        : error(502, 'UPSTREAM_ERROR')
    } catch {
      if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
      // Nunca apaga uma geração incerta nem devolve endereço assinado ou erro do provedor.
      return error(
        503,
        'PINTA_DELIVERY_FAILED',
        'Não foi possível confirmar o envio. Seu desenho continua guardado; tente novamente.',
      )
    }
  }

  /** O documento completo de uma cópia entregue pelo perfil do crachá, lido e conferido aqui. */
  async function readDelivered(
    raw: unknown,
    owner: { userId: string; blockId: string },
    signal: AbortSignal,
  ) {
    const snapshot = pintaLessonDeliveryForOwner(raw, owner)
    if (!snapshot) throw Error('A cópia não é do perfil do crachá.')
    const object = await awaitWithSignal(
      () => storage.open(snapshot.source.storageKey, signal),
      signal,
    )
    if (!object) throw Error('A cópia entregue não está guardada.')
    const compressed = await awaitWithSignal(
      () => bufferFromStream(object.body, COMPRESSED_LIMIT),
      signal,
    )
    const text = gunzipSync(compressed, {
      maxOutputLength: MAX_PINTA_LESSON_DOCUMENT_BYTES,
    }).toString('utf8')
    const document = await awaitWithSignal(() => readPintaLessonDocument(text), signal)
    if (!document.ok) throw Error('O desenho entregue está incompleto.')
    return JSON.parse(text) as unknown
  }

  /**
   * A leitura do Pinta no tablet (`pinta-submission`, `pinta-carryover` e `art-slots`): cada cópia
   * entregue vira o desenho que ela guarda. Uma cópia de outro perfil, torta ou que não abre recusa
   * a leitura inteira (o chamador responde 502).
   */
  async function inline(
    kind: 'own' | 'chain' | 'art',
    body: unknown,
    session: SchoolTabletClaims,
    blockId: string,
    signal: AbortSignal,
  ): Promise<unknown> {
    const record = body as Record<string, unknown> | null
    if (!record || typeof record !== 'object' || Array.isArray(record))
      throw Error('Leitura torta.')
    const delivered = (value: unknown) =>
      Boolean(value) &&
      typeof value === 'object' &&
      (value as { kind?: unknown }).kind === 'pinta-lesson-delivery'
    if (kind === 'art') {
      if (!Array.isArray(record.slots)) throw Error('Vagas tortas.')
      const slots: unknown[] = []
      for (const slot of record.slots as Record<string, unknown>[]) {
        if (!delivered(slot?.asset)) {
          slots.push(slot)
          continue
        }
        if (!isPintaLessonDelivery(slot.asset)) throw Error('Cópia torta.')
        const { document: _document, downloadUrl: _url, ...rest } = slot
        slots.push({
          ...rest,
          asset: await readDelivered(
            slot.asset,
            { userId: session.profileId, blockId: slot.asset.source.itemId },
            signal,
          ),
        })
      }
      return { ...record, slots }
    }
    if (!delivered(record.asset)) return record
    if (!isPintaLessonDelivery(record.asset)) throw Error('Cópia torta.')
    // Na própria entrega, o bloco é o desta aula; na cadeia, o anterior que o Members escolheu.
    const owner = {
      userId: session.profileId,
      blockId: kind === 'own' ? blockId : record.asset.source.itemId,
    }
    return { asset: await readDelivered(record.asset, owner, signal) }
  }

  /**
   * C2b (achado do C2): o modelo da professora no bloco do Pinta. O player só abre o modelo com o
   * endereço assinado (`downloadUrl`), como a rota da conta faz; sem ele o desenho não abria no
   * tablet. Assina só o endereço derivado do hash do modelo que o Members autorizou.
   */
  async function model(body: unknown, signal: AbortSignal) {
    const parsed = PintaLessonModelSchema.parse((body as { model?: unknown } | null)?.model)
    const downloadUrl = await awaitWithSignal(
      () =>
        storage.signModel(pintaLessonModelKey(parsed.sha256), {
          expiresInSeconds: 300,
          responseCacheControl: 'private, no-store',
        }),
      signal,
    )
    return { model: parsed, downloadUrl }
  }

  return { deliver, inline, model }
}
