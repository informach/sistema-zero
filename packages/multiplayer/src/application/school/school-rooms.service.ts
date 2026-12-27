import { randomUUID } from 'node:crypto'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import {
  SCHOOL_CLASS_ROOMS_MAX,
  SCHOOL_ROOM_LOG_MAX,
  type SchoolClassRooms,
  type SchoolClassSwitchOffInput,
  type SchoolRoomActor,
  type SchoolRoomCloseInput,
  type SchoolRoomLogEntry,
  type SchoolRoomLogReason,
  type SchoolRoomOutcome,
  type SchoolRoomRemoveInput,
  type SchoolRoomsQuery,
  type SchoolRoomsQueryResult,
  type SchoolStaffRoom,
} from '@sistemazero/core/multiplayer/school-rooms'
import { and, asc, desc, eq, gte, inArray, lt, ne } from 'drizzle-orm'
import { z } from 'zod'
import type { MultiplayerActor } from '../../domain/actor'
import { SchoolPlayUnavailable } from '../../domain/ports/school-play.port'
import { RoomRefusal } from '../../domain/room-refusal'
import {
  admissionRequests,
  roomBlocks,
  roomParticipants,
  rooms,
} from '../../infrastructure/persistence/drizzle/schema'
import { schoolRoomActions } from '../../infrastructure/persistence/drizzle/schema-moderation'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import {
  type MultiplayerDatabase,
  type RoomTransaction,
  roomAuthorScope,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'
import type { SchoolHostingPolicy } from '../../infrastructure/policy/school-hosting.policy'
import { closeLockedRoom } from '../rooms/close-room'
import type { GuardianRoomsNotifier } from '../supervision/guardian-rooms.service'

type Room = typeof rooms.$inferSelect
type Seat = typeof roomParticipants.$inferSelect

/** A escola encerrou a sala pela aba "Salas de jogo" (`rooms.close_reason`). */
export const SCHOOL_CLOSE_REASON = 'school-closed' satisfies RoomCloseReason
/** O combinado "Os alunos jogam juntos online" desligado encerrou a sala. */
export const SCHOOL_SWITCH_OFF_REASON = 'school-switched-off' satisfies RoomCloseReason
const CLOSED_BY_SCHOOL: readonly string[] = [SCHOOL_CLOSE_REASON, SCHOOL_SWITCH_OFF_REASON]
/** Salas que ainda contam: tudo que não fechou (a reservada só enquanto a posse vale). */
const NOT_CLOSED = ['reserved', 'lobby', 'running', 'recovering', 'draining'] as const
/** Salas em que ainda dá para pedir lugar (a lista do aluno). */
const OPEN = ['reserved', 'lobby', 'running'] as const
/** O nome neutro quando a sala não guardou o apelido de quem abriu. */
const ROOM_FALLBACK_LABEL = 'Colega'

const uuid = z.uuid()
const refuse = (code: ConstructorParameters<typeof RoomRefusal>[0]): never => {
  throw new RoomRefusal(code)
}

/**
 * Multiplayer na escola (23/12/2026, contrato `@sistemazero/core/multiplayer/school-rooms`): a sala
 * da turma vista pelo aluno no tablet e pela equipe da escola.
 *
 * - **O aluno** (a sessão do crachá): as salas abertas agora na turma dele, sem as dele e sem as
 *   que o tiraram (`classRooms`); e, depois de sair, se foi a escola que encerrou a sala ou o tirou
 *   (`outcome`), nunca o motivo nem quem fez.
 * - **A equipe** chega só pelo serviço das escolas (rotas privadas, token do par), que confere o
 *   papel e a turma antes (o professor só nas turmas dele, a coordenação em todas, a gestão nunca
 *   age). Aqui a escola e a turma do pedido precisam ser as da sala: sala de outra turma ou de outra
 *   escola é o mesmo que nada existir. Encerrar e tirar gravam o registro da turma
 *   (`school_room_actions`) na MESMA transação da ação, com quem fez, o papel e o motivo.
 *   Desligar o combinado encerra todas as salas abertas da turma.
 */
export class SchoolRoomsService {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      clock: () => Date
      /** A turma de agora do aluno (o serviço das escolas). Sem ela, o aluno da escola não joga. */
      school?: Pick<SchoolHostingPolicy, 'pupil'>
      notify?: GuardianRoomsNotifier
      onNotifyFailed?: (error: unknown) => void
    },
  ) {}

  /** As salas abertas agora na turma do aluno (a página "Salas da turma"). */
  async classRooms(actor: MultiplayerActor): Promise<SchoolClassRooms> {
    if (!actor.school || !this.deps.school) return refuse('SPACE_FORBIDDEN')
    let pupil: Awaited<ReturnType<SchoolHostingPolicy['pupil']>>
    try {
      pupil = await this.deps.school.pupil(actor)
    } catch (error) {
      if (error instanceof SchoolPlayUnavailable) return refuse('SERVICE_UNAVAILABLE')
      throw error
    }
    // Combinado desligado, fora da turma ou a sessão acabou: nada da turma sai para o tablet.
    if (!pupil.ok) return { enabled: false }
    const me = actor.subjectId.toLowerCase()
    const now = this.deps.clock()
    const open = (
      await this.deps.db
        .select()
        .from(rooms)
        .where(
          and(
            eq(rooms.schoolInstitutionId, pupil.scope.institutionId),
            eq(rooms.schoolClassId, pupil.scope.classId),
            inArray(rooms.status, OPEN),
            ne(rooms.authorProfileId, me),
          ),
        )
        .orderBy(asc(rooms.createdAt))
        .limit(SCHOOL_CLASS_ROOMS_MAX * 2)
    ).filter((room) => openNow(room, now))
    const ids = open.map((room) => room.id)
    const blocked = ids.length
      ? new Set(
          (
            await this.deps.db
              .select({ roomId: roomBlocks.roomId })
              .from(roomBlocks)
              .where(and(inArray(roomBlocks.roomId, ids), eq(roomBlocks.profileId, me)))
          ).map((row) => row.roomId),
        )
      : new Set<string>()
    const visible = open.filter((room) => !blocked.has(room.id)).slice(0, SCHOOL_CLASS_ROOMS_MAX)
    const seats = await this.seatsOf(
      visible.map((room) => room.id),
      now,
    )
    return {
      enabled: true,
      className: pupil.className,
      rooms: visible.map((room) => {
        const players = seats.get(room.id)?.length ?? 0
        return {
          roomId: room.id,
          generation: room.generation,
          hostLabel: room.hostLabel ?? ROOM_FALLBACK_LABEL,
          title: room.title,
          players,
          full: players >= 4,
        }
      }),
    }
  }

  /**
   * Como a sala acabou para quem esteve nela (o aviso da tela): a escola encerrou a sala, ou a
   * escola tirou o aluno. Só o aluno da escola que teve lugar na sala (ou a abriu); o resto recebe o
   * mesmo que uma sala que não existe.
   */
  async outcome(actor: MultiplayerActor, rawRoomId: string): Promise<SchoolRoomOutcome> {
    if (!actor.school) return refuse('SPACE_FORBIDDEN')
    const roomId = this.roomOf(rawRoomId)
    const me = actor.subjectId.toLowerCase()
    const [room] = await this.deps.db.select().from(rooms).where(eq(rooms.id, roomId))
    if (!room || room.schoolInstitutionId !== actor.school.institutionId)
      return refuse('INVITE_INVALID')
    if (room.authorProfileId !== me) {
      const [seat] = await this.deps.db
        .select({ profileId: roomParticipants.profileId })
        .from(roomParticipants)
        .where(and(eq(roomParticipants.roomId, room.id), eq(roomParticipants.profileId, me)))
        .limit(1)
      if (!seat) return refuse('INVITE_INVALID')
    }
    const [removed] = await this.deps.db
      .select({ id: schoolRoomActions.id })
      .from(schoolRoomActions)
      .where(
        and(
          eq(schoolRoomActions.roomId, room.id),
          eq(schoolRoomActions.kind, 'remove'),
          eq(schoolRoomActions.targetProfileId, me),
        ),
      )
      .limit(1)
    return {
      closedBySchool: room.status === 'closed' && CLOSED_BY_SCHOOL.includes(room.closeReason ?? ''),
      removedBySchool: Boolean(removed),
    }
  }

  /** As salas abertas e o registro desde `since` de cada turma pedida (a equipe da escola). */
  async query(input: SchoolRoomsQuery): Promise<SchoolRoomsQueryResult> {
    const now = this.deps.clock()
    const classIds = [...new Set(input.classIds)]
    const open = (
      await this.deps.db
        .select()
        .from(rooms)
        .where(
          and(
            eq(rooms.schoolInstitutionId, input.institutionId),
            inArray(rooms.schoolClassId, classIds),
            inArray(rooms.status, NOT_CLOSED),
          ),
        )
        .orderBy(asc(rooms.createdAt))
    ).filter((room) => counts(room, now))
    const seats = await this.seatsOf(
      open.map((room) => room.id),
      now,
    )
    const labels = await this.admittedLabels(
      open.map((room) => room.id),
      [...seats.values()].flat().map((seat) => seat.profileId),
    )
    const log = await this.deps.db
      .select()
      .from(schoolRoomActions)
      .where(
        and(
          eq(schoolRoomActions.institutionId, input.institutionId),
          inArray(schoolRoomActions.classId, classIds),
          gte(schoolRoomActions.createdAt, new Date(input.since)),
          input.until ? lt(schoolRoomActions.createdAt, new Date(input.until)) : undefined,
        ),
      )
      .orderBy(desc(schoolRoomActions.createdAt))
    return {
      classes: classIds.map((classId) => ({
        classId,
        rooms: open
          .filter((room) => room.schoolClassId === classId)
          .slice(0, SCHOOL_CLASS_ROOMS_MAX)
          .map((room) => staffRoom(room, seats.get(room.id) ?? [], labels)),
        // Uma linha a mais que o teto diz a quem lê que o período tem mais (Relatórios).
        log: log
          .filter((row) => row.classId === classId)
          .slice(0, SCHOOL_ROOM_LOG_MAX + 1)
          .map(logEntry),
      })),
    }
  }

  /** A equipe encerra a sala da turma: todo mundo sai; o jogo do aluno continua guardado. */
  async close(rawRoomId: string, input: SchoolRoomCloseInput): Promise<{ closed: true }> {
    const known = await this.inScope(this.roomOf(rawRoomId), input)
    if (known.status === 'closed') return { closed: true }
    const owner = await this.locate(known.id)
    const changed = await this.inRoom(known, async (context, room) => {
      if (room.status === 'closed') return false
      const now = this.deps.clock()
      await closeLockedRoom(context, room, SCHOOL_CLOSE_REASON, now)
      await this.record(context, room, input, { kind: 'close', at: now })
      return true
    })
    if (changed && owner) await this.tell(() => owner.closed())
    return { closed: true }
  }

  /**
   * A equipe tira um aluno da sala da turma: ele sai, os pedidos dele ali deixam de valer e ele
   * fica bloqueado nesta sala até ela fechar (as outras salas da turma continuam abertas para ele).
   * Quem abriu a sala não sai por aqui (o caminho é encerrar). Se ele tinha a vez de anfitrião, a
   * sala aberta passa a vez (`AuthoritativeRoom.remove`).
   */
  async remove(rawRoomId: string, input: SchoolRoomRemoveInput): Promise<{ removed: true }> {
    const known = await this.inScope(this.roomOf(rawRoomId), input)
    const profileId = input.profileId.toLowerCase()
    if (known.authorProfileId === profileId) return refuse('RULES_INVALID')
    const [seat] = await this.deps.db
      .select({ status: roomParticipants.status })
      .from(roomParticipants)
      .where(and(eq(roomParticipants.roomId, known.id), eq(roomParticipants.profileId, profileId)))
      .limit(1)
    // Nunca esteve na sala: o mesmo que nada existir.
    if (!seat) return refuse('INVITE_INVALID')
    if (known.status === 'closed') return { removed: true }
    const owner = await this.locate(known.id)
    const changed = await this.inRoom(known, async (context, room) => {
      if (room.status === 'closed') return false
      const now = this.deps.clock()
      const [already] = await context.db
        .select({ profileId: roomBlocks.profileId })
        .from(roomBlocks)
        .where(and(eq(roomBlocks.roomId, room.id), eq(roomBlocks.profileId, profileId)))
      // Tirar de novo devolve o mesmo, sem uma segunda linha no registro.
      if (already) return false
      await context.db.insert(roomBlocks).values({
        roomId: room.id,
        profileId,
        blockedByProfileId: input.actor.accountId,
        createdAt: now,
      })
      await context.db
        .update(admissionRequests)
        .set({ status: 'revoked', decidedAt: now })
        .where(
          and(
            eq(admissionRequests.roomId, room.id),
            eq(admissionRequests.profileId, profileId),
            inArray(admissionRequests.status, ['pending', 'guardian_pending', 'approved']),
          ),
        )
      const target = (await this.admittedLabels([room.id], [profileId])).get(
        `${room.id}:${profileId}`,
      )
      await new SeatRepository(context).leave({ roomId: room.id, profileId, now })
      await this.record(context, room, input, {
        kind: 'remove',
        at: now,
        target: { profileId, label: target ?? ROOM_FALLBACK_LABEL },
      })
      return true
    })
    if (changed && owner) await this.tell(() => owner.removed(profileId))
    return { removed: true }
  }

  /** O combinado desligado: todas as salas abertas da turma se encerram agora, com o registro. */
  async switchOff(input: SchoolClassSwitchOffInput): Promise<{ closed: number }> {
    const open = await this.deps.db
      .select({
        id: rooms.id,
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
        status: rooms.status,
      })
      .from(rooms)
      .where(
        and(
          eq(rooms.schoolInstitutionId, input.institutionId),
          eq(rooms.schoolClassId, input.classId),
          inArray(rooms.status, NOT_CLOSED),
        ),
      )
    let closed = 0
    for (const known of open) {
      const owner = await this.locate(known.id)
      const changed = await this.inRoom(known, async (context, room) => {
        if (room.status === 'closed') return false
        const now = this.deps.clock()
        await closeLockedRoom(context, room, SCHOOL_SWITCH_OFF_REASON, now)
        await this.record(
          context,
          room,
          { ...input, reason: 'switched-off', text: null },
          { kind: 'close', at: now },
        )
        return true
      })
      if (changed) {
        closed += 1
        if (owner) await this.tell(() => owner.closed())
      }
    }
    return { closed }
  }

  /** A sala precisa ser da escola e da turma do pedido; senão, o mesmo que não existir. */
  private async inScope(roomId: string, input: { institutionId: string; classId: string }) {
    const [room] = await this.deps.db
      .select({
        id: rooms.id,
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
        status: rooms.status,
        schoolInstitutionId: rooms.schoolInstitutionId,
        schoolClassId: rooms.schoolClassId,
      })
      .from(rooms)
      .where(eq(rooms.id, roomId))
    if (
      !room ||
      room.schoolInstitutionId !== input.institutionId.toLowerCase() ||
      room.schoolClassId !== input.classId.toLowerCase()
    )
      return refuse('INVITE_INVALID')
    return room
  }

  private async record(
    context: RoomTransaction,
    room: Room,
    input: {
      institutionId: string
      classId: string
      actor: SchoolRoomActor
      reason: SchoolRoomLogReason
      text: string | null
    },
    action: {
      kind: 'close' | 'remove'
      at: Date
      target?: { profileId: string; label: string }
    },
  ) {
    await context.db.insert(schoolRoomActions).values({
      id: randomUUID(),
      kind: action.kind,
      institutionId: input.institutionId.toLowerCase(),
      classId: input.classId.toLowerCase(),
      roomId: room.id,
      roomLabel: room.hostLabel ?? ROOM_FALLBACK_LABEL,
      title: room.title,
      targetProfileId: action.target?.profileId ?? null,
      targetLabel: action.target?.label ?? null,
      actorAccountId: input.actor.accountId.toLowerCase(),
      actorRole: input.actor.role,
      actorLabel: input.actor.label,
      reason: input.reason,
      reasonText: input.reason === 'other' ? input.text : null,
      createdAt: action.at,
    })
  }

  /** Os lugares que contam agora em cada sala (reserva ou volta vencida não conta). */
  private async seatsOf(roomIds: readonly string[], now: Date): Promise<Map<string, Seat[]>> {
    const result = new Map<string, Seat[]>()
    if (!roomIds.length) return result
    const seated = await this.deps.db
      .select()
      .from(roomParticipants)
      .where(
        and(inArray(roomParticipants.roomId, [...roomIds]), ne(roomParticipants.status, 'left')),
      )
      .orderBy(asc(roomParticipants.slot))
    for (const seat of seated)
      if (seatCounts(seat, now)) result.set(seat.roomId, [...(result.get(seat.roomId) ?? []), seat])
    return result
  }

  /** O apelido do crachá de cada pessoa aprovada (`sala:perfil` → apelido), o pedido mais novo. */
  private async admittedLabels(
    roomIds: readonly string[],
    profileIds: readonly string[],
  ): Promise<Map<string, string>> {
    const result = new Map<string, string>()
    if (!roomIds.length || !profileIds.length) return result
    const rows = await this.deps.db
      .select({
        roomId: admissionRequests.roomId,
        profileId: admissionRequests.profileId,
        label: admissionRequests.displayLabel,
      })
      .from(admissionRequests)
      .where(
        and(
          inArray(admissionRequests.roomId, [...roomIds]),
          inArray(admissionRequests.profileId, [...new Set(profileIds)]),
          inArray(admissionRequests.status, ['approved', 'revoked']),
        ),
      )
      .orderBy(desc(admissionRequests.createdAt))
    for (const row of rows) {
      const key = `${row.roomId}:${row.profileId}`
      if (row.label && !result.has(key)) result.set(key, row.label)
    }
    return result
  }

  /**
   * A sala travada na ordem do serviço (autor, depois anfitrião). Se a vez de anfitrião mudou entre
   * a leitura e a trava, lê de novo uma vez; mudou outra vez, a recusa é passageira.
   */
  private async inRoom<T>(
    known: {
      id: string
      audience: 'kids' | 'adult'
      authorProfileId: string
      hostProfileId: string
    },
    work: (context: RoomTransaction, room: Room) => Promise<T>,
  ): Promise<T> {
    let scope = known
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = await withRoomTransaction(
        this.deps.db,
        roomAuthorScope(scope, [scope.hostProfileId]),
        async (context) => {
          const room = await context.lockRoom(scope.id)
          return room ? { room: await work(context, room) } : null
        },
      )
      if (result) return result.room
      const [again] = await this.deps.db
        .select({
          id: rooms.id,
          audience: rooms.audience,
          authorProfileId: rooms.authorProfileId,
          hostProfileId: rooms.hostProfileId,
        })
        .from(rooms)
        .where(eq(rooms.id, scope.id))
      if (!again) return refuse('INVITE_INVALID')
      scope = again
    }
    return refuse('STALE_GENERATION')
  }

  private async locate(roomId: string) {
    if (!this.deps.notify) return null
    try {
      return await this.deps.notify.locate(roomId)
    } catch (error) {
      this.deps.onNotifyFailed?.(error)
      return null
    }
  }

  /** O banco já mudou: avisar a sala aberta é melhor esforço (a vigia confirma). */
  private async tell(work: () => Promise<void>) {
    try {
      await work()
    } catch (error) {
      this.deps.onNotifyFailed?.(error)
    }
  }

  private roomOf(raw: string): string {
    const parsed = uuid.safeParse(raw)
    if (!parsed.success) return refuse('RULES_INVALID')
    return parsed.data.toLowerCase()
  }
}

/** A sala ainda conta: não fechou e, reservada, a posse do processo ainda vale. */
function counts(room: Room, now: Date): boolean {
  if (room.status === 'closed') return false
  return room.status !== 'reserved' || room.leaseUntil > now
}

/** A sala recebe gente agora (aberta, no prazo do direito e com anfitrião). */
function openNow(room: Room, now: Date): boolean {
  if (!counts(room, now)) return false
  if (room.accessEnd !== null && room.accessEnd <= now) return false
  return room.hostlessSince === null
}

/** O lugar ainda conta: reserva vencida não é lugar (a linha só diz `left` depois). */
function seatCounts(seat: Seat, now: Date): boolean {
  if (seat.status === 'left') return false
  if (seat.status === 'reserved')
    return seat.reservationUntil !== null && seat.reservationUntil > now
  if (seat.status === 'reconnecting')
    return seat.reconnectUntil !== null && seat.reconnectUntil > now
  return true
}

function staffRoom(
  room: Room,
  seats: readonly Seat[],
  labels: Map<string, string>,
): SchoolStaffRoom {
  return {
    roomId: room.id,
    hostLabel: room.hostLabel ?? ROOM_FALLBACK_LABEL,
    title: room.title,
    openedAt: room.createdAt.toISOString(),
    playing: room.status === 'running',
    players: seats.map((seat) => {
      const author = seat.profileId === room.authorProfileId
      return {
        profileId: seat.profileId,
        label: author ? room.hostLabel : (labels.get(`${room.id}:${seat.profileId}`) ?? null),
        author,
      }
    }),
  }
}

function logEntry(row: typeof schoolRoomActions.$inferSelect): SchoolRoomLogEntry {
  return {
    id: row.id,
    kind: row.kind,
    at: row.createdAt.toISOString(),
    roomLabel: row.roomLabel,
    title: row.title,
    targetLabel: row.targetLabel,
    actor: { label: row.actorLabel, role: row.actorRole },
    reason: row.reason,
    text: row.reasonText,
  }
}
