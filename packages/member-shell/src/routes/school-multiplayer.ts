import 'server-only'
import { RoomReportSchema } from '@sistemazero/core/multiplayer/invitation'
import {
  SchoolClassRoomsSchema,
  SchoolRoomOutcomeSchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { GatewayResponse } from '../server/gateway'
import type { SchoolTabletModule } from '../server/school-tablet'

const NO_STORE = { 'cache-control': 'private, no-store' }
const Id = z.uuid()
const GenerationInput = z.strictObject({ generation: z.number().int().min(1).max(4294967295) })
/** Os verbos da tela em português viram os da borda; outro valor não decide nada. */
const VERDICT = { aprovar: 'approve', recusar: 'deny' } as const

type RoomCtx = { params: Promise<{ roomId: string }> }
type RequestCtx = { params: Promise<{ requestId: string }> }
type DecisionCtx = { params: Promise<{ roomId: string; requestId: string; decision: string }> }
type KickCtx = { params: Promise<{ roomId: string; profileId: string }> }

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE })
}
const invalid = () => json({ error: { code: 'RULES_INVALID' } }, 422)
const incompatible = () => json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
const passthrough = (response: GatewayResponse<unknown>) =>
  json(response.body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, response.status)
async function readJson(request: Request): Promise<unknown> {
  return request.json().catch(() => null)
}
const room = (roomId: string, action: string) =>
  `/multiplayer/v1/rooms/${encodeURIComponent(roomId)}/${action}`

/**
 * Multiplayer na escola (23/12/2026): a sala de jogo da turma no tablet (`/api/escola/salas/*` no
 * Kids). Fala com a borda pela sessão do crachá (o Bearer do tablet), como o resto do tablet; a
 * escola é a da claim e quem é da turma decide o serviço de salas (pelo serviço das escolas).
 *
 * - Ler as salas da turma, pedir para entrar (sem convite), ver e cancelar o pedido, entrar (lugar e
 *   bilhete numa ida só), o jogo da sala, os lugares, denunciar, sair e, depois, como a sala acabou
 *   (a escola encerrou ou tirou). Quem abriu a sala: os pedidos, decidir, quem está e tirar.
 * - Abrir sala NÃO existe aqui: a origem da escola (o rascunho da aula) espera aprovação.
 * - As mutações exigem a prova da página (`x-sz-session` = a sessão do crachá de agora), como as
 *   outras rotas do tablet.
 */
export function createSchoolMultiplayerRoutes(deps: {
  tablet: SchoolTabletModule
  /** O endereço público da borda (`MULTIPLAYER_SOCKET_URL`); vazio, a sala online não abre. */
  socketUrl: () => string | undefined
}) {
  const { tablet } = deps

  /** A sessão do crachá de agora e a prova da página (mutação: obrigatória e igual). */
  async function guard(request: Request, write: boolean): Promise<Response | null> {
    const session = await tablet.readSession()
    if (!session) return json({ error: { code: 'SCHOOL_SESSION_REQUIRED' } }, 401)
    const proof = request.headers.get('x-sz-session')
    if ((proof && proof !== session.sessionId) || (write && proof !== session.sessionId))
      return json({ error: { code: 'SESSION_CHANGED' } }, 409)
    return null
  }
  async function roomOf(context: RoomCtx): Promise<string | null> {
    const parsed = Id.safeParse((await context.params).roomId)
    return parsed.success ? parsed.data.toLowerCase() : null
  }
  async function requestOf(context: RequestCtx): Promise<string | null> {
    const parsed = Id.safeParse((await context.params).requestId)
    return parsed.success ? parsed.data.toLowerCase() : null
  }

  return {
    schoolMultiplayer: {
      /** As salas abertas agora na turma (o cartão do Início e a página "Salas da turma"). */
      classRooms: {
        async GET(request: Request) {
          const denied = await guard(request, false)
          if (denied) return denied
          const response = await tablet.gatewayFetch('/multiplayer/v1/school/class-rooms', {
            method: 'GET',
          })
          if (response.status !== 200) return passthrough(response)
          const parsed = SchoolClassRoomsSchema.safeParse(response.body)
          return parsed.success ? json(parsed.data) : incompatible()
        },
      },
      /** Pedir para entrar na sala de um colega da turma (sem convite). */
      requestEntry: {
        async POST(request: Request, context: RoomCtx) {
          const denied = await guard(request, true)
          if (denied) return denied
          const roomId = await roomOf(context)
          if (!roomId) return invalid()
          return passthrough(
            await tablet.gatewayFetch(`/multiplayer/v1/school/rooms/${roomId}/requests`, {
              method: 'POST',
              body: {},
            }),
          )
        },
      },
      /** Como a sala acabou para o aluno: a escola encerrou a sala ou o tirou (nunca o motivo). */
      outcome: {
        async GET(request: Request, context: RoomCtx) {
          const denied = await guard(request, false)
          if (denied) return denied
          const roomId = await roomOf(context)
          if (!roomId) return invalid()
          const response = await tablet.gatewayFetch(
            `/multiplayer/v1/school/rooms/${roomId}/outcome`,
            { method: 'GET' },
          )
          if (response.status !== 200) return passthrough(response)
          const parsed = SchoolRoomOutcomeSchema.safeParse(response.body)
          return parsed.success ? json(parsed.data) : incompatible()
        },
      },
      admissionStatus: {
        async GET(request: Request, context: RequestCtx) {
          const denied = await guard(request, false)
          if (denied) return denied
          const requestId = await requestOf(context)
          if (!requestId) return invalid()
          return passthrough(
            await tablet.gatewayFetch(`/multiplayer/v1/admissions/${requestId}`, {
              method: 'GET',
            }),
          )
        },
      },
      cancelAdmission: {
        async POST(request: Request, context: RequestCtx) {
          const denied = await guard(request, true)
          if (denied) return denied
          const requestId = await requestOf(context)
          if (!requestId) return invalid()
          return passthrough(
            await tablet.gatewayFetch(`/multiplayer/v1/admissions/${requestId}/cancel`, {
              method: 'POST',
              body: {},
            }),
          )
        },
      },
      /** Lugar e bilhete de upgrade numa ida só, com o endereço público do socket. */
      admission: {
        async POST(request: Request, context: RoomCtx) {
          const denied = await guard(request, true)
          if (denied) return denied
          const roomId = await roomOf(context)
          const parsed = GenerationInput.safeParse(await readJson(request))
          if (!roomId || !parsed.success) return invalid()
          const socketUrl = deps.socketUrl()
          if (!socketUrl) return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
          const seat = await tablet.gatewayFetch(room(roomId, 'seats'), {
            method: 'POST',
            body: { generation: parsed.data.generation },
          })
          if (seat.status !== 201) return passthrough(seat)
          const reservation = z
            .object({
              seat: z.object({
                reservationId: z.string(),
                generation: z.number().int().min(1).max(4294967295).optional(),
              }),
            })
            .safeParse(seat.body)
          if (!reservation.success) return incompatible()
          const generation = reservation.data.seat.generation ?? parsed.data.generation
          const connected = await tablet.gatewayFetch(room(roomId, 'connect'), {
            method: 'POST',
            body: { generation, reservationId: reservation.data.seat.reservationId },
          })
          if (connected.status !== 201) return passthrough(connected)
          const admission = z
            .object({ seat: z.record(z.string(), z.unknown()), upgradeTicket: z.string() })
            .safeParse(connected.body)
          if (!admission.success) return incompatible()
          return json({ ...admission.data, socketUrl, generation }, 201)
        },
      },
      artifact: {
        async GET(request: Request, context: RoomCtx) {
          const denied = await guard(request, false)
          if (denied) return denied
          const roomId = await roomOf(context)
          if (!roomId) return invalid()
          return passthrough(await tablet.gatewayFetch(room(roomId, 'artifact'), { method: 'GET' }))
        },
      },
      roster: {
        async GET(request: Request, context: RoomCtx) {
          const denied = await guard(request, false)
          if (denied) return denied
          const roomId = await roomOf(context)
          if (!roomId) return invalid()
          return passthrough(await tablet.gatewayFetch(room(roomId, 'roster'), { method: 'GET' }))
        },
      },
      report: {
        async POST(request: Request, context: RoomCtx) {
          const denied = await guard(request, true)
          if (denied) return denied
          const roomId = await roomOf(context)
          const parsed = RoomReportSchema.safeParse(await readJson(request))
          if (!roomId || !parsed.success) return invalid()
          return passthrough(
            await tablet.gatewayFetch(room(roomId, 'reports'), {
              method: 'POST',
              body: parsed.data,
            }),
          )
        },
      },
      close: {
        async POST(request: Request, context: RoomCtx) {
          const denied = await guard(request, true)
          if (denied) return denied
          const roomId = await roomOf(context)
          const parsed = GenerationInput.safeParse(await readJson(request))
          if (!roomId || !parsed.success) return invalid()
          return passthrough(
            await tablet.gatewayFetch(room(roomId, 'close'), {
              method: 'POST',
              body: parsed.data,
            }),
          )
        },
      },
      /** Quem abriu a sala: os pedidos que esperam (o apelido do crachá de cada colega). */
      pendingAdmissions: {
        async GET(request: Request, context: RoomCtx) {
          const denied = await guard(request, false)
          if (denied) return denied
          const roomId = await roomOf(context)
          if (!roomId) return invalid()
          return passthrough(
            await tablet.gatewayFetch(room(roomId, 'admissions'), { method: 'GET' }),
          )
        },
      },
      roomParticipants: {
        async GET(request: Request, context: RoomCtx) {
          const denied = await guard(request, false)
          if (denied) return denied
          const roomId = await roomOf(context)
          if (!roomId) return invalid()
          return passthrough(
            await tablet.gatewayFetch(room(roomId, 'participants'), { method: 'GET' }),
          )
        },
      },
      decideAdmission: {
        async POST(request: Request, context: DecisionCtx) {
          const denied = await guard(request, true)
          if (denied) return denied
          const { roomId, requestId, decision } = await context.params
          const target = Id.safeParse(roomId)
          const asked = Id.safeParse(requestId)
          const verdict = Object.hasOwn(VERDICT, decision)
            ? VERDICT[decision as keyof typeof VERDICT]
            : null
          if (!target.success || !asked.success || !verdict) return invalid()
          return passthrough(
            await tablet.gatewayFetch(
              `/multiplayer/v1/rooms/${target.data.toLowerCase()}/admissions/${asked.data.toLowerCase()}/${verdict}`,
              { method: 'POST', body: {} },
            ),
          )
        },
      },
      kickParticipant: {
        async POST(request: Request, context: KickCtx) {
          const denied = await guard(request, true)
          if (denied) return denied
          const { roomId, profileId } = await context.params
          const target = Id.safeParse(roomId)
          const person = Id.safeParse(profileId)
          if (!target.success || !person.success) return invalid()
          return passthrough(
            await tablet.gatewayFetch(
              `/multiplayer/v1/rooms/${target.data.toLowerCase()}/participants/${person.data.toLowerCase()}/kick`,
              { method: 'POST', body: {} },
            ),
          )
        },
      },
    },
  }
}
