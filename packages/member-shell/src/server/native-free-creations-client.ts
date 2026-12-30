import 'server-only'
import { canonicalJson } from '@sistemazero/core/creations'
import type {
  FreeToolAccessReadReceipt,
  FreeToolSelection,
} from '@sistemazero/core/creations/free-tool-access'
import {
  type PintaPaletteHead,
  PintaPaletteHeadSchema,
} from '@sistemazero/core/creations/pinta-palette-writer'
import type { CanonicalCreationViewer } from '@sistemazero/core/creations/storage-owner'
import {
  type StudioSealedHead,
  StudioSealedHeadSchema,
} from '@sistemazero/core/creations/studio-sealed-writer'
import { awaitWithSignal } from '@sistemazero/core/http'
import { z } from 'zod'
import { learningDeliveryActor } from '../lib/learning-delivery-actor'
import type { SessionUser } from '../lib/types'
import {
  creationSourceRetryAfterSeconds,
  isCreationSourceMigrating,
  upstreamRetryAfter,
} from './creation-source-migrating'
import { captureFreeToolAccessRead } from './free-tool-access-read'
import type { GatewayModule, GatewayResponse } from './gateway'
import {
  NativeFreeInputs as I,
  type NativeFreeInput,
  NativeFreeReplies as R,
} from './native-free-creations-wire'

export class NativeFreeClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details?: Readonly<{
      currentRevision?: number
      requiredVersion?: number
      hashes?: readonly string[]
      paletteHead?: PintaPaletteHead
      studioHead?: StudioSealedHead
      reason?: 'head-changed' | 'ticket-invalid' | 'protocol-required' | 'account-deleting'
      /** Virada, lote V5: o `retry-after` da pausa da fonte (503 `CREATION_SOURCE_MIGRATING`). */
      retryAfter?: string
      /** Virada, lote V6: de onde veio a recusa de reabrir (o cliente troca de transporte). */
      creationSource?: 'canonical_subject' | 'legacy'
    }>,
  ) {
    super('Não foi possível concluir esta operação da criação.')
    this.name = 'NativeFreeClientError'
  }
}
export class NativeFreeClientUnavailableError extends NativeFreeClientError {
  constructor() {
    super(503, 'NATIVE_FREE_UNAVAILABLE')
  }
}
// Só o transporte que não respondeu a tempo. Uma resposta inválida, uma recusa
// de acesso ou um conflito nunca autoriza repetir a operação.
class WriteTimeout extends NativeFreeClientUnavailableError {}

// Os handlers do Next podem estar em bundles distintos do mesmo processo.
// A fila é apenas uma otimização. Outros processos continuam protegidos pelas
// travas e verificações do Members. Não manter uma autorização aberta na fila.
const symbol = Symbol.for('sistemazero.native-free.pending-writes')
const shared = globalThis as typeof globalThis & { [symbol]?: Map<string, Promise<void>> }
shared[symbol] ??= new Map()
const pending = shared[symbol]

async function sequenceWrite<T>(key: string, signal: AbortSignal, work: () => Promise<T>) {
  const previous = pending.get(key)
  const { promise, resolve } = Promise.withResolvers<void>()
  // Se alguém cancelar no meio da espera, o próximo ainda aguarda o anterior.
  const tail = previous ? previous.then(() => promise) : promise
  pending.set(key, tail)
  void tail.then(() => {
    if (pending.get(key) === tail) pending.delete(key)
  })
  try {
    if (previous) {
      const limit = AbortSignal.timeout(2000)
      try {
        await awaitWithSignal(() => previous, AbortSignal.any([signal, limit]))
      } catch (error) {
        // Se outra gravação ainda estiver presa, devolve a arbitragem ao banco.
        if (!limit.aborted) throw error
      }
    }
    signal.throwIfAborted()
    return await work()
  } finally {
    resolve()
  }
}

type Call = { signal?: AbortSignal }
type Receipt = ReturnType<typeof captureFreeToolAccessRead>

/** Only this nominal, in-memory object carries private receipts. JSON serializes no fields. */
class PrivateFreeResponse<T> {
  #value: T
  #raw: unknown
  #user: SessionUser
  #started: number
  #read: Receipt
  #assertCurrent: () => void
  #clock: () => number
  constructor(
    value: T,
    raw: unknown,
    user: SessionUser,
    started: number,
    read: Receipt,
    assertCurrent: () => void,
    clock: () => number,
  ) {
    this.#value = structuredClone(value)
    this.#raw = structuredClone(raw)
    this.#user = structuredClone(user)
    this.#started = started
    this.#read = read
    this.#assertCurrent = assertCurrent
    this.#clock = clock
  }
  assertCurrent() {
    this.#assertCurrent()
    try {
      this.#read.assertCurrent()
    } catch {
      throw new NativeFreeClientUnavailableError()
    }
  }
  /** Private wire value; file tickets still require the existing signing/codec helpers. */
  get value(): T {
    this.assertCurrent()
    return structuredClone(this.#value)
  }
  /** Direct input to existing private signing/codec helpers, never a browser DTO. */
  privateRead() {
    this.assertCurrent()
    return {
      raw: structuredClone(this.#raw),
      user: structuredClone(this.#user),
      started: this.#started,
      // Existing helpers recapture the original short source window for signing.
      // Accepted byte verification has its own ticket lifetime and fresh confirmation.
      clock: this.#clock,
    }
  }
}
export type NativeFreeResponse<T> = PrivateFreeResponse<T>

const paths = {
  inspect: 'inspect',
  list: 'list',
  usage: 'usage',
  reserve: 'reserve',
  confirm: 'confirm',
  download: 'download',
  remove: 'remove',
  numberedIntent: 'numbered-intent',
  paletteHead: 'palette-head',
  paletteTicket: 'palette-ticket',
  studioHead: 'studio-head',
  studioTicket: 'studio-ticket',
} as const
const errorBody = z.object({
  error: z.object({ code: z.string().max(120) }),
  details: z
    .object({
      currentRevision: z.number().int().nonnegative().optional(),
      requiredVersion: z.number().int().positive().optional(),
      hashes: z
        .array(z.string().regex(/^[a-f0-9]{64}$/))
        .max(128)
        .optional(),
      paletteHead: PintaPaletteHeadSchema.optional(),
      creationSource: z.enum(['canonical_subject', 'legacy']).optional(),
    })
    .optional(),
  studioHead: StudioSealedHeadSchema.optional(),
  reason: z
    .enum(['head-changed', 'ticket-invalid', 'protocol-required', 'account-deleting'])
    .optional(),
})
const knownErrors: Readonly<Record<string, number>> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  ACCESS_DENIED: 403,
  VALIDATION_ERROR: 400,
  CREATION_NOT_FOUND: 404,
  CREATION_QUOTA_EXCEEDED: 409,
  CREATION_STALE_BASE: 409,
  CREATION_PARTS_NEED_BYTES: 409,
  CREATION_PART_MISSING: 409,
  CREATION_REVISION_MISMATCH: 409,
  CREATION_CLIENT_OUTDATED: 409,
  STUDIO_STORAGE_PROTOCOL_REQUIRED: 409,
  STUDIO_SEALED_WRITE_CONFLICT: 409,
  PINTA_PALETTE_WRITE_REQUIRED: 409,
  CREATION_SUBJECT_GENERATION_CONFLICT: 409,
  CREATION_OBJECT_NOT_PROMOTABLE: 409,
  TOO_MANY_REQUESTS: 429,
  // Virada, lote V5: a régua da fonte nos transportes canônicos (escuros antes da V7). `legacy`
  // pede para reabrir pelo V1; `frozen` é a pausa; o perfil removido não grava.
  CREATION_REOPEN_REQUIRED: 409,
  CREATION_SOURCE_MIGRATING: 503,
  LEARNER_PROFILE_REMOVED: 410,
  // Virada, lote V6: a lista canônica do Pinta num perfil causal (`protocol-required`): o seletor
  // da galeria passa à leitura causal, como no V1.
  PINTA_CAUSAL_CONFLICT: 409,
}
function remoteError(response: GatewayResponse): never {
  const parsed = errorBody.safeParse(response.body)
  if (parsed.success && knownErrors[parsed.data.error.code] === response.status)
    throw new NativeFreeClientError(response.status, parsed.data.error.code, {
      ...parsed.data.details,
      ...(parsed.data.studioHead ? { studioHead: parsed.data.studioHead } : {}),
      ...(parsed.data.reason ? { reason: parsed.data.reason } : {}),
      ...(isCreationSourceMigrating(response)
        ? {
            retryAfter: String(creationSourceRetryAfterSeconds(upstreamRetryAfter(response))),
          }
        : {}),
    })
  throw new NativeFreeClientUnavailableError()
}
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value)
  if (!parsed.success) throw new NativeFreeClientError(400, 'INVALID_FREE_COMMAND')
  return parsed.data
}
function requireFact(condition: boolean): asserts condition {
  if (!condition) throw new NativeFreeClientUnavailableError()
}
function selection(
  tool: FreeToolSelection['resource']['tool'],
  audience: 'kids' | 'adult',
  operation: FreeToolSelection['operation'],
): FreeToolSelection {
  return { resource: { kind: 'free_tool', tool }, catalogAudience: audience, operation }
}
type Scope = CanonicalCreationViewer & { itemId: string }
function checkScope(scope: Scope, receipt: FreeToolAccessReadReceipt, itemId: string) {
  const identity = receipt.identity
  requireFact(
    scope.userId ===
      (identity.kind === 'learner_profile' ? identity.profileId : identity.accountId) &&
      scope.accountId ===
        (identity.kind === 'learner_profile'
          ? identity.creatorAccountSnapshotId
          : identity.accountId) &&
      scope.audience === (identity.kind === 'learner_profile' ? 'kids' : 'adult') &&
      scope.itemId === itemId,
  )
  if (identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null)
    requireFact(
      scope.accountId === null &&
        'provenance' in scope &&
        canonicalJson(scope.provenance) === canonicalJson(identity.provenance) &&
        scope.authCreatedAtUTC6 === receipt.generationCreatedAt,
    )
}

/** One factory per trusted BFF request/session. No browser actor, refresh or legacy fallback. */
export function createNativeFreeCreationsClient(
  gateway: Pick<GatewayModule, 'gatewayFetchHmac'>,
  user: SessionUser,
  options: { signal?: AbortSignal; clock?: () => number } = {},
) {
  const requestSignal = options.signal
  const capturedUser = structuredClone(user),
    actor = learningDeliveryActor(capturedUser),
    clock = options.clock ?? Date.now
  if (!actor) throw new NativeFreeClientError(403, 'FREE_SESSION_REQUIRED')
  const namespace = actor.kind === 'learner_profile' ? 'learner' : 'adult',
    expiresAt = Date.parse(actor.sessionExpiresAt)
  let observed = clock(),
    sessionClosed = false
  const currentSession = () => {
    requestSignal?.throwIfAborted()
    const at = clock()
    if (
      sessionClosed ||
      !Number.isFinite(at) ||
      !Number.isFinite(observed) ||
      at < observed ||
      at >= expiresAt
    ) {
      sessionClosed = true
      throw new NativeFreeClientUnavailableError()
    }
    observed = at
    return at
  }
  currentSession()
  const subject =
    actor.kind === 'learner_profile'
      ? `learner:${actor.actor.profileId}`
      : `adult:${actor.accountId}`
  async function request<O extends { readReceipt: FreeToolAccessReadReceipt }, V>(
    operation: keyof typeof paths,
    input: unknown,
    selected: FreeToolSelection,
    schema: z.ZodType<O>,
    project: (reply: O) => V,
    correlate: (reply: O) => void,
    call: Call = {},
  ) {
    const callerSignal = call.signal
    const caller = () => {
      requestSignal?.throwIfAborted()
      callerSignal?.throwIfAborted()
    }
    const run = async () => {
      // Each RPC gets a fresh, bounded observation; neither actor nor JWT expiry is renewed.
      const started = currentSession(),
        deadline = Math.min(started + 2000, expiresAt),
        body = { actor: structuredClone(actor), input: structuredClone(input) }
      const signal = AbortSignal.any([
        AbortSignal.timeout(Math.max(1, Math.ceil(deadline - started))),
        ...(requestSignal ? [requestSignal] : []),
        ...(callerSignal ? [callerSignal] : []),
      ])
      let closed = false
      const assertCurrent = () => {
        caller()
        if (closed || signal.aborted || currentSession() >= deadline) {
          closed = true
          throw new NativeFreeClientUnavailableError()
        }
      }
      let received = false
      try {
        assertCurrent()
        const response = await awaitWithSignal(
          () =>
            gateway.gatewayFetchHmac(
              `/members/internal/free-creations/${namespace}/${paths[operation]}`,
              {
                method: 'POST',
                body,
                signal,
                timeoutMs: Math.max(1, Math.ceil(deadline - currentSession())),
              },
            ),
          signal,
        )
        received = true
        if (
          response.status === 503 &&
          !isCreationSourceMigrating(response) &&
          !response.retryAfter &&
          currentSession() - started >= 1900
        )
          throw new WriteTimeout()
        assertCurrent()
        if (response.status !== 200) remoteError(response)
        const parsed = schema.safeParse(response.body)
        if (!parsed.success) throw new NativeFreeClientUnavailableError()
        const read = captureFreeToolAccessRead(
          parsed.data.readReceipt,
          capturedUser,
          selected,
          started,
          currentSession,
        )
        correlate(parsed.data)
        assertCurrent()
        read.assertCurrent()
        return new PrivateFreeResponse(
          project(parsed.data),
          parsed.data,
          capturedUser,
          started,
          read,
          assertCurrent,
          () => {
            caller()
            return clock()
          },
        )
      } catch (error) {
        caller()
        if (!received && signal.aborted) throw new WriteTimeout()
        if (error instanceof NativeFreeClientError) throw error
        throw new NativeFreeClientUnavailableError()
      }
    }
    if (operation !== 'reserve' && operation !== 'confirm') return run()
    caller()
    const signal = AbortSignal.any([
      ...(requestSignal ? [requestSignal] : []),
      ...(callerSignal ? [callerSignal] : []),
    ])
    const write = () => sequenceWrite(subject, signal, run)
    try {
      return await write()
    } catch (error) {
      if (!(error instanceof WriteTimeout)) throw error
      // Mesmo comando e mesma prova. O Members confere a intenção/recibo sob
      // trava. A reserva do Estúdio ainda não tem nonce nem bytes enviados.
      const reservation = operation === 'reserve' ? (input as NativeFreeInput<'reserve'>) : null
      const confirmation = operation === 'confirm' ? (input as NativeFreeInput<'confirm'>) : null
      const studio = reservation?.tool === 'studio' && reservation.studioSeal ? reservation : null
      if (
        !studio &&
        !reservation?.numberedIntent &&
        !confirmation?.numberedProof &&
        !confirmation?.studioProof
      )
        throw error
      if (expiresAt - currentSession() < (studio ? 4300 : 2300)) throw error
      await awaitWithSignal(() => new Promise<void>((resolve) => setTimeout(resolve, 300)), signal)
      if (studio?.studioSeal) {
        // Recomeçar como o editor, nunca mudar a base para forçar o envio.
        // O Members volta a conferir a revisão e a geração sob trava na reserva.
        const observed = await studioHead(
          { catalogAudience: studio.catalogAudience, itemId: studio.itemId },
          { signal },
        )
        const head = observed.value.studioHead
        if (head.adopted && !head.exists)
          throw new NativeFreeClientError(409, 'CREATION_REOPEN_REQUIRED')
        if (
          head.revision !== studio.baseRevision ||
          head.generation !== studio.studioSeal.baseGeneration
        )
          throw new NativeFreeClientError(409, 'CREATION_STALE_BASE', {
            currentRevision: head.revision,
          })
      }
      // Uma nova leitura de acesso, sem ampliar a validade da sessão nem da prova.
      return write()
    }
  }
  function studioHead(
    raw: NativeFreeInput<'studioHead'>,
    call?: Call,
  ): Promise<NativeFreeResponse<{ studioHead: StudioSealedHead }>> {
    const input = parse(I.studioHead, raw)
    return request(
      'studioHead',
      input,
      selection('studio', input.catalogAudience, 'read_own'),
      R.studioHead,
      (reply) => reply.result,
      () => {},
      call,
    )
  }
  return {
    inspect(raw: NativeFreeInput<'inspect'>, call?: Call) {
      const input = parse(I.inspect, raw)
      return request(
        'inspect',
        input,
        input,
        R.inspect,
        (reply) => reply.view,
        (reply) =>
          requireFact(
            reply.view.mode === 'editor' &&
              reply.view.tool === input.resource.tool &&
              reply.view.catalogAudience === input.catalogAudience,
          ),
        call,
      )
    },
    list(raw: NativeFreeInput<'list'>, call?: Call) {
      const input = parse(I.list, raw)
      return request(
        'list',
        input,
        selection(input.tool, input.catalogAudience, 'read_own'),
        R.list,
        (reply) => reply.result,
        (reply) =>
          requireFact(
            reply.result.audience === (actor.kind === 'adult_account' ? 'adult' : undefined) &&
              reply.result.items.every((item) => !('tool' in item) || item.tool === input.tool),
          ),
        call,
      )
    },
    usage(raw: NativeFreeInput<'usage'>, call?: Call) {
      const input = parse(I.usage, raw)
      return request(
        'usage',
        input,
        selection(input.tool, input.catalogAudience, 'read_own'),
        R.usage,
        (reply) => reply.result,
        () => {},
        call,
      )
    },
    reserve(raw: NativeFreeInput<'reserve'>, call?: Call) {
      const input = parse(I.reserve, raw)
      return request(
        'reserve',
        input,
        selection(input.tool, input.catalogAudience, 'reserve'),
        R.reserve,
        (reply) => reply.result,
        (reply) => {
          const result = reply.result,
            ticket = result.numberedTicket
          requireFact(
            result.bytes === input.bytes &&
              result.formatVersion === (input.formatVersion ?? 1) &&
              (input.baseRevision === undefined || result.revision > input.baseRevision),
          )
          if (ticket)
            requireFact(
              ticket.itemId === input.itemId &&
                ticket.tool === input.tool &&
                ticket.operationId === input.numberedIntent?.operationId &&
                ticket.revision === result.revision &&
                ticket.authCreatedAtUTC6 === reply.readReceipt.generationCreatedAt &&
                canonicalJson(ticket.identity) === canonicalJson(reply.readReceipt.identity),
            )
          requireFact(
            Boolean(input.numberedIntent) === Boolean(ticket) &&
              (!ticket || Boolean(result.numberedTicketHash)),
          )
          if (result.studioSealTicket) {
            checkScope(result.studioSealTicket.scope, reply.readReceipt, input.itemId)
            requireFact(
              input.tool === 'studio' && result.studioSealTicket.revision === result.revision,
            )
          }
          if (result.paletteTicket)
            requireFact(input.tool === 'pinta' && result.paletteTicket.revision === result.revision)
        },
        call,
      )
    },
    confirm(raw: NativeFreeInput<'confirm'>, call?: Call) {
      const input = parse(I.confirm, raw)
      return request(
        'confirm',
        input,
        selection(input.tool, input.catalogAudience, 'confirm_accepted'),
        R.confirm,
        (reply) => reply.result,
        (reply) => {
          const result = reply.result
          requireFact(
            result.item.itemId === input.itemId &&
              result.item.tool === input.tool &&
              result.item.revision === input.revision,
          )
          if (input.numberedProof)
            requireFact(
              result.numberedAck?.operationId === input.numberedProof.operationId &&
                result.numberedAck.ticketHash === input.numberedProof.ticketHash &&
                canonicalJson(result.numberedAck.item) === canonicalJson(result.item),
            )
          if (input.studioProof)
            requireFact(
              Boolean(result.studioSeal) &&
                result.studioSeal?.studioSealReceipt.nonce === input.studioProof.ticket.nonce &&
                canonicalJson(result.studioSeal?.item) === canonicalJson(result.item),
            )
          if (input.paletteProof) requireFact(result.paletteHead?.revision === input.revision)
        },
        call,
      )
    },
    download(raw: NativeFreeInput<'download'>, call?: Call) {
      const input = parse(I.download, raw)
      return request(
        'download',
        input,
        selection(input.tool, input.catalogAudience, 'export_own'),
        R.download,
        (reply) => reply.result,
        (reply) =>
          requireFact(
            reply.result.summary.itemId === input.itemId &&
              reply.result.summary.tool === input.tool &&
              reply.result.summary.revision === reply.result.revision &&
              reply.result.summary.bytes === reply.result.bytes,
          ),
        call,
      )
    },
    remove(raw: NativeFreeInput<'remove'>, call?: Call) {
      const input = parse(I.remove, raw)
      return request(
        'remove',
        input,
        selection(input.tool, input.catalogAudience, 'remove_own'),
        R.remove,
        (reply) => reply.result,
        ({ result }) => {
          // O Estúdio e a paleta avançam a geração ao excluir e reiniciam a revisão.
          const base = input.studioSeal ?? input.paletteWrite
          if (!base) {
            requireFact(
              !result.studioHead && !result.paletteHead && result.revision >= input.baseRevision,
            )
            return
          }
          const head = input.studioSeal ? result.studioHead : result.paletteHead
          requireFact(
            !!head &&
              head.protocol === base.protocol &&
              !(result.studioHead && result.paletteHead) &&
              !head.exists &&
              head.revision === 0 &&
              result.revision === 0 &&
              (!result.deleted || (head.adopted && head.generation !== base.baseGeneration)),
          )
        },
        call,
      )
    },
    numberedIntent(raw: NativeFreeInput<'numberedIntent'>, call?: Call) {
      const input = parse(I.numberedIntent, raw)
      return request(
        'numberedIntent',
        input,
        selection(input.tool, input.catalogAudience, 'read_own'),
        R.numberedIntent,
        (reply) => reply.result,
        (reply) => {
          const result = reply.result
          if (result.state === 'pending')
            requireFact(
              result.ticket.operationId === input.operationId &&
                result.ticket.tool === input.tool &&
                result.ticket.itemId === input.itemId &&
                result.ticket.authCreatedAtUTC6 === reply.readReceipt.generationCreatedAt &&
                canonicalJson(result.ticket.identity) === canonicalJson(reply.readReceipt.identity),
            )
          else if (result.state === 'committed')
            requireFact(
              result.ack.operationId === input.operationId &&
                result.ack.item.tool === input.tool &&
                result.ack.item.itemId === input.itemId,
            )
          else requireFact(result.operationId === input.operationId)
        },
        call,
      )
    },
    paletteHead(raw: NativeFreeInput<'paletteHead'>, call?: Call) {
      const input = parse(I.paletteHead, raw)
      return request(
        'paletteHead',
        input,
        selection('pinta', input.catalogAudience, 'read_own'),
        R.paletteHead,
        (reply) => reply.result,
        (reply) => {
          if (reply.result.download) requireFact(reply.result.download.summary.tool === 'pinta')
        },
        call,
      )
    },
    paletteTicket(raw: NativeFreeInput<'paletteTicket'>, call?: Call) {
      const input = parse(I.paletteTicket, raw)
      return request(
        'paletteTicket',
        input,
        selection('pinta', input.catalogAudience, 'read_own'),
        R.paletteTicket,
        (reply) => reply.result,
        (reply) =>
          requireFact(
            reply.result.committed
              ? reply.result.item.tool === 'pinta' && reply.result.item.revision === input.revision
              : reply.result.ticket.nonce === input.nonce &&
                  reply.result.ticket.revision === input.revision,
          ),
        call,
      )
    },
    studioHead,
    studioTicket(raw: NativeFreeInput<'studioTicket'>, call?: Call) {
      const input = parse(I.studioTicket, raw)
      return request(
        'studioTicket',
        input,
        selection('studio', input.catalogAudience, 'read_own'),
        R.studioTicket,
        (reply) => reply.result,
        (reply) => {
          const result = reply.result
          if (result.committed)
            requireFact(
              result.item.tool === 'studio' &&
                result.item.itemId === input.itemId &&
                result.item.revision === input.revision &&
                result.studioSealReceipt.nonce === input.nonce,
            )
          else {
            checkScope(result.ticket.scope, reply.readReceipt, input.itemId)
            requireFact(
              result.ticket.nonce === input.nonce && result.ticket.revision === input.revision,
            )
          }
        },
        call,
      )
    },
  }
}
