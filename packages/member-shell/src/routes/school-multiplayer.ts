import 'server-only'
import { LearningStorageIdentitySchema } from '@sistemazero/core/learning-identity'
import { RoomReportSchema } from '@sistemazero/core/multiplayer/invitation'
import {
  SchoolClassRoomsSchema,
  SchoolRoomOutcomeSchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import type { SchoolLessonDraftRoomRequest } from '@sistemazero/multiplayer-client/room-protocol'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import {
  buildMultiplayerRoomProGame,
  configuredRoomProGame,
  MultiplayerRoomProError,
} from '../server/multiplayer-room-pro'
import {
  authorizeMultiplayerRoomPython,
  MultiplayerRoomPythonError,
} from '../server/multiplayer-room-python'
import { r2GetObjectUgc, r2PresignGetUgc } from '../server/r2'
import { schoolLessonActor } from '../server/school-lesson-creation-files'
import type { SchoolTabletModule } from '../server/school-tablet'
import {
  readSchoolWallProject,
  SchoolWallDownloadSchema,
  SchoolWallFileInvalidError,
  SchoolWallRecordedVoiceError,
  type SchoolWallStorage,
  SchoolWallUnreleasedExtensionError,
  schoolLessonDraftKeys,
} from '../server/school-wall-files'
import { opaqueStudioRuntimeExecutionId } from '../server/studio-pro-runtime'

const NO_STORE = { 'cache-control': 'private, no-store' }
const Id = z.uuid()
const GenerationInput = z.strictObject({ generation: z.number().int().min(1).max(4294967295) })
/** Abrir a sala da turma: a aula e o bloco do Estúdio da aula (o jogo é o rascunho confirmado). */
const CreateInput = z.strictObject({ lessonId: z.uuid(), blockId: z.uuid() })
const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{16,128}$/
/** Os endereços assinados do rascunho valem o bastante para o serviço ler e compilar. */
const SIGNED_URL_SECONDS = 120
/** A versão confirmada do rascunho do bloco, como o Members devolve à sessão do crachá. */
const OwnDraft = z.object({
  item: z
    .object({
      revision: z.number().int().positive(),
      contentFingerprint: z
        .string()
        .regex(/^v[12]:[a-f0-9]{64}$/)
        .optional(),
    })
    .passthrough()
    .nullable(),
  storageRef: z.string().nullable(),
  parts: z.array(z.unknown()),
  source: z.object({ identity: z.unknown(), generationCreatedAt: z.string() }),
})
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

/** A chave de idempotência da sala: a do pedido da página, presa à revisão e à impressão do rascunho. */
async function creationKey(
  clientKey: string,
  revision: number,
  fingerprint: string,
): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(
      JSON.stringify(['school-multiplayer-room-create', clientKey, revision, fingerprint]),
    ),
  )
  return `sala-${Buffer.from(digest).toString('base64url')}`
}

/**
 * Multiplayer na escola (23/12/2026): a sala de jogo da turma no tablet (`/api/escola/salas/*` no
 * Kids). Fala com a borda pela sessão do crachá (o Bearer do tablet), como o resto do tablet; a
 * escola é a da claim e quem é da turma decide o serviço de salas (pelo serviço das escolas).
 *
 * - Ler as salas da turma, pedir para entrar (sem convite), ver e cancelar o pedido, entrar (lugar e
 *   bilhete numa ida só), o jogo da sala, os lugares, denunciar, sair e, depois, como a sala acabou
 *   (a escola encerrou ou tirou). Quem abriu a sala: os pedidos, decidir, quem está e tirar.
 * - Abrir a sala da turma (`POST /api/escola/salas`, origem `school-lesson-draft` aprovada em
 *   23/12/2026): o jogo é o rascunho confirmado do bloco do Estúdio da aula, lido pela sessão do
 *   crachá no Members. O BFF confere que o rascunho é do perfil do crachá, lê e confere os bytes
 *   (a impressão, a voz gravada, as extensões em construção menos o Multiplayer), assina os
 *   endereços e pede a sala com o Bearer do crachá E a prova HMAC do member-shell. O serviço de
 *   salas deriva as chaves do perfil da sessão e confere de novo antes de compilar.
 * - O ambiente Python do jogo da sala (`…/:id/ambiente-python`): o mesmo contexto `multiplayer-room`
 *   do Kids e do convidado. O jogo é lido pela borda com o crachá (só quem tem lugar, na turma da
 *   sala, o recebe), na geração que a página conhece; o Members autoriza só rodar e pausar.
 * - As mutações exigem a prova da página (`x-sz-session` = a sessão do crachá de agora), como as
 *   outras rotas do tablet.
 */
export function createSchoolMultiplayerRoutes(deps: {
  tablet: SchoolTabletModule
  /** O endereço público da borda (`MULTIPLAYER_SOCKET_URL`); vazio, a sala online não abre. */
  socketUrl: () => string | undefined
  /** O transporte privado até o Members (a versão confirmada do rascunho da aula). */
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  /** MP-45: o ambiente Python do jogo da sala (o contexto `multiplayer-room`). */
  members: Parameters<typeof authorizeMultiplayerRoomPython>[0]['members']
  /** Só provas: a leitura e a assinatura do armazenamento (a página usa o R2). */
  storage?: SchoolWallStorage
  presignGet?: typeof r2PresignGetUgc
}) {
  const { tablet } = deps
  const storage: SchoolWallStorage = deps.storage ?? { open: r2GetObjectUgc }
  const presignGet = deps.presignGet ?? r2PresignGetUgc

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
      /**
       * Abrir a sala da turma com o jogo do Estúdio da aula (o rascunho confirmado do bloco). A
       * recusa do Members (a vaga, a aula) e a do serviço de salas (a turma, o combinado, os limites)
       * voltam com o código; o jogo que não confere volta com o código do arquivo.
       */
      createRoom: {
        async POST(request: Request) {
          const denied = await guard(request, true)
          if (denied) return denied
          const session = await tablet.readSession()
          if (!session) return json({ error: { code: 'SCHOOL_SESSION_REQUIRED' } }, 401)
          const parsed = CreateInput.safeParse(await readJson(request))
          const idempotencyKey = request.headers.get('idempotency-key') ?? ''
          if (!parsed.success || !IDEMPOTENCY_KEY.test(idempotencyKey)) return invalid()
          const lessonId = parsed.data.lessonId.toLowerCase()
          const blockId = parsed.data.blockId.toLowerCase()
          const own = await deps.gateway.gatewayFetchHmac(
            `/members/internal/school-student/lesson-creations/lesson-studio/${blockId}/download`,
            {
              method: 'POST',
              signal: request.signal,
              body: { actor: schoolLessonActor(session), lessonId },
            },
          )
          if (own.status !== 200) {
            // Só a recusa do crachá de agora e a da vaga passam com o código (como o mural).
            const code = (own.body as { error?: { code?: unknown } } | null)?.error?.code
            if (
              (own.status === 401 || own.status === 403) &&
              code !== 'ACCESS_DENIED' &&
              code !== 'SCHOOL_SEAT_REQUIRED'
            )
              return json({ error: { code: 'UPSTREAM_ERROR' } }, 502)
            return passthrough(own)
          }
          const draft = OwnDraft.safeParse(own.body)
          if (!draft.success) return json({ error: { code: 'UPSTREAM_ERROR' } }, 502)
          const item = draft.data.item
          // Sem a versão confirmada (o rascunho ainda não subiu): nada abre.
          if (!item?.contentFingerprint || !draft.data.storageRef)
            return json({ error: { code: 'SCHOOL_ROOM_NOT_SAVED' } }, 409)
          const identity = LearningStorageIdentitySchema.safeParse(draft.data.source.identity)
          // O rascunho é do perfil do crachá de agora, nunca de outro.
          if (
            !identity.success ||
            identity.data.kind !== 'learner_profile' ||
            identity.data.profileId !== session.profileId
          )
            return json({ error: { code: 'UPSTREAM_ERROR' } }, 502)
          const download = SchoolWallDownloadSchema.safeParse({
            profileId: session.profileId,
            lessonId,
            blockId,
            item: { revision: item.revision, contentFingerprint: item.contentFingerprint },
            storageRef: draft.data.storageRef,
            parts: draft.data.parts,
            generationCreatedAt: draft.data.source.generationCreatedAt,
          })
          if (!download.success) return json({ error: { code: 'SCHOOL_WALL_FILE_INVALID' } }, 409)
          let keys: ReturnType<typeof schoolLessonDraftKeys>
          try {
            keys = schoolLessonDraftKeys(download.data)
            // Os bytes conferidos aqui também: a impressão da versão, a voz gravada da criança (não
            // vai à turma) e as extensões em construção (menos o Multiplayer, que a sala usa).
            await readSchoolWallProject({
              raw: download.data,
              storage,
              signal: request.signal,
              expected: { profileId: session.profileId, lessonId, blockId },
              multiplayerRoom: true,
            })
          } catch (cause) {
            if (request.signal.aborted) return json({ error: { code: 'REQUEST_CANCELLED' } }, 499)
            if (
              cause instanceof SchoolWallFileInvalidError ||
              cause instanceof SchoolWallUnreleasedExtensionError ||
              cause instanceof SchoolWallRecordedVoiceError
            )
              return json({ error: { code: cause.code, message: cause.message } }, 409)
            return json({ error: { code: 'SCHOOL_WALL_FILE_UNAVAILABLE' } }, 503)
          }
          let origin: SchoolLessonDraftRoomRequest
          try {
            origin = {
              kind: 'school-lesson-draft',
              lessonId,
              blockId,
              revision: item.revision,
              generationCreatedAt: download.data.generationCreatedAt,
              source: {
                url: await presignGet(keys.main, { expiresInSeconds: SIGNED_URL_SECONDS }),
              },
              parts: await Promise.all(
                keys.parts.map(async (part) => ({
                  hash: part.hash,
                  bytes: part.bytes,
                  rev: part.rev,
                  url: await presignGet(part.key, { expiresInSeconds: SIGNED_URL_SECONDS }),
                })),
              ),
            }
          } catch {
            return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
          }
          return passthrough(
            await tablet.gatewayFetch(
              '/multiplayer/v1/rooms',
              {
                method: 'POST',
                body: { origin },
                headers: {
                  'idempotency-key': await creationKey(
                    idempotencyKey,
                    item.revision,
                    item.contentFingerprint,
                  ),
                },
              },
              { signed: true },
            ),
          )
        },
      },
      /**
       * MP-45 na escola: o ambiente Python do jogo da sala da turma, na página de quem tem lugar. As
       * mesmas conferências do Kids e do convidado: o jogo é lido pela borda com o crachá (o serviço
       * só o entrega a quem tem lugar, e o lugar só existe para a turma da sala), na geração que a
       * página conhece; o Members autoriza só rodar e pausar, por 30 s.
       */
      roomPython: {
        async POST(request: Request, context: RoomCtx) {
          const denied = await guard(request, true)
          if (denied) return denied
          const roomId = await roomOf(context)
          const parsed = GenerationInput.safeParse(await readJson(request))
          if (!roomId || !parsed.success) return invalid()
          try {
            return json(
              await authorizeMultiplayerRoomPython({
                roomId,
                generation: parsed.data.generation,
                readArtifact: () =>
                  tablet.gatewayFetch(room(roomId, 'artifact'), { method: 'GET' }),
                members: deps.members,
                signal: request.signal,
              }),
            )
          } catch (error) {
            if (error instanceof MultiplayerRoomPythonError)
              return json({ error: { code: error.code } }, error.status)
            return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
          }
        },
      },
      /**
       * MP-50 na escola: o jogo Pro da sala da turma, com as mesmas conferências do Kids: o jogo é
       * lido pela borda com o crachá (só quem tem lugar), na geração que a página conhece; o BFF
       * monta a projeção das cópias e a compila no studio-runtime.
       */
      roomProGame: {
        async POST(request: Request, context: RoomCtx) {
          const denied = await guard(request, true)
          if (denied) return denied
          const roomId = await roomOf(context)
          const parsed = GenerationInput.safeParse(await readJson(request))
          if (!roomId || !parsed.success) return invalid()
          const signal = AbortSignal.any([request.signal, AbortSignal.timeout(55_000)])
          try {
            return json(
              await buildMultiplayerRoomProGame({
                roomId,
                generation: parsed.data.generation,
                readArtifact: () =>
                  tablet.gatewayFetch(room(roomId, 'artifact'), { method: 'GET' }),
                build: async (project, templateId) =>
                  configuredRoomProGame({
                    project,
                    templateId,
                    executionId: await opaqueStudioRuntimeExecutionId(
                      'school-wall',
                      'multiplayer-room-pro',
                      roomId,
                      String(parsed.data.generation),
                    ),
                    signal,
                  }),
                signal,
              }),
            )
          } catch (error) {
            if (error instanceof MultiplayerRoomProError)
              return json({ error: { code: error.code } }, error.status)
            return json({ error: { code: 'PRO_BUILD_FAILED' } }, 502)
          }
        },
      },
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
