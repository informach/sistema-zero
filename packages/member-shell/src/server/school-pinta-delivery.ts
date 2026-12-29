import 'server-only'
import { promisify } from 'node:util'
import { gunzip } from 'node:zlib'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  isPintaLessonDelivery,
  type PintaLessonDelivery,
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
const SCHOOL_403: ReadonlySet<string> = new Set([
  'ACCESS_DENIED',
  'SCHOOL_SEAT_REQUIRED',
  'SCHOOL_PUBLICATION_CLOSED',
  'SCHOOL_GALLERY_DELIVERY_CLOSED',
])
const COMPRESSED_LIMIT = 40 * 1024 * 1024
/** Preparar, conferir o plano, copiar e assinar (o prazo de sempre da entrega). */
const DELIVERY_BUDGET_MS = 50_000
/**
 * Revisão do C2b: o confirmar tem prazo próprio, contado do começo dele e ao menos o da borda (55 s
 * na rota do confirmar), para a resposta da borda chegar antes de o BFF desistir.
 */
export const SCHOOL_PINTA_COMMIT_BUDGET_MS = 60_000
/**
 * Revisão do C2b: quantas cópias entregues o processo do Next.js lê e descomprime ao mesmo tempo
 * (cada uma pode ter até o teto do documento do Pinta). Vale para todas as leituras juntas.
 */
export const SCHOOL_PINTA_READS_AT_ONCE = 2
const gunzipAsync = promisify(gunzip)

/** Teto de trabalhos ao mesmo tempo. A espera na fila respeita o sinal de quem pediu. */
function createLimiter(max: number) {
  let active = 0
  const queue: Array<() => void> = []
  return async <T>(work: () => Promise<T>, signal: AbortSignal): Promise<T> => {
    signal.throwIfAborted()
    if (active < max) active++
    else
      await new Promise<void>((resolve, reject) => {
        const onAbort = () => {
          const index = queue.indexOf(granted)
          if (index >= 0) queue.splice(index, 1)
          reject(signal.reason)
        }
        const granted = () => {
          signal.removeEventListener('abort', onAbort)
          resolve()
        }
        queue.push(granted)
        signal.addEventListener('abort', onAbort, { once: true })
      })
    try {
      return await work()
    } finally {
      const next = queue.shift()
      if (next) next()
      else active--
    }
  }
}

function error(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: { code, ...(message ? { message } : {}) } },
    { status, headers: NO_STORE },
  )
}
/**
 * Revisão do C2b: o confirmar foi enviado e a resposta não veio (prazo, borda que desistiu ou
 * Members indisponível). O recibo pode existir: o cliente repete o MESMO pedido, e o Members
 * devolve o recibo guardado (o pedido é idempotente) ou faz a entrega de novo.
 */
function uncertain() {
  return NextResponse.json(
    {
      error: {
        code: 'PINTA_DELIVERY_UNCERTAIN',
        message: 'O envio pode já ter chegado. Conferindo de novo; seu desenho continua guardado.',
      },
    },
    { status: 503, headers: { ...NO_STORE, 'retry-after': '1' } },
  )
}
/** A recusa do Members vai só com o código e a frase; 401/403 estranhos no HMAC são defeito (502). */
function refusal(response: GatewayResponse<unknown>, allowed403: ReadonlySet<string>) {
  const envelope = response.body as { error?: { code?: unknown; message?: unknown } } | null
  const raw = envelope?.error?.code,
    code = typeof raw === 'string' && ERROR_CODE.test(raw) ? raw : 'UPSTREAM_ERROR'
  if (
    response.status < 400 ||
    response.status > 599 ||
    response.status === 401 ||
    (response.status === 403 && !allowed403.has(code))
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

/**
 * Revisão do C3b: quem entrega pelo transporte privado. O tablet (a sessão do crachá, C2b) e a casa
 * do perfil que a família assumiu da escola usam o mesmo protocolo; cada um diz o ator conferido,
 * o perfil, o caminho privado do Members e os 403 que a página pode ler.
 */
export interface PintaDeliveryPrincipal {
  /** As claims conferidas que vão ao Members (ele confere a fonte atual no Auth). */
  actor: unknown
  profileId: string
  /** `/members/internal/.../lesson-deliveries/pinta/:lessonId/:blockId`, sem a operação. */
  path: string
  allowed403: ReadonlySet<string>
  /** Em casa, a fonte privada também precisa da conta criadora nula (a origem da escola). */
  schoolOrigin?: true
}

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
  /** Só testes: o relógio dos prazos (`AbortSignal.timeout`). */
  timeout?: (ms: number) => AbortSignal
}) {
  const storage: SchoolPintaStorage = deps.storage ?? {
    copy: r2CopyObjectUgc,
    sign: r2PresignGetUgc,
    open: r2GetObjectUgc,
    signModel: r2PresignGetPrivate,
  }
  const timeout = deps.timeout ?? ((ms: number) => AbortSignal.timeout(ms))
  const reads = createLimiter(SCHOOL_PINTA_READS_AT_ONCE)

  /** C2b: a entrega pelo tablet (a sessão do crachá desta página). */
  function deliver(
    req: Request,
    session: SchoolTabletClaims,
    lessonId: string,
    blockId: string,
  ): Promise<Response> {
    return deliverAs(
      req,
      {
        actor: schoolLessonActor(session),
        profileId: session.profileId,
        path: `/members/internal/school-student/lesson-deliveries/pinta/${lessonId}/${blockId}`,
        allowed403: SCHOOL_403,
      },
      blockId,
    )
  }

  /**
   * Revisão do C3b: a mesma entrega para quem o BFF já conferiu (o crachá no tablet ou a sessão do
   * perfil em casa): prepara no Members, confere o plano contra o perfil, deriva a origem, copia,
   * assina e confirma com o prazo próprio.
   */
  async function deliverAs(
    req: Request,
    principal: PintaDeliveryPrincipal,
    blockId: string,
  ): Promise<Response> {
    const lifetime = AbortSignal.any([req.signal, timeout(DELIVERY_BUDGET_MS)])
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
    const { actor, path, profileId } = principal
    let commit: { copyGeneration: string; storageKey: string; url: string }
    try {
      const prepared = await owned(() =>
        deps.gateway.gatewayFetchHmac(`${path}/prepare`, {
          method: 'POST',
          signal: lifetime,
          body: { actor, input: input.data },
        }),
      )
      if (prepared.status !== 200) return refusal(prepared, principal.allowed403)
      const plan = Plan.safeParse(prepared.body)
      if (!plan.success) return error(502, 'UPSTREAM_ERROR')
      if (plan.data.completed)
        return NextResponse.json(plan.data.result, { status: 200, headers: NO_STORE })
      const snapshot = pintaLessonDeliveryForOwner(plan.data.snapshot, {
          userId: profileId,
          blockId,
        }),
        identity = LearningStorageIdentitySchema.safeParse(plan.data.source.identity),
        copy = plan.data.copies[0]
      const expectedSource =
        identity.success &&
        identity.data.kind === 'learner_profile' &&
        identity.data.profileId === profileId &&
        (!principal.schoolOrigin || identity.data.creatorAccountSnapshotId === null)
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
      commit = {
        copyGeneration: plan.data.copyGeneration,
        storageKey: snapshot.source.storageKey,
        url,
      }
    } catch {
      if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
      // Nunca apaga uma geração incerta nem devolve endereço assinado ou erro do provedor.
      return error(
        503,
        'PINTA_DELIVERY_FAILED',
        'Não foi possível confirmar o envio. Seu desenho continua guardado; tente novamente.',
      )
    }
    // Revisão do C2b: o confirmar tem o prazo próprio, contado daqui (o Members relê a cópia
    // inteira). Depois de enviado, a falta de resposta não é recusa: o recibo pode existir.
    const confirming = AbortSignal.any([req.signal, timeout(SCHOOL_PINTA_COMMIT_BUDGET_MS)])
    let committed: GatewayResponse
    try {
      committed = await awaitWithSignal(
        () =>
          deps.gateway.gatewayFetchHmac(`${path}/commit`, {
            method: 'POST',
            signal: confirming,
            timeoutMs: SCHOOL_PINTA_COMMIT_BUDGET_MS,
            body: {
              actor,
              input: input.data,
              copyGeneration: commit.copyGeneration,
              source: { storageKey: commit.storageKey, url: commit.url },
            },
          }),
        confirming,
      )
    } catch {
      if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
      return uncertain()
    }
    if (committed.status >= 500) return uncertain()
    if (committed.status !== 200) return refusal(committed, principal.allowed403)
    const receipt = z.object({ submittedAt: z.string() }).passthrough().safeParse(committed.body)
    return receipt.success
      ? NextResponse.json(receipt.data, { status: 200, headers: NO_STORE })
      : error(502, 'UPSTREAM_ERROR')
  }

  /**
   * O documento completo de uma cópia entregue pelo perfil do crachá, lido e conferido aqui.
   * Revisão do C2b: no teto de leituras do processo, com a descompressão assíncrona (fora do laço
   * de eventos do Next.js). O trabalho de CPU segura a vaga até acabar; a espera na fila e a
   * leitura do armazenamento respeitam o sinal.
   */
  function readDelivered(snapshot: PintaLessonDelivery, signal: AbortSignal) {
    return reads(async () => {
      const object = await awaitWithSignal(
        () => storage.open(snapshot.source.storageKey, signal),
        signal,
      )
      if (!object) throw Error('A cópia entregue não está guardada.')
      if (object.contentLength !== null && object.contentLength > COMPRESSED_LIMIT) {
        await object.body.cancel().catch(() => {})
        throw Error('A cópia entregue passa do teto.')
      }
      const compressed = await bufferFromStream(object.body, COMPRESSED_LIMIT)
      signal.throwIfAborted()
      const text = (
        await gunzipAsync(compressed, { maxOutputLength: MAX_PINTA_LESSON_DOCUMENT_BYTES })
      ).toString('utf8')
      signal.throwIfAborted()
      const document = await readPintaLessonDocument(text)
      if (!document.ok) throw Error('O desenho entregue está incompleto.')
      signal.throwIfAborted()
      return JSON.parse(text) as unknown
    }, signal)
  }

  /** A referência entregue tem de ser a cópia do perfil do crachá; outra é defeito da origem. */
  function ownCopy(value: unknown, owner: { userId: string; blockId?: string }) {
    if (!isPintaLessonDelivery(value)) throw Error('Cópia torta.')
    const snapshot = pintaLessonDeliveryForOwner(value, {
      userId: owner.userId,
      blockId: owner.blockId ?? value.source.itemId,
    })
    if (!snapshot) throw Error('A cópia não é do perfil do crachá.')
    return snapshot
  }

  /**
   * A leitura do Pinta no tablet (`pinta-submission`, `pinta-carryover` e `art-slots`): cada cópia
   * entregue vira o desenho que ela guarda. Uma referência de outro perfil ou torta recusa a
   * leitura inteira (o chamador responde 502). Revisão do C2b: nas vagas de arte, a cópia que
   * falta ou não abre deixa só a vaga dela vazia, com `unavailable`; as outras chegam.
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
      // Primeiro todas as referências (sem ler nada); depois as cópias, no teto do processo.
      const planned = (record.slots as unknown[]).map((value) => {
        const slot = value as Record<string, unknown> | null
        if (!slot || typeof slot !== 'object' || !delivered(slot.asset)) return { slot }
        return { slot, snapshot: ownCopy(slot.asset, { userId: session.profileId }) }
      })
      const slots = await Promise.all(
        planned.map(async ({ slot, snapshot }) => {
          if (!slot || !snapshot) return slot
          const { document: _document, downloadUrl: _url, ...rest } = slot
          try {
            return { ...rest, asset: await readDelivered(snapshot, signal) }
          } catch (cause) {
            if (signal.aborted) throw cause
            return { ...rest, asset: null, unavailable: true }
          }
        }),
      )
      return { ...record, slots }
    }
    if (!delivered(record.asset)) return record
    // Na própria entrega, o bloco é o desta aula; na cadeia, o anterior que o Members escolheu.
    const snapshot = ownCopy(record.asset, {
      userId: session.profileId,
      ...(kind === 'own' ? { blockId } : {}),
    })
    return { asset: await readDelivered(snapshot, signal) }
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

  return { deliver, deliverAs, inline, model }
}
