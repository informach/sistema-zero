import 'server-only'
import {
  STUDIO_SEALED_STORAGE_READER,
  StudioSealedReceiptSchema,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  CreateSponsoredGuestSchema,
  SPONSORED_GUESTS_PATH,
} from '@sistemazero/core/family-identity/sponsored-play'
import {
  GuardianAdmissionDecisionSchema,
  RoomReportSchema,
} from '@sistemazero/core/multiplayer/invitation'
import { isStudioPublication } from '@sistemazero/core/studio'
import type {
  PublicationRoomRequest,
  SavedProjectRoomRequest,
} from '@sistemazero/multiplayer-client/room-protocol'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { learningDeliveryActor } from '../lib/learning-delivery-actor'
import type { CreationDownloadTicketView, SessionUser } from '../lib/types'
import { StudioStorageDownloadError, signCreationDownload } from '../server/creation-download'
import type { CallOpts, GatewayModule, GatewayResponse } from '../server/gateway'
import {
  buildMultiplayerRoomProGame,
  configuredRoomProGame,
  MultiplayerRoomProError,
  type RoomProGameBuilder,
} from '../server/multiplayer-room-pro'
import {
  authorizeMultiplayerRoomPython,
  MultiplayerRoomPythonError,
} from '../server/multiplayer-room-python'
import {
  NativeCreationReferenceError,
  signNativeCreationDownload,
} from '../server/native-creation-download'
import {
  createNativeFreeCreationsClient,
  NativeFreeClientError,
} from '../server/native-free-creations-client'
import type { r2PresignGetUgc } from '../server/r2'
import {
  opaqueStudioRuntimeExecutionId,
  StudioProRuntimeInputError,
  StudioProRuntimeUpstreamError,
} from '../server/studio-pro-runtime'
import {
  callStudioPublication,
  pinStudioPublicationRoom,
  StudioPublicationError,
} from '../server/studio-publication'
import { readStudioPublicationOwner } from '../server/studio-publication-ownership'
import {
  conflict,
  createGuardianAccess,
  invalid,
  json,
  passthrough,
  RoomId,
} from './multiplayer-guardian-access'

/**
 * O BFF da sala online exige sessão própria. A borda exige conta ativa e a HostingPolicy do
 * serviço decide quem pode abrir a sala ou jogar. O laboratório do editor tem acesso separado.
 *
 * - Criar: o navegador escolhe só o projeto. O BFF pede ao Members o bilhete da cópia selada de
 *   QUEM PEDE ("Guardado na sua conta"), confere as chaves e o recibo, assina os endereços e
 *   manda tudo à borda com a prova HMAC do BFF junto do JWT. As regras nunca passam por aqui: o
 *   serviço lê a cópia, confere os hashes e compila.
 * - A fonte das criações do sujeito (Virada): a cópia V1 só abre quando o Members diz que ela é a
 *   última (`legacy` ou `migrating`). Em `canonical_subject`, ou quando o V1 não tem o projeto, a
 *   cópia é a revisão selada de agora no armazenamento canônico, lida pelo transporte canônico do
 *   sujeito da sessão (o mesmo do editor) e conferida com a mesma régua (6.4b).
 * - Só a sessão com ator da entrega (a conta adulta ou o perfil) cria, entra, vê o jogo e encerra
 *   a sala; suporte, crachá e sessão sem o SID regular recebem 403 antes de qualquer leitura.
 * - Entrar: lugar e bilhete de upgrade numa ida só, mais o endereço público da borda para o socket.
 *   O bilhete fica com o host do navegador; o jogo nunca o vê.
 * - O jogo da sala e o fim passam pela borda com a identidade de quem pede.
 */

const PROJECT_ID = /^[A-Za-z0-9_-]{1,64}$/
const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{16,128}$/
const CreateInput = z.strictObject({
  origin: z.discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('saved-project'),
      projectId: z.string().regex(PROJECT_ID),
    }),
    // MP-27: a sala de um jogo publicado no Mural, na revisão ativa (o Worker prende a revisão).
    z.strictObject({ kind: z.literal('publication'), playId: z.uuid() }),
  ]),
})
const GenerationInput = z.strictObject({ generation: z.number().int().min(1).max(4294967295) })
/** O bilhete do Members, conferido aqui antes de assinar qualquer endereço. */
const TicketSchema = z.object({
  storageKey: z.string().min(1),
  revision: z.number().int().positive(),
  bytes: z.number().int().nonnegative(),
  summary: z.object({
    itemId: z.string(),
    tool: z.string(),
    formatVersion: z.number().int().optional(),
  }),
  studioSealReceipt: StudioSealedReceiptSchema.optional(),
  parts: z
    .array(
      z.object({
        storageKey: z.string().min(1),
        hash: z.string(),
        bytes: z.number(),
        protocol: z.literal('studio-sealed-v1'),
        nonce: z.string(),
        gzipSha256: z.string(),
      }),
    )
    .optional(),
  creationSource: z.string().optional(),
})

export interface MultiplayerRoutesDeps {
  session: { audience: 'kids' | 'adult'; getSession(): Promise<SessionUser | null> }
  gateway: Pick<GatewayModule, 'gatewayFetchHmac'> & {
    gatewayFetch(path: string, opts: CallOpts): Promise<GatewayResponse<unknown>>
    /** O JWT de quem pede e a prova HMAC do BFF no mesmo corpo. */
    gatewayFetchDual(path: string, opts: CallOpts): Promise<GatewayResponse<unknown>>
  }
  members: {
    getCreationDownload(
      tool: 'studio',
      itemId: string,
      studioReader?: string,
    ): Promise<GatewayResponse<unknown>>
    /** MP-45: o ambiente Python do jogo da sala (o contexto `multiplayer-room`). */
    authorizeMultiplayerRoomRuntime: Parameters<
      typeof authorizeMultiplayerRoomPython
    >[0]['members']['authorizeMultiplayerRoomRuntime']
  }
  presignGet: typeof r2PresignGetUgc
  /** O endereço público da borda (`MULTIPLAYER_SOCKET_URL`); vazio, a sala online não abre. */
  socketUrl(): string | undefined
  /**
   * MP-50: o compilador do jogo Pro da sala (o studio-runtime da configuração do app). Por padrão,
   * `STUDIO_PRO_RUNTIME_URL`, `STUDIO_PRO_RUNTIME_TOKEN` e a origem pública `APP_PUBLIC_URL`.
   */
  buildRoomProGame?: RoomProGameBuilder
}

type RoomContext = { params: Promise<{ roomId: string }> }
type DecisionContext = {
  params: Promise<{ roomId: string; requestId: string; decision: string }>
}
type RequestContext = { params: Promise<{ requestId: string }> }
type KickContext = { params: Promise<{ roomId: string; profileId: string }> }
type GuardianDecisionContext = { params: Promise<{ requestId: string; decision: string }> }
type LinkContext = { params: Promise<{ linkId: string }> }
type GuestContext = { params: Promise<{ guestId: string }> }
/** Convites (5.3a): o código só segue para a borda, nunca é guardado aqui. */
const CodeInput = z.strictObject({ code: z.string().regex(/^[A-Za-z0-9_-]{43}$/) })
/** Os verbos da tela em português viram os da borda; outro valor não decide nada. */
const VERDICT = { aprovar: 'approve', recusar: 'deny' } as const

/** A cópia pronta para a borda: o pedido de origem e o que prende a chave de idempotência. */
type SavedCopy = { origin: SavedProjectRoomRequest; revision: number; nonce: string }
/** O ator da entrega da sessão: só quem fala por si (a conta adulta ou o perfil) abre sala. */
type DeliveryActor = NonNullable<ReturnType<typeof learningDeliveryActor>>
/**
 * A leitura canônica que não deu cópia. `settled`: o Members disse onde o projeto NÃO está (fora do
 * canônico ou ausente nele); sem isso, a fonte é incerta. `retryAfter`: só na pausa da virada.
 */
type CanonicalRefusal = {
  status: number
  code: string
  message?: string
  retryAfter?: string
  settled: 'not-canonical' | 'not-found' | null
}
/**
 * As recusas do canônico que falam da pessoa ou da cópia, não do serviço: seguem com o status e o
 * código do Members, como a baixa V1 repassa as dela (`passthrough`). A sessão que caiu (401), o
 * limite de pedidos (429), o acesso negado ou o perfil removido (403/410) e a cópia que este leitor
 * não abre (409) não são "fora do ar": um 503 convidaria a tentar de novo à toa.
 */
const CANONICAL_REFUSALS_AS_GIVEN: ReadonlySet<string> = new Set([
  'UNAUTHORIZED',
  'FORBIDDEN',
  'ACCESS_DENIED',
  'LEARNER_PROFILE_REMOVED',
  'TOO_MANY_REQUESTS',
  'STUDIO_STORAGE_PROTOCOL_REQUIRED',
])

/** O pedido do navegador é pequeno (o projeto ou a geração); nada passa deste teto. */
const MAX_BODY_BYTES = 4096

/**
 * Lê o corpo em pedaços e para no teto, sem ler o resto: corpo declarado ou lido acima de 4 KiB é
 * recusado.
 */
async function readJson(request: Request): Promise<unknown> {
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')) return null
  if (Number(request.headers.get('content-length') ?? '0') > MAX_BODY_BYTES) return null
  const reader = request.body?.getReader()
  if (!reader) return null
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined)
        return null
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    return null
  }
}

/**
 * A chave da criação na borda: a do pedido do navegador presa à cópia que o Members indicou
 * (revisão e selo). Repetir o mesmo pedido sobre a mesma cópia (a resposta perdida num 504)
 * devolve a sala já criada; outra cópia é outro pedido, sem colidir com a chave antiga.
 */
async function creationKey(clientKey: string, revision: number, nonce: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(
      JSON.stringify(['multiplayer-room-create', clientKey, revision, nonce]),
    ),
  )
  return `sala-${Buffer.from(digest).toString('base64url')}`
}

/**
 * MP-27: a referência da sala no runtime (o pin da revisão). Presa à chave do pedido do navegador e
 * à revisão: repetir o mesmo pedido prende o mesmo pin (idempotente no Worker); outra revisão é
 * outra sala. Formato UUID (o contrato do pin), versão 4 e variante RFC.
 */
async function publicationRoomKey(clientKey: string, playId: string, revision: string) {
  const digest = new Uint8Array(
    await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(
        JSON.stringify(['multiplayer-publication-room', clientKey, playId, revision]),
      ),
    ),
  )
  digest[6] = ((digest[6] ?? 0) & 0x0f) | 0x40
  digest[8] = ((digest[8] ?? 0) & 0x3f) | 0x80
  const hex = Buffer.from(digest.subarray(0, 16)).toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

export function createMultiplayerRoutes(deps: MultiplayerRoutesDeps) {
  const unreadable: CanonicalRefusal = {
    status: 409,
    code: 'SAVED_PROJECT_UNREADABLE',
    message: 'Salve o projeto de novo e tente outra vez.',
    settled: null,
  }
  const unavailable: CanonicalRefusal = { status: 503, code: 'SERVICE_UNAVAILABLE', settled: null }

  /**
   * A revisão selada de agora no armazenamento canônico (Virada), do sujeito da sessão: a mesma
   * leitura do editor (`/api/criacoes/livres/studio/:id/baixar`), com o recibo da leitura da
   * ferramenta, as chaves do sujeito atestado e o recibo selado conferidos antes de assinar. O
   * Members só responde em `canonical`; fora dele recusa, e nada abre por aqui.
   */
  async function canonicalCopy(
    user: SessionUser,
    actor: DeliveryActor,
    projectId: string,
    signal: AbortSignal,
  ): Promise<SavedCopy | CanonicalRefusal> {
    const expected: {
      tool: 'studio'
      itemId: string
      catalogAudience: 'kids' | 'adult'
      studioReader: typeof STUDIO_SEALED_STORAGE_READER
    } = {
      tool: 'studio',
      itemId: projectId,
      catalogAudience: actor.kind === 'learner_profile' ? 'kids' : 'adult',
      studioReader: STUDIO_SEALED_STORAGE_READER,
    }
    try {
      const downloaded = await createNativeFreeCreationsClient(deps.gateway, user, {
        signal,
      }).download(expected)
      const ticket = downloaded.value
      const signed = await signNativeCreationDownload({
        ...downloaded.privateRead(),
        expected,
        presignGet: deps.presignGet,
      })
      const receipt = signed.studioSealReceipt
      if (!receipt || !ticket.studioSealReceipt)
        return {
          status: 409,
          code: 'SAVED_PROJECT_UNSEALED',
          message:
            'Este projeto ainda está no formato antigo da nuvem. Salve de novo para abrir a sala.',
          settled: null,
        }
      const parts: SavedProjectRoomRequest['parts'] = []
      for (const [index, part] of ticket.parts.entries()) {
        const url = signed.parts[index]?.url
        // A cópia selada só tem partes seladas (o assinador já recusa a mistura).
        if (!('protocol' in part) || !url || signed.parts[index]?.hash !== part.hash)
          return unreadable
        parts.push({
          ref: {
            protocol: part.protocol,
            hash: part.hash,
            bytes: part.bytes,
            nonce: part.nonce,
            gzipSha256: part.gzipSha256,
          },
          storageKey: part.storageKey,
          url,
        })
      }
      return {
        origin: {
          kind: 'saved-project',
          projectId,
          revision: ticket.revision,
          // O espaço do sujeito atestado (o perfil no Kids, a conta adulta), não o do app.
          audience: expected.catalogAudience,
          receipt,
          source: { storageKey: ticket.storageKey, url: signed.downloadUrl },
          parts,
        },
        revision: ticket.revision,
        nonce: receipt.nonce,
      }
    } catch (error) {
      if (error instanceof NativeFreeClientError) {
        if (error.code === 'CREATION_NOT_FOUND')
          return { status: 404, code: 'NOT_FOUND', settled: 'not-found' }
        // Fora do canônico: o V1 serve, e nada abre por aqui.
        if (error.code === 'CREATION_REOPEN_REQUIRED')
          return { ...unavailable, settled: 'not-canonical' }
        // A pausa da virada não diz onde o projeto está (ele pode existir só na conta nova): falha
        // fechada temporária, com o código e o `retry-after` da virada, nunca o 404 do V1.
        if (error.code === 'CREATION_SOURCE_MIGRATING')
          return {
            status: 503,
            code: error.code,
            ...(error.details?.retryAfter ? { retryAfter: error.details.retryAfter } : {}),
            settled: null,
          }
        if (CANONICAL_REFUSALS_AS_GIVEN.has(error.code))
          return { status: error.status, code: error.code, settled: null }
        return unavailable
      }
      // A cópia que o Members indicou não confere (chaves de outro sujeito ou recibo ilegível).
      if (
        error instanceof NativeCreationReferenceError ||
        error instanceof StudioStorageDownloadError
      )
        return unreadable
      // A leitura expirou, o pedido foi cancelado ou a resposta saiu do contrato: fecha.
      return unavailable
    }
  }
  const refusal = (refused: CanonicalRefusal) =>
    json(
      { error: { code: refused.code, ...(refused.message ? { message: refused.message } : {}) } },
      refused.status,
      refused.retryAfter ? { 'retry-after': refused.retryAfter } : {},
    )

  /** A cópia selada V1 (Etapa 6.4), só quando o Members diz, explicitamente, que ela é a última. */
  async function legacyCopy(
    user: SessionUser,
    projectId: string,
    data: z.infer<typeof TicketSchema>,
  ): Promise<SavedCopy | NextResponse> {
    // Falha fechada: só a cópia V1 que o Members diz, explicitamente, ser a última (`legacy`, ou
    // `migrating` na pausa da virada). Sem a fonte (a leitura do modo falhou), nada abre: a
    // cópia V1 pode estar congelada atrás da conta nova.
    if (data.creationSource !== 'legacy' && data.creationSource !== 'migrating')
      return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
    if (data.summary.tool !== 'studio' || data.summary.itemId !== projectId)
      return conflict('SAVED_PROJECT_UNREADABLE', 'Salve o projeto de novo e tente outra vez.')
    let signed: Awaited<ReturnType<typeof signCreationDownload>>
    try {
      // A mesma conferência da descida da nuvem: recibo selado, chaves da cópia de quem pede.
      const view: CreationDownloadTicketView = {
        storageKey: data.storageKey,
        revision: data.revision,
        bytes: data.bytes,
        // Só o que a conferência lê (ferramenta, projeto e formato); o resto não sai daqui.
        summary: {
          tool: 'studio',
          itemId: data.summary.itemId,
          name: '',
          kind: '',
          itemUpdatedAt: '',
          revision: data.revision,
          bytes: data.bytes,
          thumb: null,
          syncedAt: '',
          ...(data.summary.formatVersion === undefined
            ? {}
            : { formatVersion: data.summary.formatVersion }),
        },
        parts: data.parts ?? [],
        ...(data.studioSealReceipt ? { studioSealReceipt: data.studioSealReceipt } : {}),
      }
      signed = await signCreationDownload(deps.presignGet, view, {
        reader: STUDIO_SEALED_STORAGE_READER,
        locator: { userId: user.id, audience: deps.session.audience, itemId: projectId },
      })
    } catch (error) {
      if (!(error instanceof StudioStorageDownloadError)) throw error
      return conflict('SAVED_PROJECT_UNREADABLE', 'Salve o projeto de novo e tente outra vez.')
    }
    if (!signed.studioSealReceipt)
      return conflict(
        'SAVED_PROJECT_UNSEALED',
        'Este projeto ainda está no formato antigo da nuvem. Salve de novo para abrir a sala.',
      )
    const parts = data.parts ?? []
    return {
      origin: {
        kind: 'saved-project',
        projectId,
        revision: data.revision,
        audience: deps.session.audience,
        receipt: signed.studioSealReceipt,
        source: { storageKey: data.storageKey, url: signed.downloadUrl },
        parts: parts.map((part, index) => ({
          ref: {
            protocol: part.protocol,
            hash: part.hash,
            bytes: part.bytes,
            nonce: part.nonce,
            gzipSha256: part.gzipSha256,
          },
          storageKey: part.storageKey,
          url: signed.parts[index]?.url ?? '',
        })),
      },
      revision: data.revision,
      nonce: signed.studioSealReceipt.nonce,
    }
  }

  /**
   * O ponto único de decisão de toda rota da sala: só a sessão que fala por si (a conta adulta ou o
   * perfil) segue; quem pode abrir ou jogar é a regra do serviço (a trava da equipe saiu em 22/12). Suporte (mesmo em modo de escrita,
   * que a borda deixa passar), crachá e sessão sem o SID regular recebem 403 antes de qualquer
   * leitura: nem a cópia de ninguém, nem o corpo, nem a borda.
   */
  async function deliverySession(): Promise<
    { user: SessionUser; actor: DeliveryActor } | Response
  > {
    const user = await deps.session.getSession()
    if (!user) return json({ error: { code: 'UNAUTHORIZED' } }, 401)
    const actor = learningDeliveryActor(user)
    if (!actor) return json({ error: { code: 'FORBIDDEN' } }, 403)
    return { user, actor }
  }
  /**
   * MP-27: a sala de um jogo publicado. A revisão é a ativa do serviço de versões; o Worker a prende
   * à sala e devolve as capacidades (fonte por 10 min e o lease). O serviço lê a fonte sozinho e
   * confere o hash. MP-45 (28/12/2026): quem pede pode ser o autor ou outra pessoa do mesmo
   * público; o serviço de salas confere no Members que o post está VISÍVEL no Mural (nunca a cópia
   * privada de alguém) e decide pelo direito de hospedar de quem pede. O recibo de propriedade só
   * confirma que a publicação existe neste público (sem ele, nada é preso no Worker).
   */
  async function publicationRoom(playId: string, clientKey: string, signal: AbortSignal) {
    const audience = deps.session.audience
    try {
      const owner = await readStudioPublicationOwner(audience, playId)
      if (!owner) return json({ error: { code: 'OWNERSHIP_UNRESOLVED' } }, 403)
      const current = await callStudioPublication({ operation: 'resolve-metadata', playId }, signal)
      if (!isStudioPublication(current) || current.disabled)
        return json({ error: { code: 'NOT_FOUND' } }, 404)
      const revision = current.activeRevision
      const roomId = await publicationRoomKey(clientKey, playId, revision)
      const pinned = await pinStudioPublicationRoom(
        {
          operation: 'room-pin',
          playId,
          revision,
          roomId,
          generation: 1,
          rightsEpoch: 0,
        },
        signal,
      )
      const origin: PublicationRoomRequest = {
        kind: 'publication',
        publicationId: playId,
        revision,
        audience,
        pin: {
          roomId,
          sourceHash: pinned.sourceHash,
          sourceUrl: pinned.source.url,
          leaseUrl: pinned.lease.url,
          leaseUntil: pinned.leaseUntil,
        },
      }
      return passthrough(
        await deps.gateway.gatewayFetchDual('/multiplayer/v1/rooms', {
          method: 'POST',
          body: { origin },
          headers: { 'idempotency-key': `pub-${roomId}` },
        }),
      )
    } catch (error) {
      // Os códigos que o painel já sabe dizer: o jogo que sumiu é 404; a publicação que mudou no
      // meio (409) ou o serviço fora pedem para tentar de novo (a nova tentativa lê a ativa).
      if (error instanceof StudioPublicationError && error.status === 404)
        return json({ error: { code: 'NOT_FOUND' } }, 404)
      return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
    }
  }
  const { guardianSession, guardianAdmissions, guardianTrustedLinks } = createGuardianAccess(deps)
  async function roomOf(context: RoomContext): Promise<string | null> {
    const { roomId } = await context.params
    const parsed = RoomId.safeParse(roomId)
    return parsed.success ? parsed.data.toLowerCase() : null
  }
  const room = (roomId: string, action: string) =>
    `/multiplayer/v1/rooms/${encodeURIComponent(roomId)}/${action}`
  return {
    rooms: {
      async POST(request: Request) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const { user, actor } = session
        const parsed = CreateInput.safeParse(await readJson(request))
        const idempotencyKey = request.headers.get('idempotency-key') ?? ''
        if (!parsed.success || !IDEMPOTENCY_KEY.test(idempotencyKey)) return invalid()
        if (parsed.data.origin.kind === 'publication')
          return publicationRoom(parsed.data.origin.playId, idempotencyKey, request.signal)
        const { projectId } = parsed.data.origin
        const answer = await deps.members.getCreationDownload(
          'studio',
          projectId,
          STUDIO_SEALED_STORAGE_READER,
        )
        let copy: SavedCopy
        if (answer.status === 404) {
          // O V1 não tem o projeto: ele pode existir só na conta nova (criado depois da virada).
          // Fora do canônico ou ausente nele, vale o 404 do V1.
          const canonical = await canonicalCopy(user, actor, projectId, request.signal)
          if (!('origin' in canonical))
            return canonical.settled ? passthrough(answer) : refusal(canonical)
          copy = canonical
        } else {
          if (answer.status !== 200) return passthrough(answer)
          const ticket = TicketSchema.safeParse(answer.body)
          if (!ticket.success) return json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
          if (ticket.data.creationSource === 'canonical_subject') {
            // A cópia V1 está congelada atrás da conta nova: só a revisão canônica de agora serve.
            // Se o canônico recusa por estar fora dele (a virada voltou atrás no meio), a fonte é
            // incerta: 503, nunca a cópia V1.
            const canonical = await canonicalCopy(user, actor, projectId, request.signal)
            if (!('origin' in canonical)) return refusal(canonical)
            copy = canonical
          } else {
            const legacy = await legacyCopy(user, projectId, ticket.data)
            if (legacy instanceof NextResponse) return legacy
            copy = legacy
          }
        }
        return passthrough(
          await deps.gateway.gatewayFetchDual('/multiplayer/v1/rooms', {
            method: 'POST',
            body: { origin: copy.origin },
            headers: {
              'idempotency-key': await creationKey(idempotencyKey, copy.revision, copy.nonce),
            },
          }),
        )
      },
    },
    admission: {
      async POST(request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        const parsed = GenerationInput.safeParse(await readJson(request))
        if (!roomId || !parsed.success) return invalid()
        const socketUrl = deps.socketUrl()
        if (!socketUrl) return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
        const { generation } = parsed.data
        const seat = await deps.gateway.gatewayFetch(room(roomId, 'seats'), {
          method: 'POST',
          body: { generation },
        })
        if (seat.status !== 201) return passthrough(seat)
        const reservationId = z
          .object({
            seat: z.object({
              reservationId: z.string(),
              // Depois de uma retomada (6.6), quem tem lugar segue na geração nova da sala.
              generation: z.number().int().min(1).max(4294967295).optional(),
            }),
          })
          .safeParse(seat.body)
        if (!reservationId.success) return json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
        const current = reservationId.data.seat.generation ?? generation
        const connected = await deps.gateway.gatewayFetch(room(roomId, 'connect'), {
          method: 'POST',
          body: { generation: current, reservationId: reservationId.data.seat.reservationId },
        })
        if (connected.status !== 201) return passthrough(connected)
        const admission = z
          .object({ seat: z.record(z.string(), z.unknown()), upgradeTicket: z.string() })
          .safeParse(connected.body)
        if (!admission.success) return json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
        return json({ ...admission.data, socketUrl, generation: current }, 201)
      },
    },
    artifact: {
      async GET(_request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        if (!roomId) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(room(roomId, 'artifact'), { method: 'GET' }),
        )
      },
    },
    /** Convites e pedidos de entrada (Etapa 5.3a). */
    invitation: {
      async POST(_request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        if (!roomId) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(room(roomId, 'invitations'), {
            method: 'POST',
            body: {},
          }),
        )
      },
    },
    pendingAdmissions: {
      async GET(_request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        if (!roomId) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(room(roomId, 'admissions'), { method: 'GET' }),
        )
      },
    },
    /** Quem está na sala ("Na sala" de quem hospeda), com o perfil para tirar da sala. */
    roomParticipants: {
      async GET(_request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        if (!roomId) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(room(roomId, 'participants'), { method: 'GET' }),
        )
      },
    },
    decideAdmission: {
      async POST(_request: Request, context: DecisionContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const { roomId, requestId, decision } = await context.params
        const target = RoomId.safeParse(roomId)
        const asked = RoomId.safeParse(requestId)
        const verdict = Object.hasOwn(VERDICT, decision)
          ? VERDICT[decision as keyof typeof VERDICT]
          : null
        if (!target.success || !asked.success || !verdict) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(
            `/multiplayer/v1/rooms/${target.data.toLowerCase()}/admissions/${asked.data.toLowerCase()}/${verdict}`,
            { method: 'POST', body: {} },
          ),
        )
      },
    },
    resolveInvitation: {
      async POST(request: Request) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const parsed = CodeInput.safeParse(await readJson(request))
        if (!parsed.success) return json({ error: { code: 'INVITE_INVALID' } }, 404)
        return passthrough(
          await deps.gateway.gatewayFetch('/multiplayer/v1/invitations/resolve', {
            method: 'POST',
            body: parsed.data,
          }),
        )
      },
    },
    requestAdmission: {
      async POST(request: Request) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const parsed = CodeInput.safeParse(await readJson(request))
        if (!parsed.success) return json({ error: { code: 'INVITE_INVALID' } }, 404)
        return passthrough(
          await deps.gateway.gatewayFetch('/multiplayer/v1/invitations/request', {
            method: 'POST',
            body: parsed.data,
          }),
        )
      },
    },
    reportRoom: {
      async POST(request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        const parsed = RoomReportSchema.safeParse(await readJson(request))
        if (!roomId || !parsed.success) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(room(roomId, 'reports'), {
            method: 'POST',
            body: parsed.data,
          }),
        )
      },
    },
    kickParticipant: {
      async POST(_request: Request, context: KickContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const { roomId, profileId } = await context.params
        const target = RoomId.safeParse(roomId)
        const person = RoomId.safeParse(profileId)
        if (!target.success || !person.success) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(
            `/multiplayer/v1/rooms/${target.data.toLowerCase()}/participants/${person.data.toLowerCase()}/kick`,
            { method: 'POST', body: {} },
          ),
        )
      },
    },
    admissionStatus: {
      async GET(_request: Request, context: RequestContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const { requestId } = await context.params
        const parsed = RoomId.safeParse(requestId)
        if (!parsed.success) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(
            `/multiplayer/v1/admissions/${parsed.data.toLowerCase()}`,
            { method: 'GET' },
          ),
        )
      },
    },
    /**
     * Quem pediu cancela o próprio pedido que ainda espera (MP-45, "Cancelar o pedido"). Sem corpo:
     * a identidade é a da sessão, e o serviço confere que o pedido é de quem cancela.
     */
    cancelAdmission: {
      async POST(_request: Request, context: RequestContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const { requestId } = await context.params
        const parsed = RoomId.safeParse(requestId)
        if (!parsed.success) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(
            `/multiplayer/v1/admissions/${parsed.data.toLowerCase()}/cancel`,
            { method: 'POST', body: {} },
          ),
        )
      },
    },
    /**
     * Os lugares da sala para quem tem lugar nela (MP-45): o número, o rótulo, quem abriu e você.
     * Quem é de fora da família da sala só recebe apelidos (o serviço decide).
     */
    /**
     * MP-45: o ambiente Python do jogo da sala, na página de quem entra. O jogo é lido pela borda
     * com a sessão de quem pede (só quem tem lugar o recebe), na geração que a página conhece; o
     * Members autoriza só rodar e pausar, por 30 s, e o BFF confere a decisão inteira.
     */
    roomPython: {
      async POST(request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        const parsed = GenerationInput.safeParse(await readJson(request))
        if (!roomId || !parsed.success) return invalid()
        try {
          return json(
            await authorizeMultiplayerRoomPython({
              roomId,
              generation: parsed.data.generation,
              readArtifact: () =>
                deps.gateway.gatewayFetch(room(roomId, 'artifact'), { method: 'GET' }),
              members: deps.members,
              signal: request.signal,
            }),
            200,
          )
        } catch (error) {
          if (error instanceof MultiplayerRoomPythonError)
            return json({ error: { code: error.code } }, error.status)
          return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
        }
      },
    },
    /**
     * MP-50: o jogo Pro da sala, na página de quem joga. O jogo é lido pela borda com a sessão de
     * quem pede (só quem tem lugar o recebe), na geração que a página conhece; o BFF monta a
     * projeção das cópias (nunca a do navegador) e a compila no studio-runtime.
     */
    roomProGame: {
      async POST(request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        const parsed = GenerationInput.safeParse(await readJson(request))
        if (!roomId || !parsed.success) return invalid()
        const build = deps.buildRoomProGame ?? configuredRoomProGame
        const signal = AbortSignal.any([request.signal, AbortSignal.timeout(55_000)])
        try {
          return json(
            await buildMultiplayerRoomProGame({
              roomId,
              generation: parsed.data.generation,
              readArtifact: () =>
                deps.gateway.gatewayFetch(room(roomId, 'artifact'), { method: 'GET' }),
              build: async (project, templateId) =>
                build({
                  project,
                  templateId,
                  executionId: await opaqueStudioRuntimeExecutionId(
                    'publication',
                    'multiplayer-room-pro',
                    roomId,
                    String(parsed.data.generation),
                  ),
                  signal,
                }),
              signal,
            }),
            200,
          )
        } catch (error) {
          if (error instanceof MultiplayerRoomProError)
            return json({ error: { code: error.code } }, error.status)
          if (error instanceof StudioProRuntimeInputError)
            return json({ error: { code: 'PRO_BUILD_REFUSED', message: error.message } }, 422)
          if (error instanceof StudioProRuntimeUpstreamError)
            return json({ error: { code: 'PRO_BUILD_FAILED', message: error.message } }, 502)
          return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
        }
      },
    },
    roster: {
      async GET(_request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        if (!roomId) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(room(roomId, 'roster'), { method: 'GET' }),
        )
      },
    },
    /**
     * MP-63: como a sala acabou, para a tela de fim de quem teve lugar nela (a equipe encerrou, o
     * responsável encerrou, a sala parou de funcionar…). Só o desfecho; o serviço decide.
     */
    outcome: {
      async GET(_request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        if (!roomId) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(room(roomId, 'outcome'), { method: 'GET' }),
        )
      },
    },
    guardianAdmissions,
    guardianTrustedLinks,
    /**
     * O responsável aprova (`{trust: true}` marca quem convidou como criança amiga) ou recusa o
     * pedido da criança. O corpo só leva o "confiar": nada de identidade.
     */
    guardianDecideAdmission: {
      async POST(request: Request, context: GuardianDecisionContext) {
        const { requestId, decision } = await context.params
        const asked = RoomId.safeParse(requestId)
        const verdict = Object.hasOwn(VERDICT, decision)
          ? VERDICT[decision as keyof typeof VERDICT]
          : null
        if (!asked.success || !verdict) return invalid()
        const session = await guardianSession(request)
        if (session !== true) return session
        const body = GuardianAdmissionDecisionSchema.safeParse(await readJson(request))
        if (!body.success) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(
            `/multiplayer/v1/guardian/admissions/${asked.data.toLowerCase()}/${verdict}`,
            { method: 'POST', body: body.data },
          ),
        )
      },
    },
    /** Desfaz um vínculo de confiança: vale na hora, e quem entrou por ele sai da sala. */
    guardianRevokeTrustedLink: {
      async POST(request: Request, context: LinkContext) {
        const link = RoomId.safeParse((await context.params).linkId)
        if (!link.success) return invalid()
        const session = await guardianSession(request)
        if (session !== true) return session
        return passthrough(
          await deps.gateway.gatewayFetch(
            `/multiplayer/v1/guardian/trusted-links/${link.data.toLowerCase()}/revoke`,
            { method: 'POST', body: {} },
          ),
        )
      },
    },
    /**
     * Os convidados gratuitos do responsável (5.4, purpose `sponsored-play`, no Auth): listar e
     * criar (só as partes do apelido no corpo: bicho, cor e número). A mesma conferência de sessão
     * da 5.3b; o Auth confere de novo a sessão regular própria e a conta adulta.
     */
    guests: {
      async GET() {
        const session = await guardianSession()
        if (session !== true) return session
        return passthrough(
          await deps.gateway.gatewayFetch(SPONSORED_GUESTS_PATH, { method: 'GET' }),
        )
      },
      async POST(request: Request) {
        const session = await guardianSession(request)
        if (session !== true) return session
        const body = CreateSponsoredGuestSchema.safeParse(await readJson(request))
        if (!body.success) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(SPONSORED_GUESTS_PATH, {
            method: 'POST',
            body: body.data,
          }),
        )
      },
    },
    /** Apaga o convidado: o Auth revoga os códigos e as sessões e a sala o tira na reconferência. */
    guest: {
      async DELETE(request: Request, context: GuestContext) {
        const guest = RoomId.safeParse((await context.params).guestId)
        if (!guest.success) return invalid()
        const session = await guardianSession(request)
        if (session !== true) return session
        return passthrough(
          await deps.gateway.gatewayFetch(`${SPONSORED_GUESTS_PATH}/${guest.data.toLowerCase()}`, {
            method: 'DELETE',
          }),
        )
      },
    },
    /**
     * Gera o código de entrada do convidado (vale 24 h, gerar outro cancela o anterior). O código
     * só passa por aqui na resposta, uma vez; nada é guardado no BFF.
     */
    guestCode: {
      async POST(request: Request, context: GuestContext) {
        const guest = RoomId.safeParse((await context.params).guestId)
        if (!guest.success) return invalid()
        const session = await guardianSession(request)
        if (session !== true) return session
        return passthrough(
          await deps.gateway.gatewayFetch(
            `${SPONSORED_GUESTS_PATH}/${guest.data.toLowerCase()}/code`,
            { method: 'POST', body: {} },
          ),
        )
      },
    },
    close: {
      async POST(request: Request, context: RoomContext) {
        const session = await deliverySession()
        if (session instanceof Response) return session
        const roomId = await roomOf(context)
        const parsed = GenerationInput.safeParse(await readJson(request))
        if (!roomId || !parsed.success) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(room(roomId, 'close'), {
            method: 'POST',
            body: parsed.data,
          }),
        )
      },
    },
  }
}
