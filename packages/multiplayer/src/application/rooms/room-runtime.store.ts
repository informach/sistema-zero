import { MULTIPLAYER_LIMITS_V1, type MultiplayerManifest } from '@sistemazero/core/multiplayer'
import { TEAM_PREVIEW_HOSTING_POLICY_VERSION } from '@sistemazero/core/multiplayer/hosting-decision'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { SchoolRoomScope } from '@sistemazero/core/multiplayer/school-rooms'
import { and, asc, desc, eq, gt, inArray, isNull, ne, or } from 'drizzle-orm'
import type { RoomOpener } from '../../domain/ports/hosting-policy.port'
import { RoomRefusal } from '../../domain/room-refusal'
import { RoomRepository } from '../../infrastructure/persistence/drizzle/room.repository'
import {
  roomOpenerOf,
  roomOriginOf,
  roomSchoolOf,
} from '../../infrastructure/persistence/drizzle/room-origin'
import {
  admissionRequests,
  hostRoomLeases,
  roomBlocks,
  roomCheckpoints,
  roomCommands,
  roomInputBatches,
  roomParticipants,
  rooms,
  upgradeTicketUses,
} from '../../infrastructure/persistence/drizzle/schema'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import {
  type MultiplayerDatabase,
  type RoomTransaction,
  roomAuthorScope,
  withCurrentRoomScope,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'
import { CLOCK_SKEW_LIMIT_MS } from '../operations/clock-skew'
import type {
  JournalBlobRow,
  JournalCommandRow,
  JournalStore,
  SealedBlobRow,
} from '../recovery/checkpoint.service'
import { RecoveryRefusal } from '../recovery/checkpoint.service'
import { closeLockedRoom } from './close-room'
import { FRAMED_OPERATIONS_KEPT } from './room-authority'

/**
 * Prazo da retomada (6.5): sessenta segundos desde a última posse confirmada do processo que caiu
 * (o contrato: "reconexão tem prazo de sessenta segundos desde a interrupção"). Passou, a sala
 * fecha com `recovery-expired`; recuperação não fabrica tempo.
 */
export const RECOVERY_WINDOW_MS = 60_000

/**
 * Quanto antes de "agora" a drenagem marca o fim da posse solta (6.6, MP-24). Cada nó decide a
 * posse no próprio relógio e só fica pronto com ele a até `CLOCK_SKEW_LIMIT_MS` do banco: dois nós
 * prontos discordam em até o dobro disso. Soltar com `lease_until = agora` deixava a posse ainda
 * "viva" para o par atrasado, que recusava o repasse (staging, 25/12: `node.drain_handoff_failed`
 * duas vezes, e a sala só voltou pela varredura). Com a margem, a posse solta já venceu no relógio
 * de qualquer nó pronto.
 */
export const RELEASED_LEASE_MARGIN_MS = 2 * CLOCK_SKEW_LIMIT_MS

/** O prazo da retomada: o da primeira eleição da queda, ou 60 s desde a última posse. */
function recoveryDeadlineOf(room: { recoveryDeadline: Date | null; leaseUntil: Date }): Date {
  return (
    room.recoveryDeadline ??
    new Date(room.leaseUntil.getTime() - MULTIPLAYER_LIMITS_V1.processLeaseMs + RECOVERY_WINDOW_MS)
  )
}

/** O dono de uma sala no banco, como o roteamento (6.6) precisa. */
export interface RoomOwnership {
  roomId: string
  processId: string
  generation: number
  status: Room['status']
  leaseUntil: Date
  kernelHash: string
}

/** O que a eleição devolve: a sala é deste processo na geração nova, ou fechou, ou não é a vez. */
export type RecoveryClaim =
  | {
      kind: 'claimed'
      opened: OpenedRoom
      durableSeq: number
      durableCursor: number
      deadline: Date
    }
  | { kind: 'closed'; generation: number; cursor: number; reason: string }
  | { kind: 'busy' }

/** As linhas do diário de uma sala, para a retomada (todas as gerações). */
export interface JournalRows {
  checkpoint: (SealedBlobRow & { generation: number; seq: number }) | null
  batches: (JournalBlobRow & { generation: number; firstSeq: number; lastSeq: number })[]
  operations: { profileId: string; operationId: string }[]
  /**
   * MP-23: quando a posição durável mais nova foi gravada (o lote ou o checkpoint mais adiante),
   * no relógio do serviço. A retomada mede por ele quanto tempo a sala ficou fora do ar.
   */
  durableAt: Date | null
}

const blobColumns = (row: {
  blobRef: string
  blobHash: string
  keyId: string
  nonce: string
  tag: string
  plainBytes: number
  storedBytes: number
}): SealedBlobRow => ({
  blobRef: row.blobRef,
  blobHash: row.blobHash,
  keyId: row.keyId,
  nonce: row.nonce,
  tag: row.tag,
  plainBytes: row.plainBytes,
  storedBytes: row.storedBytes,
})

type Room = typeof rooms.$inferSelect
type RoomWork<T> = (context: RoomTransaction, room: Room) => Promise<T>

/**
 * A sala que já abriu e segue aberta no banco: se não está no Colyseus de quem pede, ela está
 * passando de processo (posse perdida, eleição, retomada) ou já está em outro. Fechada,
 * `draining` (a varredura não a retoma) ou só reservada, não.
 */
const PASSING_TO_ANOTHER_PROCESS = new Set<Room['status']>(['lobby', 'running', 'recovering'])

export interface OpenedRoom {
  readonly teamPreview?: true
  roomId: string
  generation: number
  authorProfileId: string
  hostProfileId: string
  origin: RoomOrigin
  manifest: MultiplayerManifest
  rulesHash: string
  kernelHash: string
  /** Prazo dos direitos guardado (Etapa 5.1): a sala reconfere até ele; `null` = sem prazo. */
  accessEnd: Date | null
  /** Próxima reconferência guardada (`null` = não reconfere). */
  recheckAt: Date | null
  /** Desde quando a sala está sem anfitrião (5.5); a retomada continua o mesmo prazo. */
  hostlessSince: Date | null
  /** Multiplayer na escola: a turma da sala (`null`/ausente na sala da família). */
  school?: SchoolRoomScope | null
  /** MP-45: quem abriu a sala do jogo de outro autor (`null`/ausente: o próprio autor). */
  opener?: RoomOpener | null
}

export interface ConsumedSeat {
  profileId: string
  slot: number
  seatEpoch: number
}

const refuse = (code: ConstructorParameters<typeof RoomRefusal>[0]): never => {
  throw new RoomRefusal(code)
}

/**
 * O que o processo dono de uma sala (MP-18) grava: a abertura, a posse renovada, o começo da
 * partida, quem entra, cai, volta e sai, e o fim. Cada escrita confere a geração e o processo:
 * sala que mudou de dono não aceita mais nada deste processo.
 */
export class RoomRuntimeStore implements JournalStore {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      clock: () => Date
      processId: string
      stagingRenewal?: boolean
    },
  ) {}

  // O commit local pode estar à espera do WAL ainda com a trava do autor.
  // Em staging, o próximo lote/ponteiro da mesma sala aguarda fora do pool.
  // A renovação entra de imediato (tem prazo próprio). Nenhuma chamada ao R2,
  // captura do kernel ou solicitação da tela entra nesta espera.
  readonly #writing = new Map<string, Promise<void>>()

  private writeRoom<T>(roomId: string, work: RoomWork<T>, renewal?: 'staging-renewal'): Promise<T> {
    if (!this.deps.stagingRenewal) return this.inRoom(roomId, work)
    const key = roomId.toLowerCase()
    const previous = this.#writing.get(key)
    const run = () => this.inRoom(roomId, work, renewal)
    const result = previous && !renewal ? previous.then(run) : run()
    // Só a barreira absorve a falha. O chamador recebe o resultado da própria
    // transação e a próxima confere posse, geração e posição no banco de novo.
    const finished = result.then(
      () => undefined,
      () => undefined,
    )
    const barrier =
      previous && renewal ? Promise.all([previous, finished]).then(() => undefined) : finished
    this.#writing.set(key, barrier)
    void barrier.then(() => {
      if (this.#writing.get(key) === barrier) this.#writing.delete(key)
    })
    return result
  }

  private async scope(roomId: string) {
    const [room] = await this.deps.db
      .select({
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
      })
      .from(rooms)
      .where(eq(rooms.id, roomId.toLowerCase()))
    return room ?? null
  }

  /**
   * A sala travada no escopo de agora: a vez de anfitrião que passa no meio (`transferHost`) não faz
   * a sala parecer sumida para a escrita do processo dono (`withCurrentRoomScope`). A troca que
   * continua a cada tentativa é passageira: `SERVICE_UNAVAILABLE`, que a posse trata como falha de
   * renovação (não como posse perdida).
   */
  private async inRoom<T>(
    roomId: string,
    work: RoomWork<T>,
    renewal?: 'staging-renewal',
  ): Promise<T> {
    const result = await withCurrentRoomScope(this.deps.db, roomId, work, renewal)
    if (result.kind === 'locked') return result.value
    return refuse(result.kind === 'moving' ? 'SERVICE_UNAVAILABLE' : 'INVITE_INVALID')
  }

  /** De quem é a reserva ainda válida desta sala e geração (leitura, sem consumir). */
  async reservationOwner(input: {
    roomId: string
    generation: number
    reservationId: string
  }): Promise<string | null> {
    const [row] = await this.deps.db
      .select({ profileId: roomParticipants.profileId })
      .from(roomParticipants)
      .innerJoin(rooms, eq(rooms.id, roomParticipants.roomId))
      .where(
        and(
          eq(roomParticipants.roomId, input.roomId.toLowerCase()),
          eq(roomParticipants.reservationId, input.reservationId.toLowerCase()),
          inArray(roomParticipants.status, ['reserved', 'connected']),
          gt(roomParticipants.reservationUntil, this.deps.clock()),
          eq(rooms.generation, input.generation),
          eq(rooms.processId, this.deps.processId),
        ),
      )
    return row?.profileId ?? null
  }

  /** A sala reservada por este processo abre: passa a `lobby` e a posse começa a contar. */
  open(roomId: string): Promise<OpenedRoom> {
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      // Só a reserva nova abre. Sala que já abriu e não está no Colyseus deste processo (cercada
      // pela posse que não renovou, ou já de outro processo) volta só pela retomada, com geração
      // nova: nunca revive na mesma geração. Até a eleição, a recusa é passageira, e a admissão
      // seguinte descobre a geração nova (ou que a sala acabou). Na staging de 31/12/2026, o
      // processo vivo que tinha perdido a posse respondia `STALE_GENERATION` à volta de quem
      // jogava, a tela encerrava a sessão e a sala retomada fechava vazia
      // (`docs/qa/multiplayer/SALA-REDEPLOY-20261231.md`).
      if (PASSING_TO_ANOTHER_PROCESS.has(room.status)) return refuse('SERVICE_UNAVAILABLE')
      if (room.processId !== this.deps.processId) return refuse('STALE_GENERATION')
      if (room.status !== 'reserved' || room.leaseUntil <= now) return refuse('STALE_GENERATION')
      const opened = await new RoomRepository(context).transition({
        roomId: room.id,
        generation: room.generation,
        processId: room.processId,
        from: 'reserved',
        to: 'lobby',
        now,
        leaseUntil: new Date(now.getTime() + MULTIPLAYER_LIMITS_V1.processLeaseMs),
      })
      if (!opened) return refuse('STALE_GENERATION')
      return {
        roomId: room.id,
        generation: room.generation,
        authorProfileId: room.authorProfileId,
        hostProfileId: room.hostProfileId,
        origin: roomOriginOf(room),
        ...(room.policyVersion === TEAM_PREVIEW_HOSTING_POLICY_VERSION
          ? { teamPreview: true as const }
          : {}),
        manifest: room.manifest,
        rulesHash: room.rulesHash,
        kernelHash: room.kernelHash,
        accessEnd: room.accessEnd,
        recheckAt: room.rightsRecheckAt,
        hostlessSince: room.hostlessSince,
        school: roomSchoolOf(room),
        opener: roomOpenerOf(room),
      }
    })
  }

  /** Renova a posse. `false`: a sala não é mais deste processo nesta geração. */
  renew(roomId: string, generation: number): Promise<boolean> {
    return this.writeRoom(
      roomId,
      async (context, room) => {
        const now = this.deps.clock()
        if (room.generation !== generation || room.processId !== this.deps.processId) return false
        const renewed = await new RoomRepository(context).renewLease({
          roomId: room.id,
          generation,
          processId: this.deps.processId,
          now,
          leaseUntil: new Date(now.getTime() + MULTIPLAYER_LIMITS_V1.processLeaseMs),
        })
        return renewed !== null
      },
      'staging-renewal',
    ).catch((error) => {
      // A vez de anfitrião passando a cada tentativa não diz nada da posse: falha passageira.
      if (error instanceof RoomRefusal && error.code !== 'SERVICE_UNAVAILABLE') return false
      throw error
    })
  }

  /** A primeira partida começa: `lobby` → `running`. Os recomeços não mudam o estado da sala. */
  markRunning(roomId: string, generation: number): Promise<void> {
    return this.inRoom(roomId, async (context, room) => {
      if (room.generation !== generation || room.processId !== this.deps.processId)
        return refuse('STALE_GENERATION')
      if (room.status === 'running') return
      const moved = await new RoomRepository(context).transition({
        roomId: room.id,
        generation,
        processId: this.deps.processId,
        from: 'lobby',
        to: 'running',
        now: this.deps.clock(),
      })
      if (!moved) return refuse('STALE_GENERATION')
    })
  }

  /**
   * A conexão consome a reserva válida desta pessoa nesta sala (a borda já conferiu que a reserva
   * é dela antes de entregar a reserva de socket) e, na MESMA transação, o bilhete de upgrade
   * (MP-20): o `jti` vale uma vez, e só o processo dono grava (gatilho `room_upgrade_process_fence`).
   * Bilhete já usado: `TICKET_INVALID`, sem tocar no lugar. O uso e o prazo do bilhete são do
   * relógio do bilhete (o de parede, o mesmo da borda), que já conferiu o prazo; o lugar segue o
   * relógio da sala.
   */
  consumeFor(input: {
    roomId: string
    generation: number
    profileId: string
    ticket: { jtiHash: string; consumedAt: Date; expiresAt: Date }
  }): Promise<ConsumedSeat> {
    return this.inRoom(input.roomId, async (context, room) => {
      const now = this.deps.clock()
      if (room.generation !== input.generation || room.processId !== this.deps.processId)
        return refuse('STALE_GENERATION')
      if (room.status !== 'lobby' && room.status !== 'running') return refuse('STALE_GENERATION')
      const used = await context.db
        .insert(upgradeTicketUses)
        .values({
          jtiHash: input.ticket.jtiHash,
          roomId: room.id,
          generation: room.generation,
          profileId: input.profileId.toLowerCase(),
          processId: this.deps.processId,
          consumedAt: input.ticket.consumedAt,
          expiresAt: input.ticket.expiresAt,
        })
        .onConflictDoNothing({ target: upgradeTicketUses.jtiHash })
        .returning({ jtiHash: upgradeTicketUses.jtiHash })
      if (!used.length) return refuse('TICKET_INVALID')
      const seats = new SeatRepository(context)
      await seats.expireLapsed(room.id, now)
      const current = (await seats.participants(room.id)).find(
        (row) =>
          row.profileId === input.profileId.toLowerCase() &&
          row.reservationId !== null &&
          row.reservationUntil !== null &&
          row.reservationUntil > now,
      )
      if (!current?.reservationId) return refuse('TICKET_INVALID')
      const row = await seats.consume({
        roomId: room.id,
        reservationId: current.reservationId,
        now,
      })
      if (!row) return refuse('TICKET_INVALID')
      return { profileId: row.profileId, slot: row.slot, seatEpoch: row.seatEpoch }
    })
  }

  /** A conexão consome a reserva emitida pela borda para esta sala e esta geração. */
  consume(input: {
    roomId: string
    generation: number
    reservationId: string
  }): Promise<ConsumedSeat> {
    return this.inRoom(input.roomId, async (context, room) => {
      const now = this.deps.clock()
      if (room.generation !== input.generation || room.processId !== this.deps.processId)
        return refuse('STALE_GENERATION')
      if (room.status !== 'lobby' && room.status !== 'running') return refuse('STALE_GENERATION')
      const seats = new SeatRepository(context)
      await seats.expireLapsed(room.id, now)
      const row = await seats.consume({ roomId: room.id, reservationId: input.reservationId, now })
      if (!row) return refuse('TICKET_INVALID')
      return { profileId: row.profileId, slot: row.slot, seatEpoch: row.seatEpoch }
    })
  }

  /** Queda sem consentimento: o lugar fica guardado pelo prazo de reconexão. */
  dropped(roomId: string, profileId: string): Promise<Date | null> {
    return this.inRoom(roomId, async (context, room) => {
      if (room.processId !== this.deps.processId) return null
      const until = new Date(this.deps.clock().getTime() + MULTIPLAYER_LIMITS_V1.reconnectMs)
      const row = await new SeatRepository(context).markReconnecting({
        roomId: room.id,
        profileId,
        reconnectUntil: until,
      })
      return row ? until : null
    })
  }

  /** Saída com consentimento, ou o prazo de reconexão venceu (`lapsedOnly`). */
  left(roomId: string, profileId: string, lapsedOnly = false): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      if (room.processId !== this.deps.processId) return false
      const row = await new SeatRepository(context).leave({
        roomId: room.id,
        profileId,
        now: this.deps.clock(),
        onlyLapsedReconnect: lapsedOnly,
      })
      return row !== null
    })
  }

  /**
   * Vence reservas e reconexões fora do prazo e devolve quem ainda conta entre os quatro. A sala
   * usa para tirar do kernel quem caiu e não voltou (ou pediu o lugar e nunca conectou).
   */
  seats(
    roomId: string,
  ): Promise<
    { profileId: string; slot: number; seatEpoch: number; status: string; returning: boolean }[]
  > {
    return this.inRoom(roomId, async (context, room) => {
      if (room.processId !== this.deps.processId) return []
      const now = this.deps.clock()
      const seats = new SeatRepository(context)
      await seats.expireLapsed(room.id, now)
      return (await seats.participants(room.id))
        .filter((row) => row.status !== 'left')
        .map((row) => ({
          profileId: row.profileId,
          slot: row.slot,
          seatEpoch: row.seatEpoch,
          status: row.status,
          // Tem uma reserva válida: está voltando (ou trocando de conexão) agora.
          returning: row.reservationUntil !== null && row.reservationUntil > now,
        }))
    })
  }

  /**
   * A sala é deste processo AGORA: mesma geração, mesmo processo, aberta e com a posse no prazo,
   * conferido com a linha travada. A eleição de outro processo trava a mesma linha e só vale com a
   * posse vencida: as duas coisas nunca valem juntas. Processo zumbi (posse vencida ou geração
   * velha) não grava nada.
   */
  #owned(room: Room, generation: number, now: Date): boolean {
    return (
      room.generation === generation &&
      room.processId === this.deps.processId &&
      (room.status === 'lobby' || room.status === 'running') &&
      room.leaseUntil > now
    )
  }

  /**
   * Um lote do diário (6.5) com as ações confirmadas, na posse conferida. O lote começa logo depois
   * do último durável: repetido ou com buraco, é recusado (o diário nunca tem a mesma posição duas
   * vezes). As posições duráveis da sala sobem na mesma transação.
   */
  appendJournal(input: {
    roomId: string
    generation: number
    firstSeq: number
    lastSeq: number
    blob: JournalBlobRow
    commands: JournalCommandRow[]
  }): Promise<void> {
    return this.writeRoom(input.roomId, async (context, room) => {
      const now = this.deps.clock()
      if (!this.#owned(room, input.generation, now)) return refuse('STALE_GENERATION')
      if (input.firstSeq <= room.durableTick) throw new RecoveryRefusal('journal-repeated')
      if (input.firstSeq !== room.durableTick + 1 || input.lastSeq < input.firstSeq)
        throw new RecoveryRefusal('journal-gap')
      const cursor = room.durableCursor
      await context.db.insert(roomInputBatches).values({
        roomId: room.id,
        generation: room.generation,
        firstTick: input.firstSeq,
        lastTick: input.lastSeq,
        firstCursor: cursor,
        lastCursor: cursor + input.commands.length,
        ...blobColumns(input.blob),
        // MP-58: a cauda cifrada mora na linha (o R2 só recebe checkpoints).
        inlineBlob: input.blob.inline ?? null,
        createdAt: now,
      })
      if (input.commands.length)
        await context.db.insert(roomCommands).values(
          input.commands.map((command, index) => ({
            roomId: room.id,
            generation: room.generation,
            cursor: cursor + index + 1,
            profileId: command.profileId.toLowerCase(),
            playerSlot: command.playerSlot,
            seatEpoch: command.seatEpoch,
            operationId: command.operationId.toLowerCase(),
            tick: command.tick,
            payloadHash: command.payloadHash,
            privateJournalRef: input.blob.blobRef,
          })),
        )
      const [moved] = await context.db
        .update(rooms)
        .set({
          durableTick: input.lastSeq,
          durableCursor: cursor + input.commands.length,
          updatedAt: now,
        })
        .where(and(eq(rooms.id, room.id), eq(rooms.generation, room.generation)))
        .returning({ id: rooms.id })
      if (!moved) return refuse('STALE_GENERATION')
    })
  }

  /**
   * O checkpoint (6.5): o objeto já foi gravado e relido; aqui o ponteiro avança, na posse
   * conferida. Fica depois do diário durável (nunca atrás do último checkpoint).
   */
  recordCheckpoint(input: {
    roomId: string
    generation: number
    seq: number
    blob: SealedBlobRow
  }): Promise<void> {
    return this.writeRoom(input.roomId, async (context, room) => {
      const now = this.deps.clock()
      if (!this.#owned(room, input.generation, now)) return refuse('STALE_GENERATION')
      const [latest] = await context.db
        .select({ tick: roomCheckpoints.tick })
        .from(roomCheckpoints)
        .where(eq(roomCheckpoints.roomId, room.id))
        .orderBy(desc(roomCheckpoints.tick))
        .limit(1)
      if (latest && input.seq <= latest.tick) throw new RecoveryRefusal('journal-repeated')
      await context.db.insert(roomCheckpoints).values({
        roomId: room.id,
        generation: room.generation,
        cursor: room.durableCursor,
        tick: input.seq,
        rulesHash: room.rulesHash,
        kernelHash: room.kernelHash,
        ...input.blob,
        createdAt: now,
      })
      const [moved] = await context.db
        .update(rooms)
        .set({
          checkpointCursor: room.durableCursor,
          durableTick: Math.max(room.durableTick, input.seq),
          updatedAt: now,
        })
        .where(and(eq(rooms.id, room.id), eq(rooms.generation, room.generation)))
        .returning({ id: rooms.id })
      if (!moved) return refuse('STALE_GENERATION')
    })
  }

  /**
   * A eleição da retomada (6.5, MP-23): só com a posse vencida, a geração esperada e outro
   * processo. Na mesma transação: geração nova (o gatilho exige +1 e processo novo), o prazo da
   * retomada (o da primeira eleição desta queda vale até o fim) e quem jogava passa a "voltando"
   * até o prazo. Dois candidatos travam a mesma linha: o segundo encontra a geração nova e sai.
   * Prazo vencido: a sala fecha com motivo.
   */
  claimRecovery(roomId: string, expectedGeneration: number): Promise<RecoveryClaim> {
    return this.inRoom(roomId, async (context, room): Promise<RecoveryClaim> => {
      const now = this.deps.clock()
      if (
        room.generation !== expectedGeneration ||
        !['lobby', 'running', 'recovering'].includes(room.status) ||
        room.leaseUntil > now
      )
        return { kind: 'busy' }
      const deadline = recoveryDeadlineOf(room)
      if (deadline <= now) {
        await closeLockedRoom(context, room, 'recovery-expired', now)
        return {
          kind: 'closed',
          generation: room.generation,
          cursor: room.durableCursor,
          reason: 'recovery-expired',
        }
      }
      // A geração nova exige outro processo (gatilho `room_process_fence`): o próprio processo que
      // perdeu a posse não se elege; outro processo retoma, ou o prazo fecha a sala.
      if (room.processId === this.deps.processId) return { kind: 'busy' }
      const [claimed] = await context.db
        .update(rooms)
        .set({
          status: 'recovering',
          generation: room.generation + 1,
          processId: this.deps.processId,
          leaseUntil: new Date(now.getTime() + MULTIPLAYER_LIMITS_V1.processLeaseMs),
          recoveryDeadline: deadline,
          updatedAt: now,
        })
        .where(
          and(
            eq(rooms.id, room.id),
            eq(rooms.generation, room.generation),
            eq(rooms.processId, room.processId),
          ),
        )
        .returning()
      if (!claimed) return { kind: 'busy' }
      const seats = new SeatRepository(context)
      await seats.expireLapsed(room.id, now)
      for (const row of await seats.participants(room.id))
        if (row.status === 'connected')
          await seats.markReconnecting({
            roomId: room.id,
            profileId: row.profileId,
            reconnectUntil: deadline,
          })
      return {
        kind: 'claimed',
        opened: {
          roomId: claimed.id,
          generation: claimed.generation,
          authorProfileId: claimed.authorProfileId,
          hostProfileId: claimed.hostProfileId,
          origin: roomOriginOf(claimed),
          ...(claimed.policyVersion === TEAM_PREVIEW_HOSTING_POLICY_VERSION
            ? { teamPreview: true as const }
            : {}),
          manifest: claimed.manifest,
          rulesHash: claimed.rulesHash,
          kernelHash: claimed.kernelHash,
          accessEnd: claimed.accessEnd,
          recheckAt: claimed.rightsRecheckAt,
          hostlessSince: claimed.hostlessSince,
          school: roomSchoolOf(claimed),
        },
        durableSeq: claimed.durableTick,
        durableCursor: claimed.durableCursor,
        deadline,
      }
    })
  }

  /** O diário da sala para a retomada: o último checkpoint e os lotes depois dele. */
  async journalRows(roomId: string): Promise<JournalRows> {
    const id = roomId.toLowerCase()
    const [checkpoint] = await this.deps.db
      .select()
      .from(roomCheckpoints)
      .where(eq(roomCheckpoints.roomId, id))
      .orderBy(desc(roomCheckpoints.tick), desc(roomCheckpoints.generation))
      .limit(1)
    const after = checkpoint?.tick ?? 0
    const batches = await this.deps.db
      .select()
      .from(roomInputBatches)
      .where(and(eq(roomInputBatches.roomId, id), gt(roomInputBatches.lastTick, after)))
      .orderBy(asc(roomInputBatches.firstTick), asc(roomInputBatches.generation))
    // MP-58: só as últimas ações (a deduplicação da sala lembra as mesmas); em ordem de entrada.
    const recent = await this.deps.db
      .select({ profileId: roomCommands.profileId, operationId: roomCommands.operationId })
      .from(roomCommands)
      .where(eq(roomCommands.roomId, id))
      .orderBy(desc(roomCommands.cursor), desc(roomCommands.generation))
      .limit(FRAMED_OPERATIONS_KEPT)
    const operations = recent.reverse()
    // O ponto durável mais adiante: o último lote, ou o checkpoint quando não há lote depois dele.
    const latest = batches.reduce<{ seq: number; at: Date } | null>(
      (best, batch) =>
        !best || batch.lastTick > best.seq ? { seq: batch.lastTick, at: batch.createdAt } : best,
      checkpoint ? { seq: checkpoint.tick, at: checkpoint.createdAt } : null,
    )
    return {
      checkpoint: checkpoint
        ? { ...blobColumns(checkpoint), generation: checkpoint.generation, seq: checkpoint.tick }
        : null,
      batches: batches.map((batch) => ({
        ...blobColumns(batch),
        inline: batch.inlineBlob ?? null,
        generation: batch.generation,
        firstSeq: batch.firstTick,
        lastSeq: batch.lastTick,
      })),
      operations,
      durableAt: latest?.at ?? null,
    }
  }

  /**
   * A retomada terminou (estado conferido): `recovering` → `lobby`/`running` com a posse renovada.
   * Depois do prazo, a sala fecha com motivo e nada reabre (`false`).
   */
  finishRecovery(roomId: string, generation: number, to: 'lobby' | 'running'): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      if (
        room.generation !== generation ||
        room.processId !== this.deps.processId ||
        room.status !== 'recovering'
      )
        return false
      if (room.recoveryDeadline && room.recoveryDeadline <= now) {
        await closeLockedRoom(context, room, 'recovery-expired', now)
        return false
      }
      const [moved] = await context.db
        .update(rooms)
        .set({
          status: to,
          leaseUntil: new Date(now.getTime() + MULTIPLAYER_LIMITS_V1.processLeaseMs),
          recoveryDeadline: null,
          updatedAt: now,
        })
        .where(
          and(
            eq(rooms.id, room.id),
            eq(rooms.generation, generation),
            eq(rooms.processId, this.deps.processId),
            eq(rooms.status, 'recovering'),
          ),
        )
        .returning({ id: rooms.id })
      return moved !== undefined
    })
  }

  /** A retomada não reproduziu a partida: a sala fecha com o motivo (terminal). */
  failRecovery(roomId: string, generation: number, reason: RoomCloseReason): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      if (
        room.status === 'closed' ||
        room.generation !== generation ||
        room.processId !== this.deps.processId
      )
        return false
      await closeLockedRoom(context, room, reason, this.deps.clock())
      return true
    })
  }

  /**
   * Quem é o dono da sala agora (6.6, MP-24): leitura sem trava, para rotear o socket e as rotas
   * que só o processo dono atende. A decisão de escrita continua nas transações com a linha travada.
   */
  async ownership(roomId: string): Promise<RoomOwnership | null> {
    const [room] = await this.deps.db
      .select({
        roomId: rooms.id,
        processId: rooms.processId,
        generation: rooms.generation,
        status: rooms.status,
        leaseUntil: rooms.leaseUntil,
        kernelHash: rooms.kernelHash,
      })
      .from(rooms)
      .where(eq(rooms.id, roomId.toLowerCase()))
    return room ?? null
  }

  /**
   * A drenagem (6.6) solta a posse deste processo na hora, depois do diário e do checkpoint: a
   * sala continua aberta (nada é fechado nem devolvido) e outro processo compatível a elege com
   * geração nova, como numa queda, só que sem esperar a posse vencer. A posse sai vencida desde
   * `RELEASED_LEASE_MARGIN_MS` atrás: vencida para qualquer nó pronto, qualquer que seja o relógio.
   */
  release(roomId: string, generation: number): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      if (
        room.generation !== generation ||
        room.processId !== this.deps.processId ||
        (room.status !== 'lobby' && room.status !== 'running')
      )
        return false
      const released = await new RoomRepository(context).renewLease({
        roomId: room.id,
        generation,
        processId: this.deps.processId,
        now,
        leaseUntil: new Date(now.getTime() - RELEASED_LEASE_MARGIN_MS),
      })
      return released !== null
    })
  }

  /**
   * A sala sem dono que nenhum nó desta versão pode retomar (outro kernel, 6.6) fecha quando o
   * prazo da retomada passa: nunca é convertida. `true` se fechou agora.
   */
  expireRecovery(roomId: string, generation: number): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      if (
        room.generation !== generation ||
        !['lobby', 'running', 'recovering'].includes(room.status) ||
        room.leaseUntil > now ||
        recoveryDeadlineOf(room) > now
      )
        return false
      await closeLockedRoom(context, room, 'recovery-expired', now)
      return true
    })
  }

  /**
   * Passa a vez de anfitrião (5.3c) quando quem hospeda sai de vez: a pessoa conectada há mais
   * tempo (`joinedAt`, depois `profileId`), que não é convidado gratuito (5.4, sessão `guest`),
   * que não foi expulsa e não hospeda outra sala (a vaga de
   * anfitrião acompanha a sala em cascata; a chave primária barra quem já hospeda). Autor, slot e
   * cota não mudam. Só conta quem a sala tem conectado agora (`present`): o banco pode ainda não
   * ter a saída de quem acabou de sair.
   * - `none`: ninguém elegível (a sala fica sem anfitrião e fecha no prazo);
   * - `stale`: a sala mudou (outra geração ou dono, ou quem hospedava ainda tem lugar): a sala
   *   confere de novo depois, sem contar o prazo.
   */
  async transferHost(
    roomId: string,
    generation: number,
    departing: string,
    present: readonly string[],
  ): Promise<{ kind: 'transferred'; profileId: string } | { kind: 'none' } | { kind: 'stale' }> {
    const leaving = departing.toLowerCase()
    const eligible = [...new Set(present.map((id) => id.toLowerCase()))].filter(
      (id) => id !== leaving,
    )
    if (!eligible.length) return { kind: 'none' }
    const known = await this.scope(roomId)
    if (!known || known.hostProfileId !== leaving) return { kind: 'stale' }
    const candidates = await this.deps.db
      .select({ profileId: roomParticipants.profileId })
      .from(roomParticipants)
      .where(
        and(
          eq(roomParticipants.roomId, roomId.toLowerCase()),
          eq(roomParticipants.status, 'connected'),
          inArray(roomParticipants.profileId, eligible),
          // 5.4: o convidado gratuito nunca recebe a vez de anfitrião.
          or(isNull(roomParticipants.sessionKind), ne(roomParticipants.sessionKind, 'guest')),
        ),
      )
      .orderBy(asc(roomParticipants.joinedAt), asc(roomParticipants.profileId))
      .limit(4)
    for (const { profileId } of candidates) {
      const next = await withRoomTransaction(
        this.deps.db,
        roomAuthorScope(known, [known.hostProfileId, profileId]),
        async (context) => {
          const room = await context.lockRoom(roomId.toLowerCase())
          if (
            !room ||
            room.hostProfileId !== leaving ||
            room.generation !== generation ||
            room.processId !== this.deps.processId ||
            (room.status !== 'lobby' && room.status !== 'running')
          )
            return 'stop' as const
          // Quem hospedava ainda tem lugar (a saída não gravou ou está voltando): não passa a vez.
          const [still] = await context.db
            .select({ status: roomParticipants.status })
            .from(roomParticipants)
            .where(
              and(eq(roomParticipants.roomId, room.id), eq(roomParticipants.profileId, leaving)),
            )
          if (still && still.status !== 'left') return 'stop' as const
          const [seat] = await context.db
            .select({ status: roomParticipants.status, sessionKind: roomParticipants.sessionKind })
            .from(roomParticipants)
            .where(
              and(eq(roomParticipants.roomId, room.id), eq(roomParticipants.profileId, profileId)),
            )
          const [blocked] = await context.db
            .select({ profileId: roomBlocks.profileId })
            .from(roomBlocks)
            .where(and(eq(roomBlocks.roomId, room.id), eq(roomBlocks.profileId, profileId)))
          const [hosting] = await context.db
            .select({ roomId: hostRoomLeases.roomId })
            .from(hostRoomLeases)
            .where(eq(hostRoomLeases.hostProfileId, profileId))
          // Revisão da 5.3b: quem entrou como outra família (pela aprovação do responsável dela ou
          // pelo vínculo de confiança) nunca hospeda: quem hospeda lê os pedidos e o "Na sala" com o
          // nome de quem é da família, e o vínculo de confiança vale para a sala de quem hospeda.
          const [otherFamily] = await context.db
            .select({ id: admissionRequests.id })
            .from(admissionRequests)
            .where(
              and(
                eq(admissionRequests.roomId, room.id),
                eq(admissionRequests.profileId, profileId),
                inArray(admissionRequests.guardianVia, ['guardian', 'trusted_link']),
              ),
            )
            .limit(1)
          if (
            seat?.status !== 'connected' ||
            seat.sessionKind === 'guest' ||
            otherFamily ||
            blocked ||
            hosting
          )
            return 'skip' as const
          await context.db
            .update(rooms)
            .set({ hostProfileId: profileId, hostlessSince: null, updatedAt: this.deps.clock() })
            .where(and(eq(rooms.id, room.id), eq(rooms.generation, generation)))
          return profileId
        },
      )
      if (next === 'stop') return { kind: 'stale' }
      if (next !== 'skip') return { kind: 'transferred', profileId: next }
    }
    return { kind: 'none' }
  }

  /**
   * Grava (ou apaga, com `null`) desde quando a sala está sem anfitrião (5.5). Vale só para quem
   * hospeda (`hostProfileId`) nesta geração e processo. Grava o valor exato: a sala manda um começo
   * só por episódio, e um episódio novo não herda o começo do anterior.
   * `false`: a sala mudou (outro anfitrião, geração ou dono) e nada foi gravado.
   */
  markHostless(
    roomId: string,
    generation: number,
    hostProfileId: string,
    since: Date | null,
  ): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      if (
        room.generation !== generation ||
        room.processId !== this.deps.processId ||
        room.hostProfileId !== hostProfileId.toLowerCase() ||
        (room.status !== 'lobby' && room.status !== 'running')
      )
        return false
      if (since?.getTime() === room.hostlessSince?.getTime()) return true
      await context.db
        .update(rooms)
        .set({ hostlessSince: since, updatedAt: this.deps.clock() })
        .where(and(eq(rooms.id, room.id), eq(rooms.generation, generation)))
      return true
    })
  }

  /**
   * Guarda o prazo renovado pela reconferência dos direitos. `false`: a sala não é mais deste
   * processo nesta geração (quem a tiver reconfere de novo).
   */
  extendAccess(
    roomId: string,
    generation: number,
    decision: {
      accessEnd: Date | null
      recheckAt: Date | null
      rightsEpoch: number
      policyVersion: number
    },
  ): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      if (room.generation !== generation || room.processId !== this.deps.processId) return false
      const extended = await new RoomRepository(context).extendAccess({
        roomId: room.id,
        generation,
        processId: this.deps.processId,
        now: this.deps.clock(),
        accessEnd: decision.accessEnd,
        recheckAt: decision.recheckAt,
        rightsEpoch: decision.rightsEpoch,
        policyVersion: decision.policyVersion,
      })
      return extended !== null
    })
  }

  /** O fim da sala por este processo: todos saem, slot e vaga de anfitrião voltam. */
  close(roomId: string, generation: number, reason: RoomCloseReason): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      if (room.status === 'closed') return false
      if (room.generation !== generation || room.processId !== this.deps.processId) return false
      await closeLockedRoom(context, room, reason, this.deps.clock())
      return true
    })
  }
}
