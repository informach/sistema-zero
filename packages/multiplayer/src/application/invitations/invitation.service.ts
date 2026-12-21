import { createHash, randomUUID } from 'node:crypto'
import { TEAM_ROLES } from '@sistemazero/core/identity'
import type { HostingSession } from '@sistemazero/core/multiplayer/hosting-decision'
import {
  ADMISSION_REQUEST_TTL_MS,
  type AdmissionRequestView,
  INVITATION_IDLE_MS,
  INVITATION_MAX_MS,
  InvitationCodeSchema,
  type InvitationIssued,
  type InvitationResolved,
  MAX_PENDING_ADMISSIONS_PER_ROOM,
  newInvitationCode,
  type PendingAdmissions,
  RoomReportSchema,
} from '@sistemazero/core/multiplayer/invitation'
import { and, desc, eq, gt, inArray, isNull, lte, ne, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { MultiplayerActor } from '../../domain/actor'
import type { HostingPolicy } from '../../domain/ports/hosting-policy.port'
import { RoomRefusal } from '../../domain/room-refusal'
import {
  admissionRequests,
  reports,
  roomBlocks,
  roomInvitations,
  roomParticipants,
  rooms,
} from '../../infrastructure/persistence/drizzle/schema'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import {
  type MultiplayerDatabase,
  type RoomTransaction,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'

const TEAM = new Set<string>(TEAM_ROLES)
const MAX_OPEN_REPORTS_PER_ROOM = 3
const MAX_REPORTS_PER_DAY = 10
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')
const uuid = z.uuid()
const refuse = (code: ConstructorParameters<typeof RoomRefusal>[0]): never => {
  throw new RoomRefusal(code)
}
/** Salas que ainda recebem gente: a reservada (abrindo), o saguão e a partida. */
const OPEN = ['reserved', 'lobby', 'running'] as const
type Room = typeof rooms.$inferSelect

/**
 * Convites fechados e pedidos de entrada (Etapa 5.3a, MP-19). Quem hospeda gera o código (um por
 * sala: gerar outro revoga o anterior) e decide cada pedido. Conhecer o código só deixa PEDIR. Nesta
 * etapa só pede quem é da mesma conta da sala (a família); as outras famílias e os convidados entram
 * com a aprovação do responsável (5.3b). A decisão de participar (chave dos pais, limite do dia) é
 * da `HostingPolicy`, conferida no pedido e de novo no lugar.
 */
export class InvitationService {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      policy: Pick<HostingPolicy, 'authorizeParticipation'>
      clock: () => Date
    },
  ) {}

  /** Só quem hospeda gera o convite da sala aberta; o anterior deixa de valer na hora. */
  async issue(actor: MultiplayerActor, rawRoomId: string): Promise<InvitationIssued> {
    const roomId = this.roomIdOf(rawRoomId)
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      this.assertHost(actor, room)
      if (!this.open(room, now)) return refuse('STALE_GENERATION')
      await context.db
        .update(roomInvitations)
        .set({ revokedAt: now })
        .where(and(eq(roomInvitations.roomId, room.id), isNull(roomInvitations.revokedAt)))
      // Os pedidos que ainda esperam, feitos pelo convite anterior, caem junto (código vazado não
      // deixa pedido aprovável). Quem já foi aprovado segue: tirar alguém é a expulsão (5.3c).
      await context.db
        .update(admissionRequests)
        .set({ status: 'revoked', decidedAt: now })
        .where(and(eq(admissionRequests.roomId, room.id), eq(admissionRequests.status, 'pending')))
      const code = newInvitationCode()
      const id = randomUUID()
      const expiresAt = new Date(now.getTime() + INVITATION_IDLE_MS)
      await context.db.insert(roomInvitations).values({
        id,
        roomId: room.id,
        tokenHash: sha256(code),
        issuerProfileId: actor.subjectId.toLowerCase(),
        recipientProfileId: null,
        scopeKind: 'closed',
        scopeId: null,
        createdAt: now,
        expiresAt,
      })
      return { invitation: { id, code, expiresAt: expiresAt.toISOString() } }
    })
  }

  /** O mínimo para quem recebeu o código. Inválido, vencido ou de sala fechada: a mesma recusa. */
  async resolve(rawCode: unknown): Promise<InvitationResolved> {
    const found = await this.validInvitation(rawCode)
    return {
      invitation: { audience: found.room.audience, expiresAt: found.expiresAt.toISOString() },
    }
  }

  /**
   * Pede a entrada pela sessão de quem pede (nunca por um id do corpo). Repetir o pedido enquanto o
   * anterior espera devolve o mesmo pedido.
   */
  async request(actor: MultiplayerActor, rawCode: unknown): Promise<AdmissionRequestView> {
    const found = await this.validInvitation(rawCode)
    const profileId = actor.subjectId.toLowerCase()
    // Quem hospeda não pede para entrar na própria sala.
    if (profileId === found.room.hostProfileId) return refuse('INVITE_INVALID')
    // 5.3a: só a própria família (a mesma conta da sala). As outras famílias, na 5.3b.
    if (actor.accountId.toLowerCase() !== found.room.authorAccountId)
      return refuse('PARENT_PERMISSION_REQUIRED')
    const now = this.deps.clock()
    const decision = await this.deps.policy.authorizeParticipation({ actor, now })
    if (!decision.allowed) return refuse(decision.reason)
    return this.inRoom(found.room.id, async (context, room) => {
      const at = this.deps.clock()
      if (!this.open(room, at)) return refuse('INVITE_INVALID')
      // O convite pode ter girado entre a leitura e o lock: confere de novo, já com a sala presa.
      const [invitation] = await context.db
        .select()
        .from(roomInvitations)
        .where(
          and(
            eq(roomInvitations.id, found.id),
            isNull(roomInvitations.revokedAt),
            gt(roomInvitations.expiresAt, at),
          ),
        )
      if (!invitation) return refuse('INVITE_INVALID')
      // Quem foi expulso desta sala não pede de novo (a resposta é a do convite inválido).
      const [blocked] = await context.db
        .select({ profileId: roomBlocks.profileId })
        .from(roomBlocks)
        .where(and(eq(roomBlocks.roomId, room.id), eq(roomBlocks.profileId, profileId)))
      if (blocked) return refuse('INVITE_INVALID')
      await this.expirePending(context, room.id, at)
      const [existing] = await context.db
        .select()
        .from(admissionRequests)
        .where(
          and(
            eq(admissionRequests.roomId, room.id),
            eq(admissionRequests.profileId, profileId),
            inArray(admissionRequests.status, ['pending', 'approved']),
          ),
        )
        .orderBy(desc(admissionRequests.createdAt))
        .limit(1)
      if (existing) return this.view(existing, room)
      const pending = await context.db
        .select({ id: admissionRequests.id })
        .from(admissionRequests)
        .where(and(eq(admissionRequests.roomId, room.id), eq(admissionRequests.status, 'pending')))
      if (pending.length >= MAX_PENDING_ADMISSIONS_PER_ROOM) return refuse('RATE_LIMITED')
      const [created] = await context.db
        .insert(admissionRequests)
        .values({
          id: randomUUID(),
          roomId: room.id,
          profileId,
          invitationId: invitation.id,
          status: 'pending',
          displayLabel: labelOf(actor),
          participantAccountId: actor.accountId.toLowerCase(),
          participantAudience: actor.edge?.['x-auth-kids-context'] !== undefined ? 'kids' : 'adult',
          participantTeam: TEAM.has(actor.role),
          createdAt: at,
          expiresAt: new Date(at.getTime() + ADMISSION_REQUEST_TTL_MS),
        })
        .returning()
      // Uso do convite: a inatividade recomeça, sem passar do teto de 7 dias desde a criação.
      const ceiling = invitation.createdAt.getTime() + INVITATION_MAX_MS
      await context.db
        .update(roomInvitations)
        .set({ expiresAt: new Date(Math.min(at.getTime() + INVITATION_IDLE_MS, ceiling)) })
        .where(eq(roomInvitations.id, invitation.id))
      return this.view(created as typeof admissionRequests.$inferSelect, room)
    })
  }

  /** O pedido visto por quem pediu (e só por quem pediu). */
  async status(actor: MultiplayerActor, rawRequestId: string): Promise<AdmissionRequestView> {
    const parsed = uuid.safeParse(rawRequestId)
    if (!parsed.success) return refuse('INVITE_INVALID')
    const [row] = await this.deps.db
      .select({ request: admissionRequests, room: rooms })
      .from(admissionRequests)
      .innerJoin(rooms, eq(rooms.id, admissionRequests.roomId))
      .where(eq(admissionRequests.id, parsed.data.toLowerCase()))
    if (!row || row.request.profileId !== actor.subjectId.toLowerCase())
      return refuse('INVITE_INVALID')
    const now = this.deps.clock()
    const request =
      row.request.status === 'pending' && row.request.expiresAt <= now
        ? { ...row.request, status: 'expired' as const }
        : row.request
    return this.view(request, row.room)
  }

  /** Os pedidos esperando, só para quem hospeda. */
  async pending(actor: MultiplayerActor, rawRoomId: string): Promise<PendingAdmissions> {
    const roomId = this.roomIdOf(rawRoomId)
    const [room] = await this.deps.db.select().from(rooms).where(eq(rooms.id, roomId))
    if (!room) return refuse('INVITE_INVALID')
    this.assertHost(actor, room)
    const now = this.deps.clock()
    const rows = await this.deps.db
      .select()
      .from(admissionRequests)
      .where(
        and(
          eq(admissionRequests.roomId, room.id),
          eq(admissionRequests.status, 'pending'),
          gt(admissionRequests.expiresAt, now),
        ),
      )
      .orderBy(admissionRequests.createdAt)
      .limit(MAX_PENDING_ADMISSIONS_PER_ROOM)
    return {
      requests: rows.map((row) => ({
        id: row.id,
        label: row.displayLabel ?? 'Pessoa da família',
        createdAt: row.createdAt.toISOString(),
      })),
    }
  }

  /** Quem hospeda aprova ou recusa um pedido que ainda espera, registrando a decisão. */
  async decide(
    actor: MultiplayerActor,
    rawRoomId: string,
    rawRequestId: string,
    decision: 'approve' | 'deny',
  ): Promise<AdmissionRequestView> {
    if (decision !== 'approve' && decision !== 'deny') return refuse('RULES_INVALID')
    const roomId = this.roomIdOf(rawRoomId)
    const requestId = uuid.safeParse(rawRequestId)
    if (!requestId.success) return refuse('INVITE_INVALID')
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      this.assertHost(actor, room)
      if (!this.open(room, now)) return refuse('STALE_GENERATION')
      await this.expirePending(context, room.id, now)
      const [request] = await context.db
        .select()
        .from(admissionRequests)
        .where(
          and(
            eq(admissionRequests.id, requestId.data.toLowerCase()),
            eq(admissionRequests.roomId, room.id),
          ),
        )
      if (!request) return refuse('INVITE_INVALID')
      // Decisão repetida devolve o resultado guardado; um pedido já fechado não muda.
      if (request.status !== 'pending') return this.view(request, room)
      // O convite do pedido precisa valer ainda (girado ou vencido: o pedido cai).
      const [invitation] = request.invitationId
        ? await context.db
            .select({ id: roomInvitations.id })
            .from(roomInvitations)
            .where(
              and(
                eq(roomInvitations.id, request.invitationId),
                isNull(roomInvitations.revokedAt),
                gt(roomInvitations.expiresAt, now),
              ),
            )
        : []
      if (!invitation) {
        const [revoked] = await context.db
          .update(admissionRequests)
          .set({ status: 'revoked', decidedAt: now })
          .where(and(eq(admissionRequests.id, request.id), eq(admissionRequests.status, 'pending')))
          .returning()
        return this.view(revoked ?? request, room)
      }
      const approverAccountId = actor.accountId.toLowerCase()
      const values =
        decision === 'approve'
          ? {
              status: 'approved' as const,
              approvedByAccountId: approverAccountId,
              consentVersion: 1,
              consentHash: sha256(
                JSON.stringify([
                  'mp.admission.host.v1',
                  room.id,
                  room.generation,
                  invitation.id,
                  request.id,
                  request.profileId,
                  actor.subjectId.toLowerCase(),
                ]),
              ),
              decidedAt: now,
            }
          : { status: 'denied' as const, decidedAt: now }
      const [updated] = await context.db
        .update(admissionRequests)
        .set(values)
        .where(and(eq(admissionRequests.id, request.id), eq(admissionRequests.status, 'pending')))
        .returning()
      return this.view(updated as typeof admissionRequests.$inferSelect, room)
    })
  }

  /**
   * Expulsar (5.3c): só quem hospeda tira alguém da sala aberta. A pessoa sai do lugar, o pedido
   * dela deixa de valer, ela fica bloqueada nesta sala (não pede nem reserva de novo) e o convite
   * atual gira (um código que circulou não traz ninguém de volta). Quem chama o serviço avisa o
   * processo dono da sala, que desconecta a pessoa. Quem hospeda não se expulsa.
   */
  async kick(
    actor: MultiplayerActor,
    rawRoomId: string,
    rawProfileId: string,
  ): Promise<{ kicked: true }> {
    const roomId = this.roomIdOf(rawRoomId)
    const target = uuid.safeParse(rawProfileId)
    if (!target.success) return refuse('RULES_INVALID')
    const profileId = target.data.toLowerCase()
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      this.assertHost(actor, room)
      if (!this.open(room, now)) return refuse('STALE_GENERATION')
      // O novo anfitrião não pode expulsar o autor da sala.
      if (profileId === room.hostProfileId || profileId === room.authorProfileId)
        return refuse('RULES_INVALID')
      await context.db
        .insert(roomBlocks)
        .values({
          roomId: room.id,
          profileId,
          blockedByProfileId: room.hostProfileId,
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
            inArray(admissionRequests.status, ['pending', 'approved']),
          ),
        )
      await new SeatRepository(context).leave({ roomId: room.id, profileId, now })
      await context.db
        .update(roomInvitations)
        .set({ revokedAt: now })
        .where(and(eq(roomInvitations.roomId, room.id), isNull(roomInvitations.revokedAt)))
      return { kicked: true as const }
    })
  }

  /**
   * A situação de quem ocupa um lugar (reconferência por lugar, 5.3c):
   * - `removed`: foi expulsa desta sala (o aviso à sala pode ter se perdido; a vigia a tira);
   * - `participant`: entrou por pedido aprovado e não é da equipe (pergunta ao Members pela conta e
   *   pelo público gravados no pedido);
   * - `exempt`: anfitrião, equipe ou quem entrou sem pedido (só confere de novo o bloqueio).
   */
  async seatStanding(
    roomId: string,
    profileId: string,
  ): Promise<
    | { state: 'removed' }
    | { state: 'exempt' }
    | {
        state: 'participant'
        participant: { accountId: string; profileId: string; audience: 'kids' | 'adult' }
        /** A sessão com que a pessoa reservou o lugar pela última vez (5.5). */
        session: HostingSession | null
      }
  > {
    const room = roomId.toLowerCase()
    const person = profileId.toLowerCase()
    if (await this.blocked(room, person)) return { state: 'removed' }
    const [row] = await this.deps.db
      .select({
        accountId: admissionRequests.participantAccountId,
        audience: admissionRequests.participantAudience,
        team: admissionRequests.participantTeam,
      })
      .from(admissionRequests)
      .where(
        and(
          eq(admissionRequests.roomId, room),
          eq(admissionRequests.profileId, person),
          eq(admissionRequests.status, 'approved'),
        ),
      )
      .limit(1)
    if (!row || row.team) return { state: 'exempt' }
    // Pedido aprovado sem a identidade gravada: não dá para perguntar por ele; sai (nunca fica).
    if (!row.accountId || !row.audience) return { state: 'removed' }
    const [seat] = await this.deps.db
      .select({
        kind: roomParticipants.sessionKind,
        id: roomParticipants.sessionId,
        account: roomParticipants.sessionAccountId,
      })
      .from(roomParticipants)
      .where(
        and(
          eq(roomParticipants.roomId, room),
          eq(roomParticipants.profileId, person),
          ne(roomParticipants.status, 'left'),
        ),
      )
    return {
      state: 'participant',
      participant: { accountId: row.accountId, profileId: person, audience: row.audience },
      session:
        seat?.kind && seat.id && seat.account
          ? { kind: seat.kind, sessionId: seat.id, accountId: seat.account }
          : null,
    }
  }

  /**
   * Denunciar (5.3c): quem hospeda ou já teve lugar nesta sala registra um motivo pronto, sem texto
   * livre nem dado de outra pessoa (a equipe revê pela sala e pela hora). Limitado por pessoa: no
   * máximo 3 abertas por sala e 10 por dia.
   */
  async report(
    actor: MultiplayerActor,
    rawRoomId: string,
    rawReason: unknown,
  ): Promise<{ reported: true }> {
    const roomId = this.roomIdOf(rawRoomId)
    const reason = RoomReportSchema.shape.reason.safeParse(rawReason).data
    if (!reason) return refuse('RULES_INVALID')
    const profileId = actor.subjectId.toLowerCase()
    const [room] = await this.deps.db.select().from(rooms).where(eq(rooms.id, roomId))
    if (!room) return refuse('INVITE_INVALID')
    if (room.hostProfileId !== profileId) {
      const [seat] = await this.deps.db
        .select({ profileId: roomParticipants.profileId })
        .from(roomParticipants)
        .where(and(eq(roomParticipants.roomId, room.id), eq(roomParticipants.profileId, profileId)))
        .limit(1)
      // Quem nunca esteve na sala recebe o mesmo que uma sala inexistente.
      if (!seat) return refuse('INVITE_INVALID')
    }
    return this.deps.db.transaction(async (tx) => {
      // O limite diário vale entre salas. Serializa a contagem e o registro por denunciante.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`mp.report:${profileId}`},0))`,
      )
      const now = this.deps.clock()
      const since = new Date(now.getTime() - 24 * 60 * 60_000)
      const [counts] = await tx
        .select({
          daily: sql<number>`count(*) filter (where ${reports.createdAt} > ${since.toISOString()}::timestamptz)::int`,
          open: sql<number>`count(*) filter (where ${reports.roomId} = ${room.id} and ${reports.status} = 'open')::int`,
        })
        .from(reports)
        .where(eq(reports.reporterProfileId, profileId))
      if (
        !counts ||
        counts.daily >= MAX_REPORTS_PER_DAY ||
        counts.open >= MAX_OPEN_REPORTS_PER_ROOM
      )
        return refuse('RATE_LIMITED')
      await tx.insert(reports).values({
        id: randomUUID(),
        roomId: room.id,
        reporterProfileId: profileId,
        reason,
        status: 'open',
        correlationId: randomUUID(),
        createdAt: now,
      })
      return { reported: true as const }
    })
  }

  /** Esta pessoa foi expulsa desta sala? (o lugar recusa sem perguntar mais nada). */
  async blocked(roomId: string, profileId: string): Promise<boolean> {
    const [row] = await this.deps.db
      .select({ profileId: roomBlocks.profileId })
      .from(roomBlocks)
      .where(
        and(
          eq(roomBlocks.roomId, roomId.toLowerCase()),
          eq(roomBlocks.profileId, profileId.toLowerCase()),
        ),
      )
      .limit(1)
    return Boolean(row)
  }

  /** Há pedido aprovado desta pessoa nesta sala? (o lugar confere, junto com a decisão atual). */
  async admitted(roomId: string, profileId: string): Promise<boolean> {
    const [row] = await this.deps.db
      .select({ id: admissionRequests.id })
      .from(admissionRequests)
      .where(
        and(
          eq(admissionRequests.roomId, roomId.toLowerCase()),
          eq(admissionRequests.profileId, profileId.toLowerCase()),
          eq(admissionRequests.status, 'approved'),
        ),
      )
      .limit(1)
    return Boolean(row)
  }

  private async validInvitation(rawCode: unknown) {
    const code = InvitationCodeSchema.safeParse(rawCode)
    if (!code.success) return refuse('INVITE_INVALID')
    const now = this.deps.clock()
    const [row] = await this.deps.db
      .select({ invitation: roomInvitations, room: rooms })
      .from(roomInvitations)
      .innerJoin(rooms, eq(rooms.id, roomInvitations.roomId))
      .where(
        and(
          eq(roomInvitations.tokenHash, sha256(code.data)),
          isNull(roomInvitations.revokedAt),
          gt(roomInvitations.expiresAt, now),
        ),
      )
    if (!row || !this.open(row.room, now)) return refuse('INVITE_INVALID')
    return { id: row.invitation.id, expiresAt: row.invitation.expiresAt, room: row.room }
  }

  private async expirePending(context: RoomTransaction, roomId: string, now: Date) {
    await context.db
      .update(admissionRequests)
      .set({ status: 'expired', decidedAt: now })
      .where(
        and(
          eq(admissionRequests.roomId, roomId),
          eq(admissionRequests.status, 'pending'),
          lte(admissionRequests.expiresAt, now),
        ),
      )
  }

  private view(request: typeof admissionRequests.$inferSelect, room: Room): AdmissionRequestView {
    return {
      request: {
        id: request.id,
        status: request.status,
        room:
          request.status === 'approved' ? { roomId: room.id, generation: room.generation } : null,
      },
    }
  }

  private open(room: Room, now: Date): boolean {
    if (!(OPEN as readonly string[]).includes(room.status)) return false
    if (room.status === 'reserved' && room.leaseUntil <= now) return false
    return room.accessEnd === null || room.accessEnd > now
  }

  private assertHost(actor: MultiplayerActor, room: Room) {
    // Quem não hospeda recebe o mesmo que uma sala que não existe: nada se aprende da sala.
    if (actor.subjectId.toLowerCase() !== room.hostProfileId) refuse('INVITE_INVALID')
  }

  private roomIdOf(raw: string): string {
    const parsed = uuid.safeParse(raw)
    if (!parsed.success) return refuse('RULES_INVALID')
    return parsed.data.toLowerCase()
  }

  private async inRoom<T>(
    roomId: string,
    work: (context: RoomTransaction, room: Room) => Promise<T>,
  ): Promise<T> {
    const [known] = await this.deps.db
      .select({ authorProfileId: rooms.authorProfileId, hostProfileId: rooms.hostProfileId })
      .from(rooms)
      .where(eq(rooms.id, roomId))
    if (!known) return refuse('INVITE_INVALID')
    return withRoomTransaction(
      this.deps.db,
      { authorProfileId: known.authorProfileId, hostProfileIds: [known.hostProfileId] },
      async (context) => {
        const room = await context.lockRoom(roomId)
        if (!room) return refuse('INVITE_INVALID')
        return work(context, room)
      },
    )
  }
}

/**
 * O nome que quem hospeda vê: o nome de exibição do perfil que a borda injetou (pode vir
 * URI-encoded), ou um rótulo neutro para o adulto da família. Nunca e-mail ou dado do corpo.
 */
function labelOf(actor: MultiplayerActor): string {
  const raw = actor.edge?.['x-auth-profile-name']
  if (raw) {
    let name = raw
    try {
      name = decodeURIComponent(raw)
    } catch {}
    const clean = name
      .replace(/[\p{Cc}\p{Cf}]/gu, '')
      .trim()
      .slice(0, 60)
    if (clean) return clean
  }
  return 'Adulto da família'
}
