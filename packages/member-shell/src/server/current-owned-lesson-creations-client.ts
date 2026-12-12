import 'server-only'
import { createHash, randomUUID } from 'node:crypto'
import {
  canonicalJson,
  creationPartStorageKey,
  creationStorageKey,
} from '@sistemazero/core/creations'
import {
  type CurrentOwnedLessonActor,
  CurrentOwnedLessonCommittedSchema,
  type CurrentOwnedLessonOperation,
  type CurrentOwnedLessonReply,
  type CurrentOwnedLessonRequest,
  canonicalCurrentOwnedLessonResult,
  currentOwnedLessonPath,
  currentOwnedLessonReplySchema,
  currentOwnedLessonStorageCoordinates,
  CurrentOwnedLessonRequestSchemas as S,
} from '@sistemazero/core/creations/current-owned-lesson'
import { pintaLessonDraftSealedKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import { awaitWithSignal } from '@sistemazero/core/http'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import { learningDeliveryActor } from '../lib/learning-delivery-actor'
import type { SessionUser } from '../lib/types'
import { isCreationSourceMigrating } from './creation-source-migrating'
import type { GatewayModule, GatewayResponse } from './gateway'
import { captureLearningReadWindow } from './learning-read-window'

const digest = (text: string) => createHash('sha256').update(text).digest('hex')

export class CurrentOwnedLessonClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details?: {
      currentRevision?: number
      requiredVersion?: number
      hashes?: string[]
      /** Virada, lote V6: de onde veio a recusa de reabrir (a nuvem troca de transporte). */
      creationSource?: 'canonical_subject' | 'legacy'
    },
    /** Virada, lote V1: o `retry-after` do 503 da fonte das criações pausada. */
    readonly retryAfter?: string,
  ) {
    super('Não foi possível concluir esta operação do rascunho da aula.')
    this.name = 'CurrentOwnedLessonClientError'
  }
}
export class CurrentOwnedLessonUnavailableError extends CurrentOwnedLessonClientError {
  constructor() {
    super(503, 'CURRENT_OWNED_LESSON_UNAVAILABLE')
  }
}
const failure = z.object({
  error: z.object({ code: z.string().max(120) }),
  details: z
    .object({
      currentRevision: z.number().int().nonnegative().optional(),
      requiredVersion: z.number().int().positive().optional(),
      hashes: z
        .array(z.string().regex(/^[a-f0-9]{64}$/))
        .max(128)
        .optional(),
      creationSource: z.enum(['canonical_subject', 'legacy']).optional(),
    })
    .optional(),
})
const errors: Readonly<Record<string, number>> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  ACCESS_DENIED: 403,
  CURRENT_LEARNING_ACTOR_DENIED: 403,
  CURRENT_LEARNING_ACTOR_UNAVAILABLE: 503,
  LEARNING_IDENTITY_UNAVAILABLE: 503,
  VALIDATION_ERROR: 400,
  CREATION_NOT_FOUND: 404,
  COURSE_NOT_FOUND: 404,
  LESSON_NOT_FOUND: 404,
  BLOCK_NOT_FOUND: 404,
  LESSON_LOCKED: 423,
  CREATION_QUOTA_EXCEEDED: 409,
  CREATION_STALE_BASE: 409,
  CREATION_REVISION_MISMATCH: 409,
  CREATION_CLIENT_OUTDATED: 409,
  CREATION_PARTS_NEED_BYTES: 409,
  CREATION_PART_MISSING: 409,
  CREATION_DOCUMENT_INVALID: 409,
  CREATION_SUBJECT_GENERATION_CONFLICT: 409,
  LEARNING_SUBJECT_CLASSIFICATION_REQUIRED: 409,
  TOO_MANY_REQUESTS: 429,
  // Virada, lote V1: a fonte antiga pausada (o cliente guarda na fila), já virada e o perfil removido.
  CREATION_SOURCE_MIGRATING: 503,
  CREATION_REOPEN_REQUIRED: 409,
  LEARNER_PROFILE_REMOVED: 410,
}
function remoteError(response: GatewayResponse): never {
  const parsed = failure.safeParse(response.body)
  if (parsed.success && errors[parsed.data.error.code] === response.status)
    throw new CurrentOwnedLessonClientError(
      response.status,
      parsed.data.error.code,
      parsed.data.details,
      isCreationSourceMigrating(response) ? response.retryAfter : undefined,
    )
  throw new CurrentOwnedLessonUnavailableError()
}
function requireFact(condition: boolean): asserts condition {
  if (!condition) throw new CurrentOwnedLessonUnavailableError()
}
function storageOwner(reply: {
  request: { actor: CurrentOwnedLessonActor }
  identity?: LearningStorageIdentity
}) {
  const actor = reply.request.actor,
    identity =
      reply.identity ??
      (actor.kind === 'adult_account'
        ? { kind: 'adult_account' as const, accountId: actor.accountId }
        : null)
  requireFact(identity !== null)
  return currentOwnedLessonStorageCoordinates(identity)
}

/** Receipt and server storage references stay nominal and private, never a browser response. */
class PrivateLessonResponse<O extends CurrentOwnedLessonOperation> {
  #reply: CurrentOwnedLessonReply<O>
  #guard: () => void
  constructor(reply: CurrentOwnedLessonReply<O>, guard: () => void) {
    this.#reply = structuredClone(reply)
    this.#guard = guard
  }
  assertCurrent() {
    this.#guard()
  }
  get owner() {
    this.assertCurrent()
    return storageOwner(this.#reply)
  }
  get value() {
    this.assertCurrent()
    const value = structuredClone(this.#reply.result)
    this.assertCurrent()
    return value
  }
}
export type CurrentOwnedLessonResponse<O extends CurrentOwnedLessonOperation> =
  PrivateLessonResponse<O>

/** Literal paths only; actor and JWT expiry are captured once from a verified server session. */
export function createCurrentOwnedLessonCreationsClient(
  gateway: Pick<GatewayModule, 'gatewayFetchHmac'>,
  user: SessionUser,
  options: {
    signal?: AbortSignal
    clock?: () => number
    monotonic?: () => number
    selectedProfileId?: string | null
  } = {},
) {
  const snapshot = structuredClone(user),
    resolvedActor = learningDeliveryActor(snapshot, options.selectedProfileId ?? null)
  if (!resolvedActor || resolvedActor.kind === 'learner_profile')
    throw new CurrentOwnedLessonClientError(403, 'OWN_REGULAR_SESSION_REQUIRED')
  const actor = resolvedActor,
    clock = options.clock ?? Date.now,
    monotonic = options.monotonic ?? (() => performance.now()),
    requestSignal = options.signal
  let last = clock(),
    lastMonotonic = monotonic(),
    closed = false
  const sessionStarted = last,
    sessionMonotonicStarted = lastMonotonic,
    sessionRemaining = Date.parse(actor.sessionExpiresAt) - sessionStarted
  const assertSession = () => {
    requestSignal?.throwIfAborted()
    const now = clock(),
      mono = monotonic()
    if (
      closed ||
      !Number.isFinite(sessionStarted) ||
      !Number.isFinite(sessionMonotonicStarted) ||
      !Number.isFinite(sessionRemaining) ||
      sessionRemaining <= 0 ||
      !Number.isFinite(now) ||
      !Number.isFinite(mono) ||
      now < last ||
      mono < lastMonotonic ||
      mono - sessionMonotonicStarted >= sessionRemaining ||
      now >= Date.parse(actor.sessionExpiresAt)
    ) {
      closed = true
      throw new CurrentOwnedLessonUnavailableError()
    }
    last = now
    lastMonotonic = mono
  }
  assertSession()

  async function rpc<O extends CurrentOwnedLessonOperation>(
    operation: O,
    request: CurrentOwnedLessonRequest<O>,
  ) {
    assertSession()
    const expected = structuredClone(request)
    const started = clock(),
      monotonicStarted = monotonic()
    const deadline = Math.min(started + 2000, Date.parse(actor.sessionExpiresAt))
    const signal = AbortSignal.any([
      AbortSignal.timeout(Math.max(1, Math.ceil(deadline - started))),
      ...(requestSignal ? [requestSignal] : []),
    ])
    let failed = false
    const assertRpc = () => {
      assertSession()
      if (
        failed ||
        signal.aborted ||
        clock() >= deadline ||
        monotonic() - monotonicStarted >= deadline - started
      ) {
        failed = true
        throw new CurrentOwnedLessonUnavailableError()
      }
    }
    try {
      assertRpc()
      const response = await awaitWithSignal(
        () =>
          gateway.gatewayFetchHmac(currentOwnedLessonPath(operation), {
            method: 'POST',
            body: structuredClone(expected),
            signal,
            timeoutMs: Math.max(1, Math.ceil(deadline - clock())),
          }),
        signal,
      )
      assertRpc()
      if (response.status !== 200) remoteError(response)
      const reply = currentOwnedLessonReplySchema(operation).parse(response.body)
      requireFact(
        canonicalJson(reply.request) === canonicalJson(expected) &&
          reply.resultHash === digest(canonicalCurrentOwnedLessonResult(reply.result)),
      )
      const generation = Date.parse(reply.generationCreatedAt)
      requireFact(Number.isFinite(generation) && generation <= Date.parse(reply.receipt.checkedAt))
      correlate(expected, reply)
      const current = captureLearningReadWindow({
        receipt: reply.receipt,
        started,
        monotonicStarted,
        jwtExpiresAt: actor.sessionExpiresAt,
        clock,
        monotonic,
        assertSession,
      })
      assertRpc()
      return new PrivateLessonResponse<O>(reply, () => {
        try {
          assertRpc()
          current.assertCurrent()
        } catch (cause) {
          requestSignal?.throwIfAborted()
          if (cause instanceof CurrentOwnedLessonClientError) throw cause
          throw new CurrentOwnedLessonUnavailableError()
        }
      })
    } catch (cause) {
      requestSignal?.throwIfAborted()
      if (cause instanceof CurrentOwnedLessonClientError) throw cause
      throw new CurrentOwnedLessonUnavailableError()
    }
  }
  const command = <I>(input: I) => ({
    requestId: randomUUID(),
    actor: structuredClone(actor),
    input: structuredClone(input),
  })
  return {
    list(input: CurrentOwnedLessonRequest<'list'>['input']) {
      return rpc('list', S.list.parse(command(input)))
    },
    download(input: CurrentOwnedLessonRequest<'download'>['input']) {
      return rpc('download', S.download.parse(command(input)))
    },
    reserve(input: CurrentOwnedLessonRequest<'reserve'>['input']) {
      return rpc('reserve', S.reserve.parse(command(input)))
    },
    confirmPrepare(input: CurrentOwnedLessonRequest<'confirm-prepare'>['input']) {
      return rpc('confirm-prepare', S['confirm-prepare'].parse(command(input)))
    },
    confirm(input: CurrentOwnedLessonRequest<'confirm'>['input']) {
      return rpc('confirm', S.confirm.parse(command(input)))
    },
    remove(input: CurrentOwnedLessonRequest<'remove'>['input']) {
      return rpc('remove', S.remove.parse(command(input)))
    },
    pintaSealPrepare(input: CurrentOwnedLessonRequest<'pinta-seal-prepare'>['input']) {
      return rpc('pinta-seal-prepare', S['pinta-seal-prepare'].parse(command(input)))
    },
    pintaSealConfirm(input: CurrentOwnedLessonRequest<'pinta-seal-confirm'>['input']) {
      return rpc('pinta-seal-confirm', S['pinta-seal-confirm'].parse(command(input)))
    },
  }
}
export type CurrentOwnedLessonCreationsClient = ReturnType<
  typeof createCurrentOwnedLessonCreationsClient
>

function correlate<O extends CurrentOwnedLessonOperation>(
  request: CurrentOwnedLessonRequest<O>,
  reply: CurrentOwnedLessonReply<O>,
) {
  const input = request.input,
    result = reply.result,
    owner = storageOwner(reply)
  const matchesItem = (summary: { tool: string; itemId: string; revision: number }) => {
    requireFact(summary.tool === input.tool && 'itemId' in input && summary.itemId === input.itemId)
    if ('revision' in input) requireFact(summary.revision === input.revision)
    if ('proof' in input) requireFact(summary.revision === input.proof.ticket.revision)
  }
  if ('items' in result) {
    requireFact(result.audience === (owner.audience === 'adult' ? 'adult' : undefined))
    requireFact(result.items.every((item) => !('tool' in item) || item.tool === input.tool))
  }
  if ('summary' in result) {
    matchesItem(result.summary)
    requireFact(
      result.summary.revision === result.revision && result.summary.bytes === result.bytes,
    )
  }
  if ('item' in result) matchesItem(result.item)
  if ('completed' in result && result.completed) matchesItem(result.result.item)
  if ('revision' in input && 'revision' in result) requireFact(input.revision === result.revision)
  if ('bytes' in input && 'bytes' in result)
    requireFact(
      input.bytes === result.bytes &&
        'formatVersion' in result &&
        result.formatVersion === (input.formatVersion ?? 1),
    )
  if ('ticket' in result)
    requireFact(
      result.ticket.userId === owner.userId &&
        result.ticket.accountId === owner.accountId &&
        result.ticket.audience === owner.audience &&
        'itemId' in input &&
        result.ticket.blockId === input.itemId &&
        'revision' in input &&
        result.ticket.revision === input.revision,
    )
  const candidate =
    'releasedStorageKeys' in result
      ? result
      : 'completed' in result && result.completed
        ? result.result
        : null
  // A forma confirmada é conferida pelo schema do Core (o mesmo da resposta), sem cast.
  const released = candidate === null ? null : CurrentOwnedLessonCommittedSchema.parse(candidate)
  if (released && 'itemId' in input) {
    for (const key of released.releasedStorageKeys)
      requireOwnedKey(
        key,
        owner.userId,
        input.tool,
        input.itemId,
        released.item.revision - 1,
        owner.audience,
      )
    requireFact(
      released.previousStorageKey === null ||
        released.releasedStorageKeys.includes(released.previousStorageKey),
    )
  }
  if ('storageKeys' in result && 'itemId' in input) {
    for (const key of result.storageKeys)
      requireOwnedKey(key, owner.userId, input.tool, input.itemId, result.revision, owner.audience)
    if (result.storageKey !== null)
      requireOwnedKey(
        result.storageKey,
        owner.userId,
        input.tool,
        input.itemId,
        result.revision,
        owner.audience,
      )
  }
  if (
    reply.operation !== 'remove' &&
    'storageKey' in result &&
    result.storageKey !== null &&
    'itemId' in input &&
    'revision' in result &&
    result.revision > 0
  ) {
    const normal = creationStorageKey(
      owner.userId,
      input.tool,
      input.itemId,
      result.revision,
      owner.audience,
    )
    const sealed =
      input.tool === 'lesson-pinta'
        ? pintaLessonDraftSealedKey(owner.userId, input.itemId, result.revision, owner.audience)
        : null
    const sealedRead =
      reply.operation === 'download' &&
      'pintaLessonStorage' in result &&
      result.pintaLessonStorage === 'pinta-lesson-sealed-v1'
    requireFact(result.storageKey === (sealedRead ? sealed : normal))
    if ('summary' in result && input.tool === 'lesson-pinta' && result.summary.formatVersion === 8)
      requireFact(sealedRead)
    if ('parts' in result) {
      requireFact(new Set(result.parts.map((part) => part.hash)).size === result.parts.length)
      for (const part of result.parts) {
        const match = /[.]([1-9][0-9]*)[.]gz$/.exec(part.storageKey),
          rev = match ? Number(match[1]) : NaN
        requireFact(
          Number.isSafeInteger(rev) &&
            part.rev === rev &&
            rev <= result.revision &&
            part.storageKey ===
              creationPartStorageKey(
                owner.userId,
                input.tool,
                input.itemId,
                part.hash,
                rev,
                owner.audience,
              ),
        )
        if (reply.operation === 'reserve')
          requireFact(
            rev === result.revision &&
              'parts' in input &&
              !!input.parts?.some(
                (candidate) =>
                  candidate.hash === part.hash &&
                  (candidate.bytes === undefined || candidate.bytes === part.bytes),
              ),
          )
      }
    }
  }
}
function requireOwnedKey(
  key: string,
  userId: string,
  tool: CurrentOwnedLessonRequest<'download'>['input']['tool'],
  itemId: string,
  maxRevision: number,
  audience: 'kids' | 'adult',
) {
  const prefix = creationStorageKey(userId, tool, itemId, 1, audience).replace(/1[.]json[.]gz$/, '')
  requireFact(key.startsWith(prefix))
  const suffix = key.slice(prefix.length)
  const main = /^([1-9][0-9]*)(?:[.]pinta-lesson)?[.]json[.]gz$/.exec(suffix)
  const part = /^parts\/[a-f0-9]{64}[.]([1-9][0-9]*)[.]gz$/.exec(suffix)
  const revision = Number(main?.[1] ?? part?.[1])
  requireFact(
    Number.isSafeInteger(revision) &&
      revision > 0 &&
      revision <= maxRevision &&
      (!suffix.includes('.pinta-lesson.') || tool === 'lesson-pinta'),
  )
}
