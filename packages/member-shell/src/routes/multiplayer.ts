import 'server-only'
import {
  STUDIO_SEALED_STORAGE_READER,
  StudioSealedReceiptSchema,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { SavedProjectRoomRequest } from '@sistemazero/multiplayer-client/room-protocol'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isPrivilegedRole } from '../lib/studio-tier'
import type { CreationDownloadTicketView, SessionUser } from '../lib/types'
import { StudioStorageDownloadError, signCreationDownload } from '../server/creation-download'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { r2PresignGetUgc } from '../server/r2'

/**
 * O BFF da sala online do laboratório da equipe (Etapa 6.4, MP-21). Só a equipe (o mesmo papel do
 * laboratório do editor); quem não é vê 404, sem chamar a borda. A regra de quem joga continua só
 * na `HostingPolicy` do serviço; a borda também só deixa a equipe passar.
 *
 * - Criar: o navegador escolhe só o projeto. O BFF pede ao Members o bilhete da cópia selada de
 *   QUEM PEDE ("Guardado na sua conta"), confere as chaves e o recibo, assina os endereços e
 *   manda tudo à borda com a prova HMAC do BFF junto do JWT. As regras nunca passam por aqui: o
 *   serviço lê a cópia, confere os hashes e compila.
 * - Entrar: lugar e bilhete de upgrade numa ida só, mais o endereço público da borda para o socket.
 *   O bilhete fica com o host do navegador; o jogo nunca o vê.
 * - O jogo da sala e o fim passam pela borda com a identidade de quem pede.
 */

const PROJECT_ID = /^[A-Za-z0-9_-]{1,64}$/
const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{16,128}$/
const CreateInput = z.strictObject({
  origin: z.strictObject({
    kind: z.literal('saved-project'),
    projectId: z.string().regex(PROJECT_ID),
  }),
})
const GenerationInput = z.strictObject({ generation: z.number().int().min(1).max(4294967295) })
const RoomId = z.uuid()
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
  gateway: {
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
  }
  presignGet: typeof r2PresignGetUgc
  /** O endereço público da borda (`MULTIPLAYER_SOCKET_URL`); vazio, a sala online não abre. */
  socketUrl(): string | undefined
}

type RoomContext = { params: Promise<{ roomId: string }> }

const json = (body: unknown, status: number) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
const notFound = () => json({ error: { code: 'NOT_FOUND' } }, 404)
const invalid = () => json({ error: { code: 'INVALID_INPUT' } }, 400)
const conflict = (code: string, message: string) => json({ error: { code, message } }, 409)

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

export function createMultiplayerRoutes(deps: MultiplayerRoutesDeps) {
  async function team(): Promise<SessionUser | null> {
    const user = await deps.session.getSession()
    return user && isPrivilegedRole(user.role) ? user : null
  }
  async function roomOf(context: RoomContext): Promise<string | null> {
    const { roomId } = await context.params
    const parsed = RoomId.safeParse(roomId)
    return parsed.success ? parsed.data.toLowerCase() : null
  }
  const room = (roomId: string, action: string) =>
    `/multiplayer/v1/rooms/${encodeURIComponent(roomId)}/${action}`
  const passthrough = (response: GatewayResponse<unknown>) =>
    json(response.body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, response.status)

  return {
    rooms: {
      async POST(request: Request) {
        const user = await team()
        if (!user) return notFound()
        const parsed = CreateInput.safeParse(await readJson(request))
        const idempotencyKey = request.headers.get('idempotency-key') ?? ''
        if (!parsed.success || !IDEMPOTENCY_KEY.test(idempotencyKey)) return invalid()
        const { projectId } = parsed.data.origin
        const answer = await deps.members.getCreationDownload(
          'studio',
          projectId,
          STUDIO_SEALED_STORAGE_READER,
        )
        if (answer.status !== 200) return passthrough(answer)
        const ticket = TicketSchema.safeParse(answer.body)
        if (!ticket.success) return json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
        if (ticket.data.creationSource === 'canonical_subject')
          return conflict(
            'SAVED_PROJECT_SOURCE_PENDING',
            'Este projeto está guardado na conta nova; a sala online dele ainda não abre.',
          )
        // Falha fechada: só a cópia V1 que o Members diz, explicitamente, ser a última (`legacy`, ou
        // `migrating` na pausa da virada). Sem a fonte (a leitura do modo falhou), nada abre: a
        // cópia V1 pode estar congelada atrás da conta nova.
        if (ticket.data.creationSource !== 'legacy' && ticket.data.creationSource !== 'migrating')
          return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
        if (ticket.data.summary.tool !== 'studio' || ticket.data.summary.itemId !== projectId)
          return conflict('SAVED_PROJECT_UNREADABLE', 'Salve o projeto de novo e tente outra vez.')
        let signed: Awaited<ReturnType<typeof signCreationDownload>>
        try {
          // A mesma conferência da descida da nuvem: recibo selado, chaves da cópia de quem pede.
          const { data } = ticket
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
        const parts = ticket.data.parts ?? []
        const origin: SavedProjectRoomRequest = {
          kind: 'saved-project',
          projectId,
          revision: ticket.data.revision,
          audience: deps.session.audience,
          receipt: signed.studioSealReceipt,
          source: { storageKey: ticket.data.storageKey, url: signed.downloadUrl },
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
        }
        return passthrough(
          await deps.gateway.gatewayFetchDual('/multiplayer/v1/rooms', {
            method: 'POST',
            body: { origin },
            headers: {
              'idempotency-key': await creationKey(
                idempotencyKey,
                ticket.data.revision,
                signed.studioSealReceipt.nonce,
              ),
            },
          }),
        )
      },
    },
    admission: {
      async POST(request: Request, context: RoomContext) {
        if (!(await team())) return notFound()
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
          .object({ seat: z.object({ reservationId: z.string() }) })
          .safeParse(seat.body)
        if (!reservationId.success) return json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
        const connected = await deps.gateway.gatewayFetch(room(roomId, 'connect'), {
          method: 'POST',
          body: { generation, reservationId: reservationId.data.seat.reservationId },
        })
        if (connected.status !== 201) return passthrough(connected)
        const admission = z
          .object({ seat: z.record(z.string(), z.unknown()), upgradeTicket: z.string() })
          .safeParse(connected.body)
        if (!admission.success) return json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
        return json({ ...admission.data, socketUrl }, 201)
      },
    },
    artifact: {
      async GET(_request: Request, context: RoomContext) {
        if (!(await team())) return notFound()
        const roomId = await roomOf(context)
        if (!roomId) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(room(roomId, 'artifact'), { method: 'GET' }),
        )
      },
    },
    close: {
      async POST(request: Request, context: RoomContext) {
        if (!(await team())) return notFound()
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
