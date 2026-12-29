import {
  GUARDIAN_ROOMS_HOSTING_LIMIT,
  type GuardianPlayingRoom,
  type GuardianRooms,
} from '@sistemazero/core/multiplayer/guardian-rooms'
import type { HostingRights } from '@sistemazero/core/multiplayer/hosting-rights'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import { and, asc, desc, eq, inArray, isNull, ne } from 'drizzle-orm'
import { z } from 'zod'
import type { MultiplayerActor } from '../../domain/actor'
import {
  type HostingRightsReader,
  HostingRightsUnavailable,
} from '../../domain/ports/hosting-rights.port'
import { type PlayPeople, PlayPeopleUnavailable } from '../../domain/ports/play-people.port'
import { RoomRefusal } from '../../domain/room-refusal'
import {
  admissionRequests,
  roomBlocks,
  roomParticipants,
  rooms,
} from '../../infrastructure/persistence/drizzle/schema'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import {
  type MultiplayerDatabase,
  type RoomTransaction,
  roomAuthorScope,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'
import { closeLockedRoom } from '../rooms/close-room'

const uuid = z.uuid()
type Room = typeof rooms.$inferSelect
/** Salas que ainda contam: tudo que não fechou (a reservada só enquanto a posse vale). */
const NOT_CLOSED = ['reserved', 'lobby', 'running', 'recovering', 'draining'] as const
/** O motivo gravado na sala que o responsável encerrou (`rooms.close_reason`). */
export const GUARDIAN_CLOSE_REASON = 'guardian-closed' satisfies RoomCloseReason

const refuse = (code: ConstructorParameters<typeof RoomRefusal>[0]): never => {
  throw new RoomRefusal(code)
}

/**
 * Onde a sala aberta mora agora (este processo ou outro nó). Localizada ANTES de mudar o banco
 * (depois, o banco já não diz quem tinha a sala aberta) e avisada depois. Falha do aviso só
 * registra: a sala percebe o fechamento na renovação e a vigia do lugar tira a pessoa.
 */
export interface GuardianRoomsNotifier {
  locate(roomId: string): Promise<{
    closed(): Promise<void>
    removed(profileId: string): Promise<void>
  }>
}

/**
 * As salas de jogo de uma criança, vistas pelo responsável (MP-47, prancha Família-Salas). Quem lê
 * e age é só um responsável vigente DELA (perguntado ao Members, como nos pedidos de outra
 * família), na própria sessão regular. Quem não é responsável dela recebe o mesmo que uma criança
 * desconhecida (`INVITE_INVALID`): nada se aprende sobre a criança nem sobre a sala.
 *
 * - Encerrar: só a sala aberta com um jogo dela (o autor). Todo mundo sai; o jogo continua
 *   guardado e ela pode abrir outra sala depois.
 * - Tirar: só ela sai da sala de outra pessoa, e fica bloqueada naquela sala (como a expulsão de
 *   quem hospeda). Os outros continuam jogando.
 */
export class GuardianRoomsService {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      clock: () => Date
      /** Guarda e apelido público (Members). Sem ela, a supervisão fica indisponível. */
      people?: PlayPeople
      /**
       * MP-47 (28/12): o direito da criança de abrir salas, resolvido pelo Members (prazo, fonte e
       * carências). Sem ele, ou fora do ar, o cartão sai sem prazo (`rights: null`).
       */
      rights?: HostingRightsReader
      notify?: GuardianRoomsNotifier
      onNotifyFailed?: (error: unknown) => void
    },
  ) {}

  async view(actor: MultiplayerActor, rawProfileId: string): Promise<GuardianRooms> {
    const profileId = this.childOf(rawProfileId)
    await this.assertGuardian(actor, profileId)
    const now = this.deps.clock()
    const hosted = (
      await this.deps.db
        .select()
        .from(rooms)
        .where(
          and(
            eq(rooms.authorProfileId, profileId),
            inArray(rooms.status, NOT_CLOSED),
            isNull(rooms.schoolClassId),
          ),
        )
        .orderBy(asc(rooms.createdAt))
        .limit(GUARDIAN_ROOMS_HOSTING_LIMIT + 1)
    ).filter((room) => counts(room, now))
    const seats = await this.deps.db
      .select({ seat: roomParticipants, room: rooms })
      .from(roomParticipants)
      .innerJoin(rooms, eq(rooms.id, roomParticipants.roomId))
      .where(
        and(
          eq(roomParticipants.profileId, profileId),
          ne(roomParticipants.status, 'left'),
          ne(rooms.authorProfileId, profileId),
          inArray(rooms.status, NOT_CLOSED),
          // Multiplayer na escola: a sala da turma é da escola, não do responsável.
          isNull(rooms.schoolClassId),
        ),
      )
      .orderBy(asc(roomParticipants.joinedAt))
      .limit(16)
    const playing = seats.filter((row) => counts(row.room, now) && seatCounts(row.seat, now))
    const players = await this.players(
      hosted.map((room) => room.id),
      now,
    )
    const entries = await this.entries(
      profileId,
      playing.map((row) => row.room.id),
    )
    const otherAuthors = playing
      .filter((row) => entries.get(row.room.id)?.via !== 'same_family')
      .map((row) => row.room.authorProfileId)
    const [names, rights] = await Promise.all([
      otherAuthors.length ? this.nicknames(otherAuthors) : new Map<string, string | null>(),
      this.rightsOf(profileId),
    ])
    return {
      profileId,
      rights,
      hosting: {
        limit: GUARDIAN_ROOMS_HOSTING_LIMIT,
        rooms: hosted.slice(0, GUARDIAN_ROOMS_HOSTING_LIMIT).map((room) => ({
          roomId: room.id,
          generation: room.generation,
          projectId: room.projectId,
          title: room.title,
          engineId: room.manifest.engine.engineId,
          openedAt: room.createdAt.toISOString(),
          players: players.get(room.id) ?? 0,
        })),
      },
      playing: playing.map((row): GuardianPlayingRoom => {
        const entry = entries.get(row.room.id)
        const sameFamily = entry?.via === 'same_family'
        return {
          roomId: row.room.id,
          generation: row.room.generation,
          host: {
            // Quem abriu a sala é o autor do jogo (a vez de anfitrião pode ter passado a outra).
            label: sameFamily ? null : (names.get(row.room.authorProfileId) ?? null),
            sameFamilyProfileId: sameFamily ? row.room.authorProfileId : null,
          },
          joinedAt: row.seat.joinedAt.toISOString(),
          entry: {
            via: entry?.via ?? 'other',
            byYou:
              entry?.via === 'guardian' &&
              entry.guardianAccountId === actor.accountId.toLowerCase(),
          },
        }
      }),
    }
  }

  /**
   * O direito da criança de abrir salas, como o Members resolve, só DEPOIS da guarda conferida.
   * Em melhor esforço: fora do ar, `null` (a tela mostra as salas sem prazo, nunca inventa um).
   */
  private async rightsOf(profileId: string): Promise<HostingRights | null> {
    if (!this.deps.rights) return null
    try {
      return await this.deps.rights.rightsOf({ audience: 'kids', profileId })
    } catch (error) {
      // O Members fora do ar: as salas sem prazo. Outro erro sobe.
      if (error instanceof HostingRightsUnavailable) return null
      throw error
    }
  }

  /** Encerra a sala aberta com um jogo da criança. Repetir depois de fechada responde o mesmo. */
  async close(
    actor: MultiplayerActor,
    rawProfileId: string,
    rawRoomId: string,
  ): Promise<{ closed: true }> {
    const profileId = this.childOf(rawProfileId)
    const roomId = this.roomOf(rawRoomId)
    await this.assertGuardian(actor, profileId)
    const known = await this.peek(roomId)
    if (!known || known.authorProfileId !== profileId) return refuse('INVITE_INVALID')
    if (known.status === 'closed') return { closed: true }
    const owner = await this.locate(roomId)
    const changed = await this.inRoom(known, async (context, room) => {
      if (room.status === 'closed') return false
      await closeLockedRoom(context, room, GUARDIAN_CLOSE_REASON, this.deps.clock())
      return true
    })
    if (changed && owner) await this.tell(() => owner.closed())
    return { closed: true }
  }

  /**
   * Tira a criança da sala de outra pessoa: o lugar sai, os pedidos dela naquela sala deixam de
   * valer e ela fica bloqueada ali. Na sala que é dela, o caminho é encerrar. Se ela recebeu a vez
   * de anfitriã, a sala aberta passa a vez a quem está conectado (`AuthoritativeRoom.remove`).
   */
  async remove(
    actor: MultiplayerActor,
    rawProfileId: string,
    rawRoomId: string,
  ): Promise<{ removed: true }> {
    const profileId = this.childOf(rawProfileId)
    const roomId = this.roomOf(rawRoomId)
    await this.assertGuardian(actor, profileId)
    const known = await this.peek(roomId)
    if (!known) return refuse('INVITE_INVALID')
    const [seat] = await this.deps.db
      .select({ status: roomParticipants.status })
      .from(roomParticipants)
      .where(and(eq(roomParticipants.roomId, roomId), eq(roomParticipants.profileId, profileId)))
      .limit(1)
    // Nunca esteve na sala: o mesmo que nada existir.
    if (!seat) return refuse('INVITE_INVALID')
    // Na sala que é dela, o caminho é encerrar. Com a vez de anfitriã na sala de outra pessoa, ela
    // sai como quem hospeda sai: a sala aberta passa a vez a quem está conectado (o aviso abaixo).
    if (known.authorProfileId === profileId) return refuse('RULES_INVALID')
    const owner = await this.locate(roomId)
    const changed = await this.inRoom(known, async (context, room) => {
      if (room.authorProfileId === profileId) return refuse('RULES_INVALID')
      // Sala fechada não muda (gatilho da 0002): ela já saiu de lá.
      if (room.status === 'closed') return false
      const now = this.deps.clock()
      await context.db
        .insert(roomBlocks)
        .values({
          roomId: room.id,
          profileId,
          blockedByProfileId: actor.accountId.toLowerCase(),
          createdAt: now,
        })
        .onConflictDoNothing()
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
      await new SeatRepository(context).leave({ roomId: room.id, profileId, now })
      return true
    })
    if (changed && owner) await this.tell(() => owner.removed(profileId))
    return { removed: true }
  }

  /** Quantas pessoas ocupam lugar agora em cada sala (reserva vencida não conta). */
  private async players(roomIds: readonly string[], now: Date): Promise<Map<string, number>> {
    const result = new Map<string, number>()
    if (!roomIds.length) return result
    const seated = await this.deps.db
      .select()
      .from(roomParticipants)
      .where(
        and(inArray(roomParticipants.roomId, [...roomIds]), ne(roomParticipants.status, 'left')),
      )
    for (const seat of seated)
      if (seatCounts(seat, now)) result.set(seat.roomId, (result.get(seat.roomId) ?? 0) + 1)
    return result
  }

  /** Como a criança entrou em cada sala (o pedido aprovado mais novo). */
  private async entries(
    profileId: string,
    roomIds: readonly string[],
  ): Promise<
    Map<
      string,
      {
        via: 'guardian' | 'trusted_link' | 'same_family' | 'other'
        guardianAccountId: string | null
      }
    >
  > {
    const result = new Map<
      string,
      {
        via: 'guardian' | 'trusted_link' | 'same_family' | 'other'
        guardianAccountId: string | null
      }
    >()
    if (!roomIds.length) return result
    const approved = await this.deps.db
      .select({
        roomId: admissionRequests.roomId,
        via: admissionRequests.guardianVia,
        guardianAccountId: admissionRequests.guardianAccountId,
      })
      .from(admissionRequests)
      .where(
        and(
          eq(admissionRequests.profileId, profileId),
          inArray(admissionRequests.roomId, [...roomIds]),
          eq(admissionRequests.status, 'approved'),
        ),
      )
      .orderBy(desc(admissionRequests.createdAt))
    for (const row of approved)
      if (!result.has(row.roomId))
        result.set(row.roomId, {
          via: row.via === 'school_class' ? 'other' : (row.via ?? 'other'),
          guardianAccountId: row.guardianAccountId,
        })
    return result
  }

  private async peek(roomId: string) {
    const [room] = await this.deps.db
      .select({
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
        status: rooms.status,
        schoolClassId: rooms.schoolClassId,
      })
      .from(rooms)
      .where(eq(rooms.id, roomId))
    // Multiplayer na escola: quem encerra a sala da turma e tira o aluno dela é a escola (o
    // professor da turma e a coordenação); para o responsável, é o mesmo que não existir.
    return room && room.schoolClassId === null ? { id: roomId, ...room } : null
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
      const again = await this.peek(scope.id)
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

  private async nicknames(profileIds: readonly string[]) {
    if (!this.deps.people) return refuse('SERVICE_UNAVAILABLE')
    try {
      return await this.deps.people.publicNicknames(profileIds.map((id) => id.toLowerCase()))
    } catch (error) {
      if (error instanceof PlayPeopleUnavailable) return refuse('SERVICE_UNAVAILABLE')
      throw error
    }
  }

  /**
   * Só a conta adulta na própria sessão regular, responsável vigente da criança agora (Members →
   * Auth). Perfil dentro da conta, estudante, convidado, suporte e computador nunca.
   */
  private async assertGuardian(actor: MultiplayerActor, profileId: string) {
    if (
      actor.delegatedSession ||
      actor.session?.kind !== 'regular' ||
      actor.subjectId.toLowerCase() !== actor.accountId.toLowerCase()
    )
      refuse('SPACE_FORBIDDEN')
    if (!this.deps.people) return refuse('SERVICE_UNAVAILABLE')
    let guardian: boolean
    try {
      guardian = await this.deps.people.isGuardian({
        accountId: actor.accountId.toLowerCase(),
        profileId,
      })
    } catch (error) {
      if (error instanceof PlayPeopleUnavailable) return refuse('SERVICE_UNAVAILABLE')
      throw error
    }
    if (!guardian) refuse('INVITE_INVALID')
  }

  private childOf(raw: string): string {
    const parsed = uuid.safeParse(raw)
    if (!parsed.success) return refuse('INVITE_INVALID')
    return parsed.data.toLowerCase()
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

/** O lugar ainda conta: reserva vencida não é lugar (a linha só diz `left` depois). */
function seatCounts(seat: typeof roomParticipants.$inferSelect, now: Date): boolean {
  if (seat.status === 'left') return false
  if (seat.status === 'reserved')
    return seat.reservationUntil !== null && seat.reservationUntil > now
  if (seat.status === 'reconnecting')
    return seat.reconnectUntil !== null && seat.reconnectUntil > now
  return true
}
