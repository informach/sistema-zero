import type { PedagogicalVerifiedContent } from '@sistemazero/core/pedagogical-events'
import 'server-only'
import {
  PintaCausalArchiveItemSchema,
  PintaCausalArchivePageSchema,
  PintaCausalAttestationSchema,
  PintaCausalBackfillAttestationSchema,
  PintaCausalGalleryPageSchema,
  PintaCausalReservePageSchema,
  PintaCausalSnapshotPageSchema,
  pintaCausalBlobKey,
} from '@sistemazero/core/creations/pinta-causal'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { CREATION_BLOB_CONTENT_TYPE, CREATION_GET_TTL_SECONDS } from '../server/creation-download'
import { creationSourceRetryHeaders } from '../server/creation-source-migrating'
import type { GatewayModule, GatewayResponse } from '../server/gateway'
import { authorizePintaActor } from '../server/pinta-actor-authorization'
import { PintaCausalUnverifiedContent } from '../server/pinta-causal-content'
import { pintaAccountStorageReady } from '../server/pinta-causal-eligibility'
import {
  attestPintaBackfill,
  attestPintaMember,
  isPintaPointer,
  type PintaCausalStorage,
} from '../server/pinta-causal-proof'
import {
  belongsToPintaActor,
  causalEpoch,
  causalItem,
  causalReader,
  causalRevision,
  PinnedPintaEntry,
  PintaBackfillPlan,
  type PintaCausalActor,
  PintaCausalStatusReply,
  PintaMemberPlan,
} from '../server/pinta-causal-protocol'
import {
  bufferFromStream,
  r2CreateObjectUgc,
  r2GetObjectUgc,
  r2PresignGetUgc,
  r2PresignPutUgc,
} from '../server/r2'
import type { SessionModule } from '../server/session'

const JSON_LIMIT = 2 * 1024 * 1024
const UPLOAD_TTL_SECONDS = 600
const base = '/members/internal/creations/pinta/'

const GraphQuery = z
  .strictObject({
    reader: z.coerce.number().pipe(causalReader),
    epoch: causalEpoch.optional(),
    cursor: causalItem.optional(),
    verifyEpoch: causalEpoch.optional(),
  })
  .refine(
    ({ verifyEpoch, epoch, cursor }) =>
      (!verifyEpoch || (!epoch && !cursor)) && (!cursor || !!epoch),
  )

const EntryQuery = z.strictObject({
  reader: z.coerce.number().pipe(causalReader),
  epoch: causalEpoch,
  revision: z.coerce.number().pipe(causalRevision),
})
const ReserveBody = PintaCausalReservePageSchema.refine(
  ({ reader }) => causalReader.safeParse(reader).success,
)
/** A owner page without the Pinta reader floor: the archive export and the lesson gallery. */
const ArchiveQuery = z
  .strictObject({
    epoch: causalEpoch.optional(),
    cursor: causalItem.optional(),
  })
  .refine(({ epoch, cursor }) => !cursor || !!epoch)
const ArchiveItemQuery = EntryQuery.omit({ reader: true })

const StatusQuery = z.strictObject({ cursor: causalItem.optional() })
const VerifyBody = z.strictObject({ itemId: causalItem })
const BackfillBody = z.strictObject({
  reader: causalReader,
  epoch: causalEpoch,
  revision: causalRevision,
  itemId: causalItem,
})
const UpstreamErrorBody = z.object({
  reason: z.string().regex(/^[a-z-]{1,48}$/),
  itemId: causalItem.optional(),
})
const ActorItem = z.strictObject({ itemId: causalItem })
const ActorUnit = z.strictObject({ opId: z.uuid() })

type ItemContext = { params: Promise<{ itemId: string }> }
type UnitContext = { params: Promise<{ opId: string }> }

function reply(value: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(value, {
    status,
    headers: { 'cache-control': 'private, no-store', ...headers },
  })
}

function error(status: number, reason: string, itemId?: string) {
  return reply({ reason, ...(itemId ? { itemId } : {}) }, status)
}

/**
 * Virada, lote V1: a recusa da fonte das criações vira um motivo do protocolo causal. A fonte pausada
 * (503) leva o `retry-after`: a fila causal deste aparelho guarda a unidade e tenta depois.
 */
const SOURCE_REASONS: Readonly<Record<string, { status: number; reason: string }>> = {
  CREATION_SOURCE_MIGRATING: { status: 503, reason: 'source-migrating' },
  CREATION_REOPEN_REQUIRED: { status: 409, reason: 'reopen-required' },
  LEARNER_PROFILE_REMOVED: { status: 410, reason: 'profile-removed' },
}
function sourceRefusal(response: GatewayResponse): NextResponse | null {
  const parsed = z
    .object({
      error: z.object({ code: z.string() }),
      details: z.object({ creationSource: z.string().optional() }).optional(),
    })
    .safeParse(response.body)
  const known = parsed.success ? SOURCE_REASONS[parsed.data.error.code] : undefined
  if (!known || known.status !== response.status) return null
  // Virada, lote V6: a recusa de reabrir que diz a fonte vira um motivo próprio; a fila causal do
  // navegador passa ao endereço indicado (V1 ou canônico).
  const source = parsed.success ? parsed.data.details?.creationSource : undefined
  const reason =
    known.reason === 'reopen-required' && source === 'canonical_subject'
      ? 'source-canonical'
      : known.reason === 'reopen-required' && source === 'legacy'
        ? 'source-legacy'
        : known.reason
  return reply({ reason }, response.status, creationSourceRetryHeaders(response))
}

/** A Members refusal without a causal reason keeps its meaning, never its internal message. */
function upstreamReason(status: number): string {
  if (status === 404) return 'not-found'
  if (status === 403) return 'forbidden'
  return 'unavailable'
}

class UpstreamFailure extends Error {
  constructor(readonly response: NextResponse) {
    super('O serviço de criações não aceitou o pedido.')
  }
}

function wrongReply(): never {
  throw new UpstreamFailure(error(502, 'unavailable'))
}

const invalid = () => error(400, 'invalid-request')

/** HTTP adapters may expose a stream for a zero-byte POST. Only actual bytes
 * make this bodyless operation invalid; never trust Content-Length alone. */
async function hasEmptyBody(req: Request): Promise<boolean> {
  if (!req.body) return true
  try {
    return (await bufferFromStream(req.body, 0)).byteLength === 0
  } catch {
    return false
  }
}

function query<T>(req: Request, schema: z.ZodType<T>): T | null {
  const params = new URL(req.url).searchParams
  const input = Object.fromEntries(params)
  if (Object.keys(input).length !== params.size) return null
  const result = schema.safeParse(input)
  return result.success ? result.data : null
}

async function body<T>(req: Request, schema: z.ZodType<T>): Promise<T | null> {
  if (!req.body) return null
  try {
    const bytes = await bufferFromStream(req.body, JSON_LIMIT)
    const input: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    const result = schema.safeParse(input)
    return result.success ? result.data : null
  } catch {
    return null
  }
}

type Storage = PintaCausalStorage & {
  presignPut: typeof r2PresignPutUgc
  presignGet: typeof r2PresignGetUgc
}

const liveStorage: Storage = {
  open: r2GetObjectUgc,
  create: r2CreateObjectUgc,
  presignPut: r2PresignPutUgc,
  presignGet: r2PresignGetUgc,
}

export type PintaCausalStorageAccess = Storage

/**
 * Virada, lote V6: por onde as rotas causais falam. A porta V1 (a padrão) confere a sessão do Pinta
 * e chama `/members/internal/creations/pinta/*`; a porta canônica
 * (`server/canonical-pinta-causal-door.ts`) chama o grafo canônico do sujeito e projeta os
 * endereços. As regras do protocolo (as conferências, a prova dos arquivos, as respostas) são as
 * mesmas nas duas.
 */
export interface PintaCausalDoor {
  authorize(
    req: Request,
    write: boolean,
  ): Promise<
    | { status: number; reason: string }
    | {
        actor: PintaCausalActor
        readOnly: boolean
        call(
          path: string,
          payload: unknown,
          pedagogicalContent?: PedagogicalVerifiedContent,
        ): Promise<GatewayResponse>
        storage: Storage
      }
  >
}

type CausalIo = {
  actor: PintaCausalActor
  readOnly: boolean
  internal(
    actor: PintaCausalActor,
    path: string,
    payload: unknown,
    pedagogicalContent?: PedagogicalVerifiedContent,
  ): Promise<unknown>
  storage: Storage
}

export function createPintaCausalRoutes({
  gateway,
  session,
  storage = liveStorage,
  enabled = pintaAccountStorageReady,
  door,
}: {
  gateway: Pick<GatewayModule, 'gatewayFetchHmac' | 'refreshSession'>
  session: Pick<
    SessionModule,
    'getAccessToken' | 'getRefreshToken' | 'verifyAccessToken' | 'audience'
  >
  storage?: Storage
  /** Infraestrutura (HMAC + R2 privado), não flag: sem ela as rotas respondem 404. */
  enabled?: () => boolean
  /** Virada, lote V6: a porta canônica; ausente, a V1 de sempre. */
  door?: PintaCausalDoor
}) {
  const legacyDoor: PintaCausalDoor = {
    async authorize(req, write) {
      const auth = await authorizePintaActor(req, write, { gateway, session })
      if ('status' in auth) return auth
      return {
        actor: auth.actor,
        readOnly: auth.readOnly,
        call: (path, payload) =>
          gateway.gatewayFetchHmac(base + path, {
            method: 'POST',
            body: { ...auth.actor, payload },
          }),
        storage,
      }
    },
  }
  const route = door ?? legacyDoor
  async function authorized(
    req: Request,
    write: boolean,
    operation: (io: CausalIo) => Promise<NextResponse>,
  ): Promise<NextResponse> {
    if (!enabled()) return error(404, 'not-found')
    try {
      const auth = await route.authorize(req, write)
      if ('status' in auth) return error(auth.status, auth.reason)
      return await operation({
        actor: auth.actor,
        readOnly: auth.readOnly,
        internal: (_actor, path, payload, facts) => internal(auth.call, path, payload, facts),
        storage: auth.storage,
      })
    } catch (failure) {
      if (failure instanceof UpstreamFailure) return failure.response
      if (failure instanceof PintaCausalUnverifiedContent) return error(409, 'unverified-content')
      return error(503, 'unavailable')
    }
  }

  async function internal(
    call: (
      path: string,
      payload: unknown,
      facts?: PedagogicalVerifiedContent,
    ) => Promise<GatewayResponse>,
    path: string,
    payload: unknown,
    facts?: PedagogicalVerifiedContent,
  ): Promise<unknown> {
    const response = await call(path, payload, facts)
    if (response.status < 200 || response.status >= 300) {
      const body = UpstreamErrorBody.safeParse(response.body)
      throw new UpstreamFailure(
        body.success
          ? error(response.status, body.data.reason, body.data.itemId)
          : (sourceRefusal(response) ?? error(response.status, upstreamReason(response.status))),
      )
    }
    return response.body
  }

  function checked<T>(type: z.ZodType<T>, value: unknown): T {
    const result = type.safeParse(value)
    return result.success ? result.data : wrongReply()
  }

  async function statusReply(
    storage: Storage,
    actor: PintaCausalActor,
    opId: string,
    received: unknown,
  ) {
    const { status, uploadBytes } = checked(PintaCausalStatusReply, received)
    if ((status.state === 'committed' ? status.result.opId : status.opId) !== opId)
      return wrongReply()
    if (status.state !== 'reserved') return reply(status)
    if (new Set(status.tickets.map(({ itemId }) => itemId)).size !== status.tickets.length)
      return wrongReply()
    const now = Date.now()
    for (const binding of status.tickets) {
      if (
        !belongsToPintaActor(binding.namespace, actor) ||
        binding.opId !== opId ||
        binding.intentHash !== status.intentHash ||
        (binding.candidateSha256 !== null) !== Object.hasOwn(uploadBytes, binding.itemId)
      )
        return wrongReply()
      if (Date.parse(binding.expiresAt) - now < 1_000) return error(409, 'operation-expired')
    }
    const tickets = await Promise.all(
      status.tickets.map(async (binding) => {
        const { itemId, revision } = binding
        if (binding.candidateSha256 === null) return { itemId, revision }
        const bytes = uploadBytes[itemId]!
        const expiresInSeconds = Math.min(
          UPLOAD_TTL_SECONDS,
          Math.floor((Date.parse(binding.expiresAt) - now) / 1000),
        )
        const uploadUrl = await storage.presignPut({
          key: pintaCausalBlobKey(binding, 'upload'),
          contentType: CREATION_BLOB_CONTENT_TYPE,
          contentLength: bytes,
          expiresInSeconds,
          signingDate: new Date(now),
          criarUmaVez: true,
        })
        return {
          itemId,
          revision,
          bytes,
          uploadUrl,
          method: 'PUT',
          headers: { 'content-type': CREATION_BLOB_CONTENT_TYPE, 'if-none-match': '*' },
        }
      }),
    )
    return reply({ ...status, tickets })
  }

  return {
    pintaCausalGraph: {
      GET: (req: Request) =>
        authorized(req, false, async ({ actor, internal }) => {
          const params = query(req, GraphQuery)
          if (!params) return invalid()
          const { reader, epoch, cursor, verifyEpoch } = params
          const observedEpoch = epoch ?? verifyEpoch
          const page = checked(
            PintaCausalSnapshotPageSchema,
            await internal(actor, 'graph/page', {
              reader,
              ...(observedEpoch !== undefined ? { epoch: observedEpoch } : {}),
              ...(cursor !== undefined ? { cursor } : {}),
            }),
          )
          if (observedEpoch !== undefined && page.epoch !== observedEpoch) return wrongReply()
          if (page.requiredFormat > reader) return error(409, 'client-outdated')
          return reply(page)
        }),
    },
    pintaCausalGraphItem: {
      GET: (req: Request, ctx: ItemContext) =>
        authorized(req, false, async ({ actor, internal, storage }) => {
          const params = query(req, EntryQuery)
          const item = ActorItem.safeParse(await ctx.params)
          if (!params || !item.success) return invalid()
          const { entry, storageRef } = checked(
            PinnedPintaEntry,
            await internal(actor, 'graph/item', {
              ...params,
              itemId: item.data.itemId,
            }),
          )
          if (entry.itemId !== item.data.itemId || entry.revision !== params.revision)
            return wrongReply()
          if (entry.coverage !== 'certified' || !entry.sha256)
            return error(409, 'unverified-content', entry.itemId)
          if (!isPintaPointer(storageRef, actor, entry, false)) return wrongReply()
          const downloadUrl = await storage.presignGet(storageRef, {
            expiresInSeconds: CREATION_GET_TTL_SECONDS,
            responseContentType: CREATION_BLOB_CONTENT_TYPE,
          })
          return reply({ entry, downloadUrl })
        }),
    },
    pintaCausalArchive: {
      GET: (req: Request) =>
        authorized(req, false, async ({ actor, internal }) => {
          const scope = query(req, ArchiveQuery)
          if (!scope) return invalid()
          const page = checked(
            PintaCausalArchivePageSchema,
            await internal(actor, 'graph/page', { ...scope, mode: 'archive' }),
          )
          if (scope.epoch !== undefined && page.archive.epoch !== scope.epoch) return wrongReply()
          return reply(page)
        }),
    },
    /**
     * Seletor da galeria da aula num perfil causal (23/11/2026): a cabeça confirmada de cada
     * unidade (nome, miniatura, `sha256`, cobertura). A entrega leva o hash que este seletor viu.
     */
    pintaCausalGallery: {
      GET: (req: Request) =>
        authorized(req, false, async ({ actor, internal }) => {
          const scope = query(req, ArchiveQuery)
          if (!scope) return invalid()
          const page = checked(
            PintaCausalGalleryPageSchema,
            await internal(actor, 'graph/page', { ...scope, mode: 'gallery' }),
          )
          if (scope.epoch !== undefined && page.gallery.epoch !== scope.epoch) return wrongReply()
          return reply(page)
        }),
    },
    pintaCausalArchiveItem: {
      GET: (req: Request, ctx: ItemContext) =>
        authorized(req, false, async ({ actor, internal, storage }) => {
          const scope = query(req, ArchiveItemQuery)
          const item = ActorItem.safeParse(await ctx.params)
          if (!scope || !item.success) return invalid()
          const { itemId } = item.data
          const {
            archive: { entry, storageRef },
          } = checked(
            PintaCausalArchiveItemSchema,
            await internal(actor, 'graph/item', { ...scope, itemId, mode: 'archive' }),
          )
          if (
            entry.itemId !== itemId ||
            entry.revision !== scope.revision ||
            !isPintaPointer(storageRef, actor, entry, true)
          )
            return wrongReply()
          const download = await storage.presignGet(storageRef, {
            expiresInSeconds: CREATION_GET_TTL_SECONDS,
            responseContentType: CREATION_BLOB_CONTENT_TYPE,
            responseContentDisposition: `attachment; filename="${itemId}-r${entry.revision}.pinta.json.gz"`,
          })
          return NextResponse.redirect(download, {
            status: 303,
            headers: { 'cache-control': 'private, no-store' },
          })
        }),
    },
    pintaCausalReserve: {
      POST: (req: Request) =>
        authorized(req, true, async ({ actor, internal, storage }) => {
          const params = await body(req, ReserveBody)
          if (!params) return invalid()
          return statusReply(
            storage,
            actor,
            params.opId,
            await internal(actor, 'units/reserve', params),
          )
        }),
    },
    pintaCausalStatus: {
      GET: (req: Request, ctx: UnitContext) =>
        authorized(req, false, async ({ actor, readOnly, internal, storage }) => {
          const params = query(req, StatusQuery)
          const unit = ActorUnit.safeParse(await ctx.params)
          if (!params || !unit.success) return invalid()
          const { opId } = unit.data
          const reply = await internal(actor, 'units/status', { opId, ...params })
          if (readOnly) {
            const { status } = checked(PintaCausalStatusReply, reply)
            if (status.state === 'reserved') return error(403, 'impersonation-readonly')
          }
          return statusReply(storage, actor, opId, reply)
        }),
    },
    pintaCausalVerify: {
      POST: (req: Request, ctx: UnitContext) =>
        authorized(req, true, async ({ actor, internal, storage }) => {
          const params = await body(req, VerifyBody)
          const unit = ActorUnit.safeParse(await ctx.params)
          if (!params || !unit.success) return invalid()
          const { opId } = unit.data
          const load = async (itemId: string) => {
            const plan = checked(
              PintaMemberPlan,
              await internal(actor, 'units/member', { opId, itemId }),
            )
            if (plan.binding.opId !== opId || plan.binding.itemId !== itemId) return wrongReply()
            return plan
          }
          let facts: PedagogicalVerifiedContent | undefined
          const receipt = await attestPintaMember(
            storage,
            actor,
            await load(params.itemId),
            load,
            req.signal,
            (content) => {
              facts = content
            },
          )
          await internal(
            actor,
            'units/attest',
            checked(PintaCausalAttestationSchema, receipt),
            facts,
          )
          return reply({ verified: true })
        }),
    },
    pintaCausalCommit: {
      POST: (req: Request, ctx: UnitContext) =>
        authorized(req, true, async ({ actor, internal, storage }) => {
          const unit = ActorUnit.safeParse(await ctx.params)
          if (!unit.success || !(await hasEmptyBody(req))) return invalid()
          return statusReply(
            storage,
            actor,
            unit.data.opId,
            await internal(actor, 'units/commit', unit.data),
          )
        }),
    },
    pintaCausalAbort: {
      POST: (req: Request, ctx: UnitContext) =>
        authorized(req, true, async ({ actor, internal, storage }) => {
          const unit = ActorUnit.safeParse(await ctx.params)
          if (!unit.success || !(await hasEmptyBody(req))) return invalid()
          return statusReply(
            storage,
            actor,
            unit.data.opId,
            await internal(actor, 'units/abort', unit.data),
          )
        }),
    },
    pintaCausalBackfill: {
      POST: (req: Request) =>
        authorized(req, true, async ({ actor, internal, storage }) => {
          const params = await body(req, BackfillBody)
          if (!params) return invalid()
          const plan = checked(PintaBackfillPlan, await internal(actor, 'backfill/ticket', params))
          if (
            plan.binding.itemId !== params.itemId ||
            plan.binding.revision !== params.revision ||
            plan.binding.baseEpoch !== params.epoch
          )
            return wrongReply()
          const receipt = await attestPintaBackfill(storage, actor, plan, req.signal)
          await internal(
            actor,
            'backfill/attest',
            checked(PintaCausalBackfillAttestationSchema, receipt),
          )
          return reply({ verified: true })
        }),
    },
  }
}
