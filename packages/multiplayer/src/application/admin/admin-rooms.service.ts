import { randomUUID } from 'node:crypto'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import {
  ADMIN_CLOSED_ROOMS_DAYS,
  AdminEngineIdSchema,
  type AdminReport,
  type AdminReportDecisionInput,
  type AdminReportsPage,
  type AdminReportsQuery,
  type AdminRoom,
  type AdminRoomParticipant,
  type AdminRoomRights,
  type AdminRoomRowState,
  type AdminRoomState,
  type AdminRoomsPage,
  type AdminRoomsQuery,
  type AdminUsage,
  type AdminUsageQuery,
} from '@sistemazero/core/multiplayer/admin-rooms'
import { TEAM_PREVIEW_HOSTING_POLICY_VERSION } from '@sistemazero/core/multiplayer/hosting-decision'
import {
  type StaffHostingRights,
  staffHostingRightsOf,
} from '@sistemazero/core/multiplayer/hosting-rights'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import { and, asc, desc, eq, inArray, type SQL, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { MultiplayerActor } from '../../domain/actor'
import {
  type HostingRightsReader,
  HostingRightsUnavailable,
} from '../../domain/ports/hosting-rights.port'
import { RoomRefusal } from '../../domain/room-refusal'
import {
  admissionRequests,
  reports,
  roomParticipants,
  rooms,
} from '../../infrastructure/persistence/drizzle/schema'
import { moderationDecisions } from '../../infrastructure/persistence/drizzle/schema-moderation'
import {
  type MultiplayerDatabase,
  type RoomTransaction,
  roomAuthorScope,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'
import { correlationId } from '../observability/request-context'
import { closeLockedRoom } from '../rooms/close-room'

const READERS = new Set<string>(TEAM_ROLES)
const MODERATORS = new Set<string>(TEAM_ADMIN_ROLES)
/** O motivo gravado na sala que a equipe encerrou (`rooms.close_reason`). */
export const ADMIN_CLOSE_REASON = 'admin-closed' satisfies RoomCloseReason
export const FUSO = 'America/Sao_Paulo'
const uuid = z.uuid()
type Room = typeof rooms.$inferSelect
type Seat = typeof roomParticipants.$inferSelect
const STATE_STATUSES: Record<AdminRoomState, readonly Room['status'][]> = {
  waiting: ['reserved', 'lobby'],
  playing: ['running'],
  recovering: ['recovering', 'draining'],
}
const CursorSchema = z.tuple([z.iso.datetime({ offset: true }), z.uuid()])

const refuse = (code: ConstructorParameters<typeof RoomRefusal>[0]): never => {
  throw new RoomRefusal(code)
}

/**
 * A equipe falando por si mesma: ler é `TEAM_ROLES`, moderar é `TEAM_ADMIN_ROLES`. Sessão em nome
 * de outro (suporte, perfil, Kids) nunca. Conferido antes de tocar o banco.
 */
export function assertTeamActor(actor: MultiplayerActor, need: 'read' | 'moderate'): void {
  if (actor.delegatedSession || actor.subjectId.toLowerCase() !== actor.accountId.toLowerCase())
    refuse('SPACE_FORBIDDEN')
  if (!READERS.has(actor.role)) refuse('SPACE_FORBIDDEN')
  if (need === 'moderate' && !MODERATORS.has(actor.role)) refuse('SPACE_FORBIDDEN')
}

/**
 * Onde a sala aberta mora agora, localizada ANTES de fechar no banco (depois, o banco já não diz)
 * e avisada depois. O aviso é melhor esforço: a sala percebe o fechamento na renovação da posse.
 */
export interface AdminRoomsNotifier {
  locate(roomId: string): Promise<{ closed(): Promise<void> }>
}

/**
 * O Admin › Conteúdo › Multiplayer no serviço de salas (MP-48): as salas abertas, as denúncias com
 * a decisão e o motivo, e os números de uso. Ler é da equipe (`TEAM_ROLES`); encerrar e decidir
 * pedem a moderação (`TEAM_ADMIN_ROLES`), na borda e de novo aqui. Sessão em nome de outro
 * (suporte, perfil, Kids, computador, convidado) nunca. Os nomes reais quem põe é o BFF do Admin.
 */
export class AdminRoomsService {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      clock: () => Date
      notify?: AdminRoomsNotifier
      onNotifyFailed?: (error: unknown) => void
      /**
       * MP-48 (28/12): o direito de quem abriu, resolvido pelo Members agora (fonte, prazo e
       * carências). Sem ele, ou fora do ar, a tela mostra só o que a sala gravou.
       */
      rights?: HostingRightsReader
    },
  ) {}

  /**
   * As salas abertas agora (padrão) ou, com `status: 'closed'` (MP-48, 28/12), as encerradas nos
   * últimos `ADMIN_CLOSED_ROOMS_DAYS` dias, da mais recente para a mais antiga, com o código do
   * fim que o serviço gravou. `origin` filtra pela origem do jogo (a fila das publicações).
   */
  async listRooms(actor: MultiplayerActor, query: AdminRoomsQuery): Promise<AdminRoomsPage> {
    this.assertTeam(actor, 'read')
    const now = this.deps.clock()
    const closed = query.status === 'closed'
    // A ordem e o cursor: a criação nas abertas; o fim nas encerradas.
    const orderAt = closed ? rooms.closedAt : rooms.createdAt
    const filters: SQL[] = [
      closed
        ? sql`(${rooms.status} = 'closed' and ${rooms.closedAt} >= ${new Date(now.getTime() - ADMIN_CLOSED_ROOMS_DAYS * 86_400_000).toISOString()}::timestamptz)`
        : this.openNow(now),
    ]
    if (query.origin !== 'all') filters.push(eq(rooms.originKind, query.origin))
    if (query.state !== 'all') filters.push(inArray(rooms.status, [...STATE_STATUSES[query.state]]))
    if (query.engine !== 'all')
      filters.push(sql`${rooms.manifest}->'engine'->>'engineId' = ${query.engine}`)
    const search = roomSearch(query)
    if (search) filters.push(search)
    const [counted] = await this.deps.db
      .select({ total: sql<number>`count(*)::int` })
      .from(rooms)
      .where(and(...filters))
    const after = cursorOf(query.cursor)
    if (after)
      filters.push(
        sql`(${orderAt} < ${after.at}::timestamptz or (${orderAt} = ${after.at}::timestamptz and ${rooms.id} < ${after.id}::uuid))`,
      )
    const page = await this.deps.db
      .select()
      .from(rooms)
      .where(and(...filters))
      .orderBy(desc(orderAt), desc(rooms.id))
      .limit(query.limit + 1)
    const shown = page.slice(0, query.limit)
    const ids = shown.map((room) => room.id)
    const [players, reportsOpen] = await Promise.all([
      this.players(ids, now),
      this.openReports(ids),
    ])
    const last = shown.at(-1)
    return {
      rooms: shown.map(
        (room): AdminRoom => ({
          roomId: room.id,
          code: room.id.slice(0, 8),
          engineId: room.manifest.engine.engineId,
          projectId: room.projectId,
          title: room.title,
          author: {
            profileId: room.authorProfileId,
            accountId: room.authorAccountId,
            audience: room.audience,
          },
          hostProfileId: room.hostProfileId,
          players: players.get(room.id) ?? 0,
          capacity: 4,
          state: rowStateOf(room),
          openedAt: room.createdAt.toISOString(),
          openReports: reportsOpen.get(room.id) ?? 0,
          origin: {
            kind: room.originKind,
            publicationId: room.publicationId,
            revision: room.revision,
          },
          closedAt: room.status === 'closed' ? (room.closedAt?.toISOString() ?? null) : null,
          closeReason: room.status === 'closed' ? room.closeReason : null,
        }),
      ),
      total: counted?.total ?? 0,
      nextCursor:
        page.length > query.limit && last
          ? cursorFor((closed ? last.closedAt : last.createdAt) ?? last.createdAt, last.id)
          : null,
    }
  }

  /**
   * MP-48 (28/12/2026): o direito de quem abriu a sala, só leitura. O que a sala gravou (o fim do
   * direito, a próxima reconferência, a versão da regra, a época e a origem do jogo) e o que o
   * Members resolve AGORA para o autor (fonte, prazo e carências). A sala da turma (o direito é
   * da escola) e a prévia da equipe não perguntam ao Members.
   */
  async roomRights(actor: MultiplayerActor, rawRoomId: string): Promise<AdminRoomRights> {
    this.assertTeam(actor, 'read')
    const roomId = this.idOf(rawRoomId)
    const [room] = await this.deps.db.select().from(rooms).where(eq(rooms.id, roomId))
    if (!room) return refuse('INVITE_INVALID')
    const school = room.schoolClassId !== null || room.originKind === 'school-lesson-draft'
    const preview = room.policyVersion === TEAM_PREVIEW_HOSTING_POLICY_VERSION
    const skipped = school ? 'school' : preview ? 'team-preview' : null
    let current: StaffHostingRights | null = null
    if (!skipped && this.deps.rights)
      try {
        // MP-47 (29/12/2026): o nome de quem convidou é só do responsável; a equipe não o recebe.
        current = staffHostingRightsOf(
          await this.deps.rights.rightsOf({
            audience: room.audience,
            profileId: room.authorProfileId,
          }),
        )
      } catch (error) {
        // O Members fora do ar: só o que a sala gravou. Outro erro sobe.
        if (!(error instanceof HostingRightsUnavailable)) throw error
        current = null
      }
    return {
      roomId: room.id,
      code: room.id.slice(0, 8),
      author: {
        profileId: room.authorProfileId,
        accountId: room.authorAccountId,
        audience: room.audience,
      },
      open: room.status !== 'closed',
      recorded: {
        accessEnd: room.accessEnd?.toISOString() ?? null,
        recheckAt: room.rightsRecheckAt?.toISOString() ?? null,
        policyVersion: room.policyVersion,
        rightsEpoch: room.rightsEpoch,
        origin: room.originKind,
        space: room.spaceKind,
        school,
      },
      current,
      currentSkipped: skipped,
    }
  }

  /** Encerra a sala pela equipe, com o motivo. Já fechada: nada muda e o motivo não é gravado. */
  async closeRoom(
    actor: MultiplayerActor,
    rawRoomId: string,
    reason: string,
  ): Promise<{ closed: true; alreadyClosed: boolean }> {
    this.assertTeam(actor, 'moderate')
    const roomId = this.idOf(rawRoomId)
    const known = await this.peek(roomId)
    if (!known) return refuse('INVITE_INVALID')
    if (known.status === 'closed') return { closed: true, alreadyClosed: true }
    const owner = await this.locate(roomId)
    const changed = await this.inRoom(known, async (context, room) => {
      if (room.status === 'closed') return false
      const now = this.deps.clock()
      await closeLockedRoom(context, room, ADMIN_CLOSE_REASON, now)
      await context.db.insert(moderationDecisions).values({
        id: randomUUID(),
        kind: 'room-close',
        roomId: room.id,
        reportId: null,
        actorAccountId: actor.accountId.toLowerCase(),
        actorRole: actor.role,
        reason,
        correlationId: correlationId(),
        createdAt: now,
      })
      return true
    })
    if (changed && owner) await this.tell(() => owner.closed())
    return { closed: true, alreadyClosed: !changed }
  }

  async listReports(actor: MultiplayerActor, query: AdminReportsQuery): Promise<AdminReportsPage> {
    this.assertTeam(actor, 'read')
    const filters: SQL[] = []
    if (query.status !== 'all') filters.push(eq(reports.status, query.status))
    if (query.reason !== 'all') filters.push(eq(reports.reason, query.reason))
    const search = reportSearch(query)
    if (search) filters.push(search)
    const after = cursorOf(query.cursor)
    if (after)
      filters.push(
        sql`(${reports.createdAt} < ${after.at}::timestamptz or (${reports.createdAt} = ${after.at}::timestamptz and ${reports.id} < ${after.id}::uuid))`,
      )
    const [page, [open]] = await Promise.all([
      this.deps.db
        .select()
        .from(reports)
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(reports.createdAt), desc(reports.id))
        .limit(query.limit + 1),
      this.deps.db
        .select({ count: sql<number>`count(*)::int` })
        .from(reports)
        .where(eq(reports.status, 'open')),
    ])
    const shown = page.slice(0, query.limit)
    const views = await this.views(shown)
    const last = shown.at(-1)
    return {
      reports: views,
      openCount: open?.count ?? 0,
      nextCursor: page.length > query.limit && last ? cursorFor(last.createdAt, last.id) : null,
    }
  }

  /**
   * Decide a denúncia: resolver sem encerrar, ou encerrar a sala. Uma decisão por denúncia: quem
   * chega depois recebe a decisão gravada (`alreadyDecided`), sem gravar outra.
   */
  async decideReport(
    actor: MultiplayerActor,
    rawReportId: string,
    input: AdminReportDecisionInput,
  ): Promise<{ report: AdminReport; alreadyDecided: boolean }> {
    this.assertTeam(actor, 'moderate')
    const reportId = this.idOf(rawReportId)
    const [found] = await this.deps.db.select().from(reports).where(eq(reports.id, reportId))
    if (!found) return refuse('INVITE_INVALID')
    if (found.status === 'closed')
      return { report: await this.view(reportId), alreadyDecided: true }
    let decided = false
    if (input.decision === 'resolve') {
      decided = await this.deps.db.transaction(async (tx) => {
        const [row] = await tx.select().from(reports).where(eq(reports.id, reportId)).for('update')
        if (row?.status !== 'open') return false
        await this.settle(tx, row.id, row.roomId, 'report-resolve', actor, input.reason)
        return true
      })
    } else {
      if (!found.roomId) return refuse('RULES_INVALID')
      const known = await this.peek(found.roomId)
      if (!known) return refuse('RULES_INVALID')
      const owner = known.status === 'closed' ? null : await this.locate(known.id)
      let closedNow = false
      decided = await this.inRoom(known, async (context, room) => {
        const [row] = await context.db
          .select()
          .from(reports)
          .where(eq(reports.id, reportId))
          .for('update')
        if (row?.status !== 'open') return false
        if (room.status !== 'closed') {
          await closeLockedRoom(context, room, ADMIN_CLOSE_REASON, this.deps.clock())
          closedNow = true
        }
        await this.settle(context.db, row.id, room.id, 'report-close-room', actor, input.reason)
        return true
      })
      if (closedNow && owner) await this.tell(() => owner.closed())
    }
    return { report: await this.view(reportId), alreadyDecided: !decided }
  }

  /** Números do próprio serviço de salas, sem dado de criança. "Hoje" é o dia de São Paulo. */
  async usage(actor: MultiplayerActor, query: AdminUsageQuery = {}): Promise<AdminUsage> {
    this.assertTeam(actor, 'read')
    // As contas de teste (a lista do Admin) ficam fora: as salas que elas abriram e quem jogou nelas.
    const excluded = [...new Set(query.excludeAccountIds ?? [])]
    const notTest = excluded.length
      ? sql`and author_account_id not in (${sql.join(
          excluded.map((id) => sql`${id}::uuid`),
          sql`, `,
        )})`
      : sql``
    const notTestRoom = excluded.length
      ? sql`${rooms.authorAccountId} not in (${sql.join(
          excluded.map((id) => sql`${id}::uuid`),
          sql`, `,
        )})`
      : sql`true`
    const now = this.deps.clock()
    const at = now.toISOString()
    const dayStart = sql`(date_trunc('day', ${at}::timestamptz at time zone ${FUSO}) at time zone ${FUSO})`
    const open = sql`(${this.openNow(now)} and ${notTestRoom})`
    const [[openRooms], [playersNow], [hours], peakRows, byEngine] = await Promise.all([
      this.deps.db.select({ count: sql<number>`count(*)::int` }).from(rooms).where(open),
      this.deps.db
        .select({ count: sql<number>`count(*)::int` })
        .from(roomParticipants)
        .innerJoin(rooms, eq(rooms.id, roomParticipants.roomId))
        .where(and(open, activeSeat(now))),
      this.deps.db.execute<{
        today: number | string | null
        yesterday: number | string | null
      }>(sql`
        select
          coalesce(sum(extract(epoch from (least(coalesce(closed_at, ${at}::timestamptz), ${at}::timestamptz) - greatest(created_at, ${dayStart})))) filter (where created_at < ${at}::timestamptz and coalesce(closed_at, ${at}::timestamptz) > ${dayStart}), 0) / 3600.0 as today,
          coalesce(sum(extract(epoch from (least(coalesce(closed_at, ${dayStart}), ${dayStart}) - greatest(created_at, ${dayStart} - interval '1 day')))) filter (where created_at < ${dayStart} and coalesce(closed_at, ${at}::timestamptz) > ${dayStart} - interval '1 day'), 0) / 3600.0 as yesterday
        from multiplayer.rooms
        where created_at < ${at}::timestamptz ${notTest}
          and coalesce(closed_at, ${at}::timestamptz) > ${dayStart} - interval '1 day'
      `),
      this.deps.db.execute<{ at: string | Date; rooms: number | string }>(sql`
        with spans as (
          select greatest(created_at, ${dayStart}) as a,
                 least(coalesce(closed_at, ${at}::timestamptz), ${at}::timestamptz) as b
          from multiplayer.rooms
          where created_at < ${at}::timestamptz ${notTest}
            and coalesce(closed_at, ${at}::timestamptz) > ${dayStart}
        ),
        edges as (
          select a as t, 1 as d from spans where b > a
          union all
          select b as t, -1 as d from spans where b > a
        ),
        running as (
          select t, sum(d) over (order by t, d rows between unbounded preceding and current row) as c
          from edges
        )
        select t as at, c as rooms from running order by c desc, t asc limit 1
      `),
      this.deps.db.execute<{ engine: string; hours: number | string }>(sql`
        select manifest->'engine'->>'engineId' as engine,
               sum(extract(epoch from (least(coalesce(closed_at, ${at}::timestamptz), ${at}::timestamptz) - greatest(created_at, ${at}::timestamptz - interval '7 days')))) / 3600.0 as hours
        from multiplayer.rooms
        where created_at < ${at}::timestamptz ${notTest}
          and coalesce(closed_at, ${at}::timestamptz) > ${at}::timestamptz - interval '7 days'
        group by 1
        order by 2 desc
      `),
    ])
    const peak = [...peakRows][0]
    return {
      openRooms: openRooms?.count ?? 0,
      playersNow: playersNow?.count ?? 0,
      maxRoomsPerProfile: 3,
      roomHoursToday: tenths(hours?.today),
      roomHoursYesterday: tenths(hours?.yesterday),
      peakToday:
        peak && Number(peak.rooms) > 0
          ? { rooms: Number(peak.rooms), at: new Date(peak.at).toISOString() }
          : null,
      hoursByEngine: [...byEngine].flatMap((row) => {
        const engine = AdminEngineIdSchema.safeParse(row.engine)
        return engine.success ? [{ engineId: engine.data, hours: tenths(row.hours) }] : []
      }),
      generatedAt: at,
      excludedAccounts: excluded.length,
    }
  }

  /** A denúncia como o Admin lê: a sala, quem estava nela e a decisão gravada. */
  private async view(reportId: string): Promise<AdminReport> {
    const [row] = await this.deps.db.select().from(reports).where(eq(reports.id, reportId))
    if (!row) return refuse('INVITE_INVALID')
    const [view] = await this.views([row])
    return view ?? refuse('INVITE_INVALID')
  }

  private async views(rows: readonly (typeof reports.$inferSelect)[]): Promise<AdminReport[]> {
    if (!rows.length) return []
    const roomIds = [...new Set(rows.flatMap((row) => (row.roomId ? [row.roomId] : [])))]
    const reportIds = rows.map((row) => row.id)
    const [roomRows, seats, approvals, decisions] = await Promise.all([
      roomIds.length
        ? this.deps.db.select().from(rooms).where(inArray(rooms.id, roomIds))
        : Promise.resolve([] as Room[]),
      roomIds.length
        ? this.deps.db
            .select()
            .from(roomParticipants)
            .where(inArray(roomParticipants.roomId, roomIds))
            .orderBy(asc(roomParticipants.slot), asc(roomParticipants.joinedAt))
        : Promise.resolve([] as Seat[]),
      roomIds.length
        ? this.deps.db
            .select({
              roomId: admissionRequests.roomId,
              profileId: admissionRequests.profileId,
              accountId: admissionRequests.participantAccountId,
              audience: admissionRequests.participantAudience,
              label: admissionRequests.displayLabel,
              via: admissionRequests.guardianVia,
              guardianAccountId: admissionRequests.guardianAccountId,
            })
            .from(admissionRequests)
            .where(
              and(
                inArray(admissionRequests.roomId, roomIds),
                inArray(admissionRequests.status, ['approved', 'revoked']),
              ),
            )
            .orderBy(desc(admissionRequests.createdAt))
        : Promise.resolve([]),
      this.deps.db
        .select()
        .from(moderationDecisions)
        .where(inArray(moderationDecisions.reportId, reportIds)),
    ])
    const now = this.deps.clock()
    const roomsById = new Map(roomRows.map((room) => [room.id, room]))
    const decisionOf = new Map(decisions.map((decision) => [decision.reportId, decision]))
    const approvalOf = new Map<string, (typeof approvals)[number]>()
    for (const approval of approvals) {
      const key = `${approval.roomId}:${approval.profileId}`
      if (!approvalOf.has(key)) approvalOf.set(key, approval)
    }
    return rows.map((row): AdminReport => {
      const room = row.roomId ? roomsById.get(row.roomId) : undefined
      const decision = decisionOf.get(row.id)
      const inRoom = room ? seats.filter((seat) => seat.roomId === room.id) : []
      const reporterSeat = inRoom.find((seat) => seat.profileId === row.reporterProfileId)
      return {
        id: row.id,
        reason: row.reason,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        closedAt: row.closedAt?.toISOString() ?? null,
        decision:
          decision && decision.kind !== 'room-close'
            ? {
                kind: decision.kind === 'report-resolve' ? 'resolve' : 'close-room',
                reason: decision.reason,
                decidedAt: decision.createdAt.toISOString(),
                decidedByAccountId: decision.actorAccountId,
              }
            : null,
        reporter: row.reporterProfileId
          ? { profileId: row.reporterProfileId, slot: reporterSeat?.slot ?? null }
          : null,
        room: room
          ? {
              roomId: room.id,
              code: room.id.slice(0, 8),
              engineId: room.manifest.engine.engineId,
              projectId: room.projectId,
              title: room.title,
              author: {
                profileId: room.authorProfileId,
                accountId: room.authorAccountId,
                audience: room.audience,
              },
              open: room.status !== 'closed',
              state: stateOf(room),
              openedAt: room.createdAt.toISOString(),
              closedAt: room.closedAt?.toISOString() ?? null,
              participants: inRoom.slice(0, 32).map((seat): AdminRoomParticipant => {
                const approval = approvalOf.get(`${room.id}:${seat.profileId}`)
                const author = seat.profileId === room.authorProfileId
                return {
                  slot: seat.slot,
                  profileId: seat.profileId,
                  accountId:
                    approval?.accountId ??
                    seat.sessionAccountId ??
                    (author ? room.authorAccountId : null),
                  // O aluno da escola (`school`) é criança para o Admin; o pedido do colega da
                  // turma entra como `other` (a visão do Admin não muda com a sala da turma).
                  audience:
                    approval?.audience === 'school'
                      ? 'kids'
                      : (approval?.audience ?? (author ? room.audience : null)),
                  label: approval?.label ?? null,
                  author,
                  host: seat.profileId === room.hostProfileId,
                  present: room.status !== 'closed' && seatCounts(seat, now),
                  entry: {
                    via: author
                      ? 'host'
                      : approval?.via === 'school_class'
                        ? 'other'
                        : (approval?.via ?? 'other'),
                    guardianAccountId:
                      approval?.via === 'guardian' ? (approval.guardianAccountId ?? null) : null,
                  },
                }
              }),
            }
          : null,
      }
    })
  }

  /** Fecha a denúncia e grava a decisão, na mesma transação de quem chamou. */
  private async settle(
    tx: RoomTransaction['db'],
    reportId: string,
    roomId: string | null,
    kind: 'report-resolve' | 'report-close-room',
    actor: MultiplayerActor,
    reason: string,
  ) {
    const now = this.deps.clock()
    await tx
      .update(reports)
      .set({ status: 'closed', closedAt: now, closedByAccountId: actor.accountId.toLowerCase() })
      .where(eq(reports.id, reportId))
    await tx.insert(moderationDecisions).values({
      id: randomUUID(),
      kind,
      roomId,
      reportId,
      actorAccountId: actor.accountId.toLowerCase(),
      actorRole: actor.role,
      reason,
      correlationId: correlationId(),
      createdAt: now,
    })
  }

  /** Salas que contam como abertas agora (a reservada só enquanto a posse do processo vale). */
  private openNow(now: Date): SQL {
    return sql`(${rooms.status} in ('lobby','running','recovering','draining') or (${rooms.status} = 'reserved' and ${rooms.leaseUntil} > ${now.toISOString()}::timestamptz))`
  }

  private async players(roomIds: readonly string[], now: Date): Promise<Map<string, number>> {
    const result = new Map<string, number>()
    if (!roomIds.length) return result
    const rows = await this.deps.db
      .select({ roomId: roomParticipants.roomId, count: sql<number>`count(*)::int` })
      .from(roomParticipants)
      .where(and(inArray(roomParticipants.roomId, [...roomIds]), activeSeat(now)))
      .groupBy(roomParticipants.roomId)
    for (const row of rows) result.set(row.roomId, row.count)
    return result
  }

  private async openReports(roomIds: readonly string[]): Promise<Map<string, number>> {
    const result = new Map<string, number>()
    if (!roomIds.length) return result
    const rows = await this.deps.db
      .select({ roomId: reports.roomId, count: sql<number>`count(*)::int` })
      .from(reports)
      .where(and(inArray(reports.roomId, [...roomIds]), eq(reports.status, 'open')))
      .groupBy(reports.roomId)
    for (const row of rows) if (row.roomId) result.set(row.roomId, row.count)
    return result
  }

  private async peek(roomId: string) {
    const [room] = await this.deps.db
      .select({
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
        status: rooms.status,
      })
      .from(rooms)
      .where(eq(rooms.id, roomId))
    return room ? { id: roomId, ...room } : null
  }

  /** A sala travada na ordem do serviço; se a vez de anfitrião mudou no meio, lê de novo uma vez. */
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
          return room ? { value: await work(context, room) } : null
        },
      )
      if (result) return result.value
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

  private async tell(work: () => Promise<void>) {
    try {
      await work()
    } catch (error) {
      this.deps.onNotifyFailed?.(error)
    }
  }

  /** A equipe falando por si; a moderação pede a administração. */
  private assertTeam(actor: MultiplayerActor, need: 'read' | 'moderate') {
    assertTeamActor(actor, need)
  }

  private idOf(raw: string): string {
    const parsed = uuid.safeParse(raw)
    if (!parsed.success) return refuse('RULES_INVALID')
    return parsed.data.toLowerCase()
  }
}

/** O estado de uma linha da lista: o da sala aberta, ou encerrada. */
function rowStateOf(room: Room): AdminRoomRowState {
  if (room.status === 'closed') return 'closed'
  return stateOf(room) ?? 'waiting'
}

function stateOf(room: Room): AdminRoomState | null {
  if (room.status === 'reserved' || room.status === 'lobby') return 'waiting'
  if (room.status === 'running') return 'playing'
  if (room.status === 'recovering' || room.status === 'draining') return 'recovering'
  return null
}

/** Quem ocupa lugar agora (reserva ou volta vencida não conta), em SQL. */
function activeSeat(now: Date): SQL {
  const at = now.toISOString()
  return sql`(${roomParticipants.status} = 'connected' or (${roomParticipants.status} = 'reserved' and ${roomParticipants.reservationUntil} > ${at}::timestamptz) or (${roomParticipants.status} = 'reconnecting' and ${roomParticipants.reconnectUntil} > ${at}::timestamptz))`
}

function seatCounts(seat: Seat, now: Date): boolean {
  if (seat.status === 'connected') return true
  if (seat.status === 'reserved')
    return seat.reservationUntil !== null && seat.reservationUntil > now
  if (seat.status === 'reconnecting')
    return seat.reconnectUntil !== null && seat.reconnectUntil > now
  return false
}

function cursorFor(at: Date, id: string): string {
  return Buffer.from(JSON.stringify([at.toISOString(), id])).toString('base64url')
}

function cursorOf(raw: string | undefined): { at: string; id: string } | null {
  if (!raw) return null
  try {
    const parsed = CursorSchema.safeParse(JSON.parse(Buffer.from(raw, 'base64url').toString()))
    if (!parsed.success) return refuse('RULES_INVALID')
    return { at: new Date(parsed.data[0]).toISOString(), id: parsed.data[1].toLowerCase() }
  } catch (error) {
    if (error instanceof RoomRefusal) throw error
    return refuse('RULES_INVALID')
  }
}

function tenths(value: number | string | null | undefined): number {
  const number = Number(value ?? 0)
  return Number.isFinite(number) && number > 0 ? Math.round(number * 10) / 10 : 0
}

/** `%` e `_` da busca valem como letra, não como curinga. */
function likeOf(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`
}

/**
 * A busca da lista de salas (MP-48): o começo do código, um pedaço do nome do jogo e as pessoas
 * achadas pelo nome no Auth (o autor, pela conta ou pelo perfil). Basta casar um.
 */
function roomSearch(query: Pick<AdminRoomsQuery, 'code' | 'title' | 'people'>): SQL | null {
  const any: SQL[] = []
  if (query.code) any.push(sql`${rooms.id}::text like ${`${query.code}%`}`)
  if (query.title) any.push(sql`${rooms.title} ilike ${likeOf(query.title)}`)
  if (query.people?.length)
    any.push(
      sql`(${inArray(rooms.authorAccountId, query.people)} or ${inArray(rooms.authorProfileId, query.people)})`,
    )
  return any.length ? sql`(${sql.join(any, sql` or `)})` : null
}

/**
 * A busca das denúncias: pela sala (código e nome do jogo) e pelas pessoas (quem denunciou, quem
 * abriu a sala e quem esteve nela).
 */
function reportSearch(query: Pick<AdminReportsQuery, 'code' | 'title' | 'people'>): SQL | null {
  const any: SQL[] = []
  if (query.code) any.push(sql`${reports.roomId}::text like ${`${query.code}%`}`)
  if (query.title)
    any.push(
      sql`exists (select 1 from ${rooms} where ${rooms.id} = ${reports.roomId} and ${rooms.title} ilike ${likeOf(query.title)})`,
    )
  if (query.people?.length) {
    const people = query.people
    any.push(inArray(reports.reporterProfileId, people))
    any.push(
      sql`exists (select 1 from ${rooms} where ${rooms.id} = ${reports.roomId} and (${inArray(rooms.authorAccountId, people)} or ${inArray(rooms.authorProfileId, people)}))`,
    )
    any.push(
      sql`exists (select 1 from ${roomParticipants} where ${roomParticipants.roomId} = ${reports.roomId} and (${inArray(roomParticipants.profileId, people)} or ${inArray(roomParticipants.sessionAccountId, people)}))`,
    )
  }
  return any.length ? sql`(${sql.join(any, sql` or `)})` : null
}
