import { createHash, randomUUID } from 'node:crypto'
import { parseSponsoredGuestNickname } from '@sistemazero/core/family-identity/sponsored-play'
import { TEAM_ROLES } from '@sistemazero/core/identity'
import {
  ADMISSION_REQUEST_TTL_MS,
  type AdmissionRequestView,
  GUARDIAN_PENDING_ADMISSIONS_MAX,
  type GuardianAdmissions,
  INVITATION_IDLE_MS,
  INVITATION_MAX_MS,
  InvitationCodeSchema,
  type InvitationIssued,
  type InvitationResolved,
  MAX_PENDING_ADMISSIONS_PER_ROOM,
  MAX_TRUSTED_PLAY_LINKS,
  newInvitationCode,
  type PendingAdmissions,
  RoomReportSchema,
  type TrustedPlayLinks,
} from '@sistemazero/core/multiplayer/invitation'
import type { ProfileRevocation } from '@sistemazero/core/multiplayer/profile-revocation'
import {
  isRoomCloseReason,
  type RoomOutcome,
  roomOutcomeOf,
} from '@sistemazero/core/multiplayer/room-close-reasons'
import { schoolRoomAdmits } from '@sistemazero/core/multiplayer/school-rooms'
import { and, asc, desc, eq, gt, inArray, isNull, lte, ne, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  actorDisplayLabel,
  actorFirstName,
  type MultiplayerActor,
  type SeatSession,
} from '../../domain/actor'
import type { HostingPolicy, SeatParticipant } from '../../domain/ports/hosting-policy.port'
import { type PlayPeople, PlayPeopleUnavailable } from '../../domain/ports/play-people.port'
import { SchoolPlayUnavailable } from '../../domain/ports/school-play.port'
import { RoomRefusal } from '../../domain/room-refusal'
import {
  roomFamilyAccountOf,
  roomSchoolOf,
} from '../../infrastructure/persistence/drizzle/room-origin'
import {
  admissionRequests,
  reports,
  roomBlocks,
  roomInvitations,
  roomParticipants,
  rooms,
  trustedPlayLinks,
} from '../../infrastructure/persistence/drizzle/schema'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import {
  type MultiplayerDatabase,
  type RoomTransaction,
  roomAuthorScope,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'
import type { SchoolHostingPolicy } from '../../infrastructure/policy/school-hosting.policy'
import { correlationId } from '../observability/request-context'

const TEAM = new Set<string>(TEAM_ROLES)
const MAX_OPEN_REPORTS_PER_ROOM = 3
const MAX_REPORTS_PER_DAY = 10
/** MP-45: quantas crianças da sala são conferidas como "do responsável" de quem pede (Members). */
const MAX_GUARDIAN_PROBES = 6
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')
const uuid = z.uuid()
const refuse = (
  code: ConstructorParameters<typeof RoomRefusal>[0],
  reason?: ConstructorParameters<typeof RoomRefusal>[1],
): never => {
  throw new RoomRefusal(code, reason)
}
/** Esperando decisão: de quem hospeda (`pending`) ou, antes, do responsável (`guardian_pending`). */
const WAITING = ['pending', 'guardian_pending'] as const
/** O rótulo quando quem hospeda (ou a criança amiga) não tem apelido público. */
const HOST_FALLBACK_LABEL = 'Sala de outra família'
const FRIEND_FALLBACK_LABEL = 'Criança amiga'
/** O vínculo de confiança e os pedidos da mesma criança se serializam por esta trava. */
const trustLock = (profileId: string) =>
  sql`select pg_advisory_xact_lock(hashtextextended(${`mp.trust:${profileId}`},0))`
/** Salas que ainda recebem gente: a reservada (abrindo), o saguão e a partida. */
const OPEN = ['reserved', 'lobby', 'running'] as const
type Room = typeof rooms.$inferSelect

/**
 * Convites fechados e pedidos de entrada (Etapa 5.3a, MP-19). Quem hospeda gera o código (um por
 * sala: gerar outro revoga o anterior) e decide cada pedido. Conhecer o código só deixa PEDIR. A
 * decisão de participar (chave dos pais, limite do dia) é da `HostingPolicy`, conferida no pedido e
 * de novo no lugar.
 *
 * Outra família (5.3b): uma CRIANÇA de outra conta pede só com apelido público (é o que quem
 * hospeda vê), e o pedido espera o responsável DELA (`guardian_pending`) antes de chegar a quem
 * hospeda. O responsável aprova (e pode marcar quem hospeda como criança amiga: vínculo de
 * confiança, que pula essa espera nos próximos pedidos) ou recusa. Adulto de outra conta não pede.
 */
/** Quem está na sala, para quem hospeda (sem nome real: o rótulo é o do pedido aprovado). */
export interface RoomParticipantsView {
  readonly participants: readonly {
    readonly slot: number
    readonly profileId: string
    readonly label: string | null
    readonly host: boolean
    readonly you: boolean
  }[]
}

/**
 * Os lugares da sala vistos por quem tem lugar nela (MP-45, a tela da sala e a barra da partida).
 * Quem é da família da sala vê os nomes; quem é de outra família (ou convidado) vê só apelidos
 * públicos. Nunca o perfil: só o número do lugar, quem abriu a sala e quem é você.
 */
export interface RoomRosterView {
  readonly players: readonly {
    readonly slot: number
    readonly label: string | null
    readonly host: boolean
    readonly you: boolean
  }[]
  /**
   * MP-45: só na sala do jogo de outro autor, o crédito do jogo: o apelido público do autor
   * (`null` = sem apelido; a tela diz que o jogo é de outra pessoa do Mural).
   */
  readonly credit?: string | null
}

export class InvitationService {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      policy: Pick<HostingPolicy, 'authorizeParticipation'>
      clock: () => Date
      /** Apelido público e guarda (5.3b). Sem ela, outra família não pede. */
      people?: PlayPeople
      /**
       * Manda reconferir na hora os lugares destas pessoas (o aviso da 5.5c). Usado ao desfazer um
       * vínculo de confiança; falha só registra (a reconferência periódica continua valendo).
       */
      recheck?: (notice: ProfileRevocation) => Promise<unknown>
      /**
       * Multiplayer na escola: a turma de agora do aluno da sessão do crachá (o serviço das
       * escolas). Sem ela, o aluno da escola não pede para entrar.
       */
      school?: Pick<SchoolHostingPolicy, 'pupil'>
    },
  ) {}

  /** Só quem hospeda gera o convite da sala aberta; o anterior deixa de valer na hora. */
  async issue(actor: MultiplayerActor, rawRoomId: string): Promise<InvitationIssued> {
    const roomId = this.roomIdOf(rawRoomId)
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      this.assertHost(actor, room)
      // A sala da turma não tem link: os colegas veem a sala em "Salas da turma".
      if (room.schoolClassId !== null) return refuse('SPACE_FORBIDDEN')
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
        .where(
          and(eq(admissionRequests.roomId, room.id), inArray(admissionRequests.status, WAITING)),
        )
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
    // O aluno da escola pede só pela turma (`requestInClass`), nunca por um convite.
    if (actor.school) return refuse('SPACE_FORBIDDEN')
    const found = await this.validInvitation(rawCode)
    // A sala da turma não recebe ninguém por convite (nem existe convite dela).
    if (found.room.schoolClassId !== null) return refuse('INVITE_INVALID')
    const profileId = actor.subjectId.toLowerCase()
    // Quem hospeda não pede para entrar na própria sala.
    if (profileId === found.room.hostProfileId) return refuse('INVITE_INVALID')
    // 5.4: o convidado gratuito pede SEMPRE como criança de outra família (espera o responsável que
    // o criou, ou o vínculo de confiança), mesmo quando esse responsável é da família da sala.
    const guest = actor.session?.kind === 'guest'
    // A família da sala: a de quem abriu o jogo de outro autor (MP-45), ou a do autor.
    const sameFamily = !guest && actor.accountId.toLowerCase() === roomFamilyAccountOf(found.room)
    const kids = actor.edge?.['x-auth-kids-context'] === 'student'
    // 5.3b: de outra conta, a criança na sessão dela de estudante ou o convidado. MP-45/MP-46
    // (28/12/2026): o adulto de outra família também pede, na própria sessão regular da conta
    // adulta, e espera quem abriu a sala. Na sala de criança, só o responsável de alguém que já tem
    // lugar aprovado nela (o convite encaminhado não leva adulto desconhecido para perto de
    // crianças de outra família).
    const adultOutsider = !sameFamily && !kids && !guest
    if (adultOutsider) await this.assertAdultMayAsk(actor, found.room)
    const now = this.deps.clock()
    const decision = await this.deps.policy.authorizeParticipation({ actor, now })
    if (!decision.allowed) return refuse(decision.reason)
    // Quem hospeda vê de outra família só o apelido público (do convidado, o apelido montado e
    // assinado no token; do adulto, o primeiro nome); sem ele, o pedido não nasce.
    const label = guest
      ? guestLabelOf(actor)
      : sameFamily
        ? actorDisplayLabel(actor)
        : adultOutsider
          ? actorFirstName(actor)
          : await this.publicNickname(profileId)
    if (label === null) return refuse('SPACE_FORBIDDEN', 'public_nickname_required')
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
      // O pedido que ainda vale: esperando, ou aprovado sem depender de um vínculo de confiança já
      // desfeito (esse não serve mais: a criança pede de novo e espera o responsável).
      const current = await context.db
        .select({ request: admissionRequests, linkRevokedAt: trustedPlayLinks.revokedAt })
        .from(admissionRequests)
        .leftJoin(trustedPlayLinks, eq(trustedPlayLinks.id, admissionRequests.trustedLinkId))
        .where(
          and(
            eq(admissionRequests.roomId, room.id),
            eq(admissionRequests.profileId, profileId),
            inArray(admissionRequests.status, [...WAITING, 'approved']),
          ),
        )
        .orderBy(desc(admissionRequests.createdAt))
        .limit(8)
      const existing = current.find(
        (row) => row.request.status !== 'approved' || !viaRevokedLink(row),
      )?.request
      if (existing) return this.view(existing, room)
      const waiting = await context.db
        .select({ status: admissionRequests.status })
        .from(admissionRequests)
        .where(
          and(eq(admissionRequests.roomId, room.id), inArray(admissionRequests.status, WAITING)),
        )
      // De outra família: o vínculo de confiança ativo com quem hospeda agora pula a espera do
      // responsável. A trava da criança serializa com o "desfazer" (que devolve à espera os pedidos
      // que o vínculo pulou).
      let link: { id: string } | undefined
      if (!sameFamily && !adultOutsider) {
        await context.db.execute(trustLock(profileId))
        ;[link] = await context.db
          .select({ id: trustedPlayLinks.id })
          .from(trustedPlayLinks)
          .where(
            and(
              eq(trustedPlayLinks.profileId, profileId),
              eq(trustedPlayLinks.friendProfileId, room.hostProfileId),
              isNull(trustedPlayLinks.revokedAt),
            ),
          )
          .limit(1)
      }
      // Revisão da 5.3b: duas filas de no máximo oito, a de quem hospeda (`pending`) e a da espera
      // dos responsáveis (`guardian_pending`, que quem hospeda não vê nem recusa): pedidos de outras
      // famílias esperando não travam os pedidos que quem hospeda pode decidir.
      const queue = sameFamily || link || adultOutsider ? 'pending' : 'guardian_pending'
      if (waiting.filter((row) => row.status === queue).length >= MAX_PENDING_ADMISSIONS_PER_ROOM)
        return refuse('RATE_LIMITED')
      const [created] = await context.db
        .insert(admissionRequests)
        .values({
          id: randomUUID(),
          roomId: room.id,
          profileId,
          invitationId: invitation.id,
          status: sameFamily || link || adultOutsider ? 'pending' : 'guardian_pending',
          displayLabel: label,
          participantAccountId: actor.accountId.toLowerCase(),
          participantAudience: guest
            ? 'guest'
            : actor.edge?.['x-auth-kids-context'] !== undefined
              ? 'kids'
              : 'adult',
          participantTeam: TEAM.has(actor.role),
          hostProfileId: room.hostProfileId,
          // O adulto de outra família responde por si: a espera do responsável é dele mesmo.
          guardianVia: sameFamily
            ? 'same_family'
            : link
              ? 'trusted_link'
              : adultOutsider
                ? 'guardian'
                : null,
          ...(adultOutsider
            ? { guardianAccountId: actor.accountId.toLowerCase(), guardianDecidedAt: at }
            : {}),
          trustedLinkId: link?.id ?? null,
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

  /**
   * Multiplayer na escola: o aluno pede para entrar na sala de um colega pela página "Salas da
   * turma" (sem convite nem link). A regra de entrada (`schoolRoomAdmits`): só a sala aberta da
   * MESMA escola e da MESMA turma de agora do aluno (o serviço das escolas diz qual é, com o
   * combinado ligado e a sessão do crachá aberta). Outra turma, outra escola, sala da família ou
   * sala fechada recebem o mesmo que uma sala que não existe. O pedido nasce esperando quem abriu a
   * sala (colega da turma não espera responsável), com o apelido do crachá. Repetir enquanto o
   * anterior espera devolve o mesmo pedido.
   */
  async requestInClass(actor: MultiplayerActor, rawRoomId: string): Promise<AdmissionRequestView> {
    const roomId = this.roomIdOf(rawRoomId)
    if (!actor.school || !this.deps.school) return refuse('SPACE_FORBIDDEN')
    let pupil: Awaited<ReturnType<SchoolHostingPolicy['pupil']>>
    try {
      pupil = await this.deps.school.pupil(actor)
    } catch (error) {
      if (error instanceof SchoolPlayUnavailable) return refuse('SERVICE_UNAVAILABLE')
      throw error
    }
    if (!pupil.ok)
      return refuse(pupil.reason === 'session_ended' ? 'ACCESS_ENDED' : 'SPACE_FORBIDDEN')
    const { scope, label } = pupil
    const profileId = actor.subjectId.toLowerCase()
    return this.inRoom(roomId, async (context, room) => {
      const at = this.deps.clock()
      if (!schoolRoomAdmits(roomSchoolOf(room), scope)) return refuse('INVITE_INVALID')
      if (!this.open(room, at)) return refuse('INVITE_INVALID')
      // Quem abriu (ou tem a vez de anfitrião) não pede para entrar na própria sala.
      if (profileId === room.hostProfileId || profileId === room.authorProfileId)
        return refuse('INVITE_INVALID')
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
            inArray(admissionRequests.status, [...WAITING, 'approved']),
          ),
        )
        .orderBy(desc(admissionRequests.createdAt))
        .limit(1)
      if (existing) return this.view(existing, room)
      const waiting = await context.db
        .select({ id: admissionRequests.id })
        .from(admissionRequests)
        .where(and(eq(admissionRequests.roomId, room.id), eq(admissionRequests.status, 'pending')))
      if (waiting.length >= MAX_PENDING_ADMISSIONS_PER_ROOM) return refuse('RATE_LIMITED')
      const [created] = await context.db
        .insert(admissionRequests)
        .values({
          id: randomUUID(),
          roomId: room.id,
          profileId,
          invitationId: null,
          status: 'pending',
          displayLabel: label,
          // O aluno da escola não tem conta: a conta é o próprio perfil (a sessão é a do crachá).
          participantAccountId: profileId,
          participantAudience: 'school',
          participantTeam: false,
          hostProfileId: room.hostProfileId,
          guardianVia: 'school_class',
          trustedLinkId: null,
          createdAt: at,
          expiresAt: new Date(at.getTime() + ADMISSION_REQUEST_TTL_MS),
        })
        .returning()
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
      (WAITING as readonly string[]).includes(row.request.status) && row.request.expiresAt <= now
        ? { ...row.request, status: 'expired' as const }
        : row.request
    return this.view(request, row.room)
  }

  /**
   * Quem pediu desiste do próprio pedido ("Cancelar o pedido", MP-45). Só o que ainda espera vira
   * `cancelled`; o que já tem situação final (inclusive o aprovado) volta como está. Pedido de
   * outra pessoa, ou id que não existe: a mesma resposta do convite inválido.
   */
  async cancel(actor: MultiplayerActor, rawRequestId: string): Promise<AdmissionRequestView> {
    const parsed = uuid.safeParse(rawRequestId)
    if (!parsed.success) return refuse('INVITE_INVALID')
    const requestId = parsed.data.toLowerCase()
    const [known] = await this.deps.db
      .select({ roomId: admissionRequests.roomId, profileId: admissionRequests.profileId })
      .from(admissionRequests)
      .where(eq(admissionRequests.id, requestId))
    if (!known || known.profileId !== actor.subjectId.toLowerCase()) return refuse('INVITE_INVALID')
    return this.inRoom(known.roomId, async (context, room) => {
      const now = this.deps.clock()
      await this.expirePending(context, room.id, now)
      const [updated] = await context.db
        .update(admissionRequests)
        .set({ status: 'cancelled', decidedAt: now })
        .where(
          and(
            eq(admissionRequests.id, requestId),
            eq(admissionRequests.profileId, known.profileId),
            inArray(admissionRequests.status, WAITING),
          ),
        )
        .returning()
      if (updated) return this.view(updated, room)
      const [row] = await context.db
        .select()
        .from(admissionRequests)
        .where(eq(admissionRequests.id, requestId))
      if (!row) return refuse('INVITE_INVALID')
      return this.view(row, room)
    })
  }

  /**
   * Os lugares da sala para quem TEM lugar nela (MP-45): o número, quem abriu a sala, quem é você
   * e o rótulo. A família da sala vê o nome de quem abriu e os rótulos dos pedidos (o nome de quem
   * é da família, o apelido de quem é de fora). Quem é de outra família, ou convidado, vê de quem
   * é da família da sala só o apelido público (do Members); sem apelido, o rótulo fica vazio e a
   * tela mostra o número do lugar. Sem lugar: o mesmo que uma sala que não existe.
   */
  /**
   * MP-63: como a sala acabou para quem teve lugar nela (a tela de fim do app Kids, da família e do
   * convidado). Só o desfecho da lista do Core (`roomOutcomeOf`): nunca o motivo cru, quem fez nem
   * quem é a outra família. Quem nunca teve lugar na sala ouve que ela não existe.
   */
  async outcome(actor: MultiplayerActor, rawRoomId: string): Promise<{ outcome: RoomOutcome }> {
    const roomId = this.roomIdOf(rawRoomId)
    const self = actor.subjectId.toLowerCase()
    const [room] = await this.deps.db
      .select({
        status: rooms.status,
        closeReason: rooms.closeReason,
        authorProfileId: rooms.authorProfileId,
      })
      .from(rooms)
      .where(eq(rooms.id, roomId))
    if (!room) return refuse('INVITE_INVALID')
    const [seat] = await this.deps.db
      .select({ profileId: roomParticipants.profileId })
      .from(roomParticipants)
      .where(and(eq(roomParticipants.roomId, roomId), eq(roomParticipants.profileId, self)))
      .limit(1)
    if (!seat) return refuse('INVITE_INVALID')
    if (room.status !== 'closed') return { outcome: 'open' }
    // A guarda do banco garante o motivo na sala fechada; um motivo fora da lista vira `other`.
    if (!isRoomCloseReason(room.closeReason)) return { outcome: 'other' }
    let sameFamilyAsAuthor = room.authorProfileId === self
    if (!sameFamilyAsAuthor) {
      const [entry] = await this.deps.db
        .select({ guardianVia: admissionRequests.guardianVia })
        .from(admissionRequests)
        .where(
          and(
            eq(admissionRequests.roomId, roomId),
            eq(admissionRequests.profileId, self),
            eq(admissionRequests.status, 'approved'),
          ),
        )
        .orderBy(desc(admissionRequests.createdAt))
        .limit(1)
      sameFamilyAsAuthor = entry?.guardianVia === 'same_family'
    }
    return { outcome: roomOutcomeOf(room.closeReason, { sameFamilyAsAuthor }) }
  }

  async roster(actor: MultiplayerActor, rawRoomId: string): Promise<RoomRosterView> {
    const roomId = this.roomIdOf(rawRoomId)
    const [room] = await this.deps.db.select().from(rooms).where(eq(rooms.id, roomId))
    if (!room || room.status === 'closed') return refuse('INVITE_INVALID')
    const now = this.deps.clock()
    const seated = await this.deps.db
      .select({
        profileId: roomParticipants.profileId,
        slot: roomParticipants.slot,
        status: roomParticipants.status,
        reservationUntil: roomParticipants.reservationUntil,
      })
      .from(roomParticipants)
      .where(and(eq(roomParticipants.roomId, room.id), ne(roomParticipants.status, 'left')))
      .orderBy(asc(roomParticipants.slot))
    const present = seated.filter(
      (row) =>
        row.status !== 'reserved' || (row.reservationUntil !== null && row.reservationUntil > now),
    )
    const self = actor.subjectId.toLowerCase()
    if (!present.some((row) => row.profileId === self)) return refuse('INVITE_INVALID')
    const approved = await this.deps.db
      .select({
        profileId: admissionRequests.profileId,
        label: admissionRequests.displayLabel,
        guardianVia: admissionRequests.guardianVia,
        audience: admissionRequests.participantAudience,
      })
      .from(admissionRequests)
      .where(
        and(
          eq(admissionRequests.roomId, room.id),
          eq(admissionRequests.status, 'approved'),
          inArray(
            admissionRequests.profileId,
            present.map((row) => row.profileId),
          ),
        ),
      )
      .orderBy(desc(admissionRequests.createdAt))
    const admitted = new Map<string, { label: string | null; outsider: boolean }>()
    for (const row of approved)
      if (!admitted.has(row.profileId))
        admitted.set(row.profileId, {
          label: row.label,
          outsider:
            row.audience === 'guest' ||
            row.guardianVia === 'guardian' ||
            row.guardianVia === 'trusted_link',
        })
    // A sala da turma: todo mundo é colega da mesma turma e vê o apelido do crachá de cada um.
    if (room.schoolClassId !== null)
      return {
        players: present.map((row) => {
          const you = row.profileId === self
          const label =
            row.profileId === room.authorProfileId
              ? room.hostLabel
              : (admitted.get(row.profileId)?.label ?? null)
          return {
            slot: row.slot,
            label: you ? null : label,
            host: row.profileId === room.hostProfileId,
            you,
          }
        }),
      }
    const family =
      actor.session?.kind !== 'guest' && actor.accountId.toLowerCase() === roomFamilyAccountOf(room)
    // Quem abriu a sala: o autor ou, no jogo de outro autor (MP-45), quem abriu (o rótulo guardado).
    const opener = room.openerProfileId ?? room.authorProfileId
    const others = present.filter((row) => row.profileId !== self)
    // Quem é de fora vê a família da sala só pelo apelido público.
    const needNicknames = family
      ? []
      : others.filter((row) => !admitted.get(row.profileId)?.outsider).map((row) => row.profileId)
    const nicknames = needNicknames.length
      ? await this.nicknames(needNicknames)
      : new Map<string, string | null>()
    return {
      players: present.map((row) => {
        const you = row.profileId === self
        const entry = admitted.get(row.profileId)
        let label: string | null = null
        if (!you) {
          if (family)
            label =
              row.profileId === opener
                ? (room.hostLabel ?? entry?.label ?? null)
                : (entry?.label ?? null)
          else label = entry?.outsider ? entry.label : (nicknames.get(row.profileId) ?? null)
        }
        return { slot: row.slot, label, host: row.profileId === room.hostProfileId, you }
      }),
      // MP-45: na sala do jogo de outro autor, o crédito do jogo (o apelido público do autor; sem
      // apelido, a tela diz só que o jogo é de outra pessoa do Mural).
      ...(room.openerProfileId === null ? {} : { credit: await this.creditOf(room) }),
    }
  }

  /** O apelido público do autor do jogo, para o crédito (indisponível nunca derruba a lista). */
  private async creditOf(room: { authorProfileId: string }): Promise<string | null> {
    try {
      return await this.publicNickname(room.authorProfileId)
    } catch {
      return null
    }
  }

  /**
   * MP-45/MP-46: o adulto de outra família pede só na sessão regular da própria conta adulta
   * (perfil dentro da conta, suporte e computador não). Na sala de criança, só o responsável de uma
   * criança que já tem pedido aprovado ou lugar nesta sala; sem isso, o mesmo "adulto de outra
   * família" de antes (nada da sala é revelado).
   */
  private async assertAdultMayAsk(
    actor: MultiplayerActor,
    room: typeof rooms.$inferSelect,
  ): Promise<void> {
    if (
      actor.delegatedSession ||
      actor.session?.kind !== 'regular' ||
      actor.subjectId.toLowerCase() !== actor.accountId.toLowerCase()
    )
      return refuse('SPACE_FORBIDDEN', 'other_family_adult')
    if (room.audience !== 'kids') return
    if (!this.deps.people) return refuse('SERVICE_UNAVAILABLE')
    const approved = await this.deps.db
      .select({ profileId: admissionRequests.profileId })
      .from(admissionRequests)
      .where(
        and(
          eq(admissionRequests.roomId, room.id),
          eq(admissionRequests.status, 'approved'),
          eq(admissionRequests.participantAudience, 'kids'),
        ),
      )
      .limit(MAX_GUARDIAN_PROBES)
    const children = [
      ...new Set([
        room.hostProfileId,
        room.openerProfileId ?? room.authorProfileId,
        ...approved.map((row) => row.profileId),
      ]),
    ].slice(0, MAX_GUARDIAN_PROBES)
    for (const profileId of children) {
      let guardian: boolean
      try {
        guardian = await this.deps.people.isGuardian({
          accountId: actor.accountId.toLowerCase(),
          profileId: profileId.toLowerCase(),
        })
      } catch (error) {
        if (error instanceof PlayPeopleUnavailable) return refuse('SERVICE_UNAVAILABLE')
        throw error
      }
      if (guardian) return
    }
    return refuse('SPACE_FORBIDDEN', 'other_family_adult')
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
        ...(row.guardianVia === 'guardian' || row.guardianVia === 'trusted_link'
          ? { otherFamily: true }
          : {}),
        createdAt: row.createdAt.toISOString(),
      })),
    }
  }

  /**
   * Quem está na sala agora, visto só por quem hospeda (a lista "Na sala" com "Tirar da sala"): o
   * lugar, o perfil (para tirar) e o rótulo do pedido aprovado (o apelido de quem é de outra
   * família, o nome de quem é da família). Quem entrou sem pedido (a equipe, pelo código da sala)
   * fica sem rótulo, e a tela mostra o lugar. Reserva vencida não conta.
   */
  async participants(actor: MultiplayerActor, rawRoomId: string): Promise<RoomParticipantsView> {
    const roomId = this.roomIdOf(rawRoomId)
    const [room] = await this.deps.db.select().from(rooms).where(eq(rooms.id, roomId))
    if (!room) return refuse('INVITE_INVALID')
    this.assertHost(actor, room)
    const now = this.deps.clock()
    const seated = await this.deps.db
      .select({
        profileId: roomParticipants.profileId,
        slot: roomParticipants.slot,
        status: roomParticipants.status,
        reservationUntil: roomParticipants.reservationUntil,
      })
      .from(roomParticipants)
      .where(and(eq(roomParticipants.roomId, room.id), ne(roomParticipants.status, 'left')))
      .orderBy(asc(roomParticipants.slot))
    const present = seated.filter(
      (row) =>
        row.status !== 'reserved' || (row.reservationUntil !== null && row.reservationUntil > now),
    )
    const approved = present.length
      ? await this.deps.db
          .select({ profileId: admissionRequests.profileId, label: admissionRequests.displayLabel })
          .from(admissionRequests)
          .where(
            and(
              eq(admissionRequests.roomId, room.id),
              eq(admissionRequests.status, 'approved'),
              inArray(
                admissionRequests.profileId,
                present.map((row) => row.profileId),
              ),
            ),
          )
          .orderBy(desc(admissionRequests.createdAt))
      : []
    const labels = new Map<string, string>()
    for (const row of approved)
      if (row.label && !labels.has(row.profileId)) labels.set(row.profileId, row.label)
    const self = actor.subjectId.toLowerCase()
    return {
      participants: present.map((row) => ({
        slot: row.slot,
        profileId: row.profileId,
        label: labels.get(row.profileId) ?? null,
        host: row.profileId === room.hostProfileId,
        you: row.profileId === self,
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
      // Multiplayer na escola: o pedido do colega da turma não tem convite (a sala da turma não
      // tem link); a regra de entrada é conferida de novo no lugar.
      const classmate = room.schoolClassId !== null && request.guardianVia === 'school_class'
      // O convite do pedido precisa valer ainda (girado ou vencido: o pedido cai).
      const [invitation] = classmate
        ? [{ id: null }]
        : request.invitationId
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
      if (updated) return this.view(updated, room)
      // Revisão da 5.3b: o "desfazer" do vínculo devolveu o pedido à espera do responsável no meio
      // da decisão; a decisão não vale e a pessoa vê o estado de agora (sem erro 500).
      const [now2] = await context.db
        .select()
        .from(admissionRequests)
        .where(eq(admissionRequests.id, request.id))
      return this.view(now2 ?? request, room)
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
            inArray(admissionRequests.status, [...WAITING, 'approved']),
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
        participant: SeatParticipant
        /** A sessão com que a pessoa reservou o lugar pela última vez (5.5). */
        session: SeatSession | null
      }
  > {
    const room = roomId.toLowerCase()
    const person = profileId.toLowerCase()
    if (await this.blocked(room, person)) return { state: 'removed' }
    const approved = await this.deps.db
      .select({
        accountId: admissionRequests.participantAccountId,
        audience: admissionRequests.participantAudience,
        team: admissionRequests.participantTeam,
        request: { guardianVia: admissionRequests.guardianVia },
        linkRevokedAt: trustedPlayLinks.revokedAt,
      })
      .from(admissionRequests)
      .leftJoin(trustedPlayLinks, eq(trustedPlayLinks.id, admissionRequests.trustedLinkId))
      .where(
        and(
          eq(admissionRequests.roomId, room),
          eq(admissionRequests.profileId, person),
          eq(admissionRequests.status, 'approved'),
        ),
      )
      .limit(8)
    const row = approved.find((item) => !viaRevokedLink(item))
    // 5.3b: só entrou pelo vínculo de confiança, e o responsável o desfez: sai (sem a aprovação
    // dele, a espera não foi cumprida).
    if (!row && approved.length) return { state: 'removed' }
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
   * A sessão que o lugar desta pessoa guardou por último (também depois de sair do lugar): a sala
   * da turma reconfere o autor com ela (o tempo do tablet).
   */
  async seatSession(roomId: string, profileId: string): Promise<SeatSession | null> {
    const [seat] = await this.deps.db
      .select({
        kind: roomParticipants.sessionKind,
        id: roomParticipants.sessionId,
        account: roomParticipants.sessionAccountId,
      })
      .from(roomParticipants)
      .where(
        and(
          eq(roomParticipants.roomId, roomId.toLowerCase()),
          eq(roomParticipants.profileId, profileId.toLowerCase()),
        ),
      )
    return seat?.kind && seat.id && seat.account
      ? { kind: seat.kind, sessionId: seat.id, accountId: seat.account }
      : null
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
        correlationId: correlationId(),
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
      .leftJoin(trustedPlayLinks, eq(trustedPlayLinks.id, admissionRequests.trustedLinkId))
      .where(
        and(
          eq(admissionRequests.roomId, roomId.toLowerCase()),
          eq(admissionRequests.profileId, profileId.toLowerCase()),
          eq(admissionRequests.status, 'approved'),
          // O vínculo de confiança desfeito deixa de valer como a espera do responsável (5.3b).
          or(isNull(admissionRequests.trustedLinkId), isNull(trustedPlayLinks.revokedAt)),
        ),
      )
      .limit(1)
    return Boolean(row)
  }

  /**
   * Os pedidos da criança que esperam o responsável (5.3b), só para um responsável vigente DELA
   * (perguntado ao Members). Quem não é responsável recebe o mesmo que uma criança desconhecida.
   */
  async guardianPending(
    actor: MultiplayerActor,
    rawProfileId: string,
  ): Promise<GuardianAdmissions> {
    const profileId = this.childOf(rawProfileId)
    await this.assertGuardian(actor, profileId)
    const now = this.deps.clock()
    const rows = await this.deps.db
      .select({ request: admissionRequests, room: rooms })
      .from(admissionRequests)
      .innerJoin(rooms, eq(rooms.id, admissionRequests.roomId))
      .where(
        and(
          eq(admissionRequests.profileId, profileId),
          eq(admissionRequests.status, 'guardian_pending'),
          gt(admissionRequests.expiresAt, now),
        ),
      )
      .orderBy(asc(admissionRequests.createdAt))
      .limit(GUARDIAN_PENDING_ADMISSIONS_MAX)
    const open = rows.filter((row) => this.open(row.room, now))
    const hosts = open.map((row) => row.request.hostProfileId ?? row.room.hostProfileId)
    const names = hosts.length ? await this.nicknames(hosts) : new Map<string, string | null>()
    return {
      requests: open.map((row, index) => ({
        id: row.request.id,
        profileId: row.request.profileId,
        hostLabel: names.get(hosts[index] as string) ?? HOST_FALLBACK_LABEL,
        audience: row.room.audience,
        createdAt: row.request.createdAt.toISOString(),
        expiresAt: row.request.expiresAt.toISOString(),
      })),
    }
  }

  /**
   * O responsável da criança decide o pedido que espera por ele (5.3b). Aprovado, o pedido vai a
   * quem hospeda (`pending`); com `trust`, quem hospeda vira criança amiga (vínculo de confiança).
   * Recusado, acaba. Vencido, de sala fechada ou com o convite girado: não é aprovado.
   */
  async guardianDecide(
    actor: MultiplayerActor,
    rawRequestId: string,
    decision: 'approve' | 'deny',
    options: { trust?: boolean } = {},
  ): Promise<AdmissionRequestView> {
    if (decision !== 'approve' && decision !== 'deny') return refuse('RULES_INVALID')
    this.assertGuardianSession(actor)
    const requestId = uuid.safeParse(rawRequestId)
    if (!requestId.success) return refuse('INVITE_INVALID')
    const id = requestId.data.toLowerCase()
    const [found] = await this.deps.db
      .select({ roomId: admissionRequests.roomId, profileId: admissionRequests.profileId })
      .from(admissionRequests)
      .where(eq(admissionRequests.id, id))
    if (!found) return refuse('INVITE_INVALID')
    // Antes de qualquer coisa do pedido: só o responsável DESTA criança decide.
    await this.assertGuardian(actor, found.profileId)
    const guardianAccountId = actor.accountId.toLowerCase()
    return this.inRoom(found.roomId, async (context, room) => {
      const now = this.deps.clock()
      await this.expirePending(context, room.id, now)
      const [request] = await context.db
        .select()
        .from(admissionRequests)
        .where(and(eq(admissionRequests.id, id), eq(admissionRequests.roomId, room.id)))
      if (!request) return refuse('INVITE_INVALID')
      // Já decidido (ou vencido, que o `expirePending` acabou de gravar): devolve o que ficou.
      if (request.status !== 'guardian_pending') return this.view(request, room)
      const stillWaiting = and(
        eq(admissionRequests.id, request.id),
        eq(admissionRequests.status, 'guardian_pending'),
      )
      const [invitation] =
        request.invitationId && this.open(room, now)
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
          .where(stillWaiting)
          .returning()
        return this.view(revoked ?? request, room)
      }
      if (decision === 'deny') {
        const [denied] = await context.db
          .update(admissionRequests)
          .set({ status: 'denied', decidedAt: now, guardianAccountId, guardianDecidedAt: now })
          .where(stillWaiting)
          .returning()
        return this.view(denied ?? request, room)
      }
      // Revisão da 5.3b: o amigo de jogo é uma CRIANÇA (a sala do Kids); numa sala de adulto, a
      // aprovação vale só para este pedido e nenhum vínculo nasce.
      if (options.trust === true && room.audience === 'kids') {
        const friend = request.hostProfileId ?? room.hostProfileId
        if (friend !== request.profileId) {
          await context.db.execute(trustLock(request.profileId))
          const active = await context.db
            .select({ id: trustedPlayLinks.id })
            .from(trustedPlayLinks)
            .where(
              and(
                eq(trustedPlayLinks.profileId, request.profileId),
                isNull(trustedPlayLinks.revokedAt),
              ),
            )
          if (active.length >= MAX_TRUSTED_PLAY_LINKS) return refuse('RATE_LIMITED')
          // Já existe o vínculo com esta criança amiga: nada muda (o índice único dos ativos).
          await context.db
            .insert(trustedPlayLinks)
            .values({
              id: randomUUID(),
              profileId: request.profileId,
              friendProfileId: friend,
              createdByAccountId: guardianAccountId,
              sourceRequestId: request.id,
              createdAt: now,
            })
            .onConflictDoNothing()
        }
      }
      const [approved] = await context.db
        .update(admissionRequests)
        .set({
          status: 'pending',
          guardianVia: 'guardian',
          guardianAccountId,
          guardianDecidedAt: now,
        })
        .where(stillWaiting)
        .returning()
      return this.view(approved ?? request, room)
    })
  }

  /** Os vínculos de confiança ativos da criança (5.3b), só para um responsável vigente dela. */
  async trustedLinks(actor: MultiplayerActor, rawProfileId: string): Promise<TrustedPlayLinks> {
    const profileId = this.childOf(rawProfileId)
    await this.assertGuardian(actor, profileId)
    const rows = await this.deps.db
      .select()
      .from(trustedPlayLinks)
      .where(and(eq(trustedPlayLinks.profileId, profileId), isNull(trustedPlayLinks.revokedAt)))
      .orderBy(asc(trustedPlayLinks.createdAt))
      .limit(MAX_TRUSTED_PLAY_LINKS)
    const names = rows.length
      ? await this.nicknames(rows.map((row) => row.friendProfileId))
      : new Map<string, string | null>()
    return {
      links: rows.map((row) => ({
        id: row.id,
        profileId: row.profileId,
        friendLabel: names.get(row.friendProfileId) ?? FRIEND_FALLBACK_LABEL,
        createdAt: row.createdAt.toISOString(),
      })),
    }
  }

  /**
   * Desfaz um vínculo de confiança (5.3b), só um responsável vigente da criança. Vale na hora: os
   * pedidos que o vínculo pulou e ainda esperam quem hospeda voltam a esperar o responsável, e os
   * lugares da criança são reconferidos (quem entrou por ele sai). Repetir não muda nada.
   */
  async untrust(actor: MultiplayerActor, rawLinkId: string): Promise<{ revoked: true }> {
    this.assertGuardianSession(actor)
    const linkId = uuid.safeParse(rawLinkId)
    if (!linkId.success) return refuse('INVITE_INVALID')
    const [link] = await this.deps.db
      .select()
      .from(trustedPlayLinks)
      .where(eq(trustedPlayLinks.id, linkId.data.toLowerCase()))
    if (!link) return refuse('INVITE_INVALID')
    await this.assertGuardian(actor, link.profileId)
    const now = this.deps.clock()
    await this.deps.db.transaction(async (tx) => {
      await tx.execute(trustLock(link.profileId))
      await tx
        .update(trustedPlayLinks)
        .set({ revokedAt: now, revokedByAccountId: actor.accountId.toLowerCase() })
        .where(and(eq(trustedPlayLinks.id, link.id), isNull(trustedPlayLinks.revokedAt)))
      await tx
        .update(admissionRequests)
        .set({ status: 'guardian_pending', guardianVia: null, trustedLinkId: null })
        .where(
          and(
            eq(admissionRequests.trustedLinkId, link.id),
            eq(admissionRequests.status, 'pending'),
          ),
        )
    })
    // A sala aberta reconfere na hora quem entrou pelo vínculo (a vigia do lugar o tira).
    await this.deps
      .recheck?.({ accountId: null, profileIds: [link.profileId], reason: 'guardian_changed' })
      .catch(() => undefined)
    return { revoked: true as const }
  }

  /** O apelido público de um perfil (`null` = sem apelido). */
  private async publicNickname(profileId: string): Promise<string | null> {
    const names = await this.nicknames([profileId])
    return names.get(profileId) ?? null
  }

  /** Sem a fonte (Members fora, ou a 5.3b sem configurar), indisponível: nunca "sem apelido". */
  private async nicknames(
    profileIds: readonly string[],
  ): Promise<ReadonlyMap<string, string | null>> {
    if (!this.deps.people) return refuse('SERVICE_UNAVAILABLE')
    try {
      return await this.deps.people.publicNicknames(profileIds.map((id) => id.toLowerCase()))
    } catch (error) {
      if (error instanceof PlayPeopleUnavailable) return refuse('SERVICE_UNAVAILABLE')
      throw error
    }
  }

  /**
   * Só a conta adulta na própria sessão regular decide pela criança: perfil dentro da conta,
   * estudante, suporte e computador nunca.
   */
  private assertGuardianSession(actor: MultiplayerActor) {
    if (
      actor.delegatedSession ||
      actor.session?.kind !== 'regular' ||
      actor.subjectId.toLowerCase() !== actor.accountId.toLowerCase()
    )
      refuse('SPACE_FORBIDDEN')
  }

  /** Responsável vigente da criança agora (Members → Auth); senão, o mesmo que nada existir. */
  private async assertGuardian(actor: MultiplayerActor, profileId: string) {
    this.assertGuardianSession(actor)
    if (!this.deps.people) return refuse('SERVICE_UNAVAILABLE')
    let guardian: boolean
    try {
      guardian = await this.deps.people.isGuardian({
        accountId: actor.accountId.toLowerCase(),
        profileId: profileId.toLowerCase(),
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
          inArray(admissionRequests.status, WAITING),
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
      .select({
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
      })
      .from(rooms)
      .where(eq(rooms.id, roomId))
    if (!known) return refuse('INVITE_INVALID')
    return withRoomTransaction(
      this.deps.db,
      roomAuthorScope(known, [known.hostProfileId]),
      async (context) => {
        const room = await context.lockRoom(roomId)
        if (!room) return refuse('INVITE_INVALID')
        return work(context, room)
      },
    )
  }
}

/** Aprovado só pelo vínculo de confiança que o responsável já desfez (5.3b). */
function viaRevokedLink(row: {
  request: { guardianVia: string | null }
  linkRevokedAt: Date | null
}): boolean {
  return row.request.guardianVia === 'trusted_link' && row.linkRevokedAt !== null
}

/**
 * O rótulo do convidado gratuito (5.4): o apelido montado que a borda injetou do token assinado,
 * conferido na forma exata ("Raposa Roxa 14"). Fora da forma: `null` (o pedido não nasce).
 */
function guestLabelOf(actor: MultiplayerActor): string | null {
  const raw = actor.edge?.['x-auth-profile-name']
  if (!raw) return null
  let name = raw
  try {
    name = decodeURIComponent(raw)
  } catch {
    return null
  }
  return parseSponsoredGuestNickname(name) ? name : null
}
