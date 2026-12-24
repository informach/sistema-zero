import { and, eq, inArray, isNotNull, lte, or, type SQL, sql } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import {
  admissionRequests,
  idempotencyKeys,
  reports,
  roomCommands,
  roomEvents,
  roomInvitations,
  roomJournalPurges,
  rooms,
  trustedPlayLinks,
  upgradeTicketUses,
} from '../../infrastructure/persistence/drizzle/schema'
import {
  moderationDecisions,
  schoolRoomActions,
} from '../../infrastructure/persistence/drizzle/schema-moderation'
import type { MultiplayerDatabase } from '../../infrastructure/persistence/drizzle/transaction'
import { PRIVACY_RETENTION } from './retention-policy'

/** Linhas por apagamento; a volta seguinte continua o que sobrou. */
const BATCH = 500
/** Lotes de cada tipo por volta (no máximo `BATCH * PASSES` linhas de cada). */
const PASSES = 20

export interface RetentionReport {
  invitations: number
  technical: number
  closedRoomNames: number
  audit: number
  rooms: number
  links: number
  /** Denúncias abertas há mais de 90 dias: seguram a sala e pedem decisão da equipe. */
  heldReports: number
}

const NO_OPEN_REPORT = sql`not exists (select 1 from ${reports} where ${reports.roomId} = ${rooms.id} and ${reports.status} = 'open')`

/**
 * A guarda dos registros do Multiplayer (MP-55), por prazo (`PRIVACY_RETENTION`):
 * - convite inválido (vencido, revogado ou de sala fechada) sai em 24 h, com a referência dos
 *   pedidos que o citavam;
 * - o registro técnico sai em 7 dias: eventos da sala, bilhetes usados, chaves de repetição
 *   vencidas, comandos de sala fechada e os nomes (quem abriu, o jogo) da sala fechada;
 * - a auditoria minimizada sai em 90 dias: denúncia resolvida, decisão da equipe, registro da escola
 *   e a sala fechada inteira (lugares, pedidos, convites e bloqueios em cascata);
 * - denúncia ABERTA segura a sala e o que a cita, sem prazo, até a equipe decidir (retenção
 *   justificada; a decisão fica registrada). As que passam de 90 dias aparecem no relatório.
 * O diário cifrado (checkpoints e lotes) da sala fechada sai em 24 h pelo `JournalRetentionService`.
 * Idempotente entre réplicas: cada passo apaga por lotes o que já venceu.
 */
export class PrivacyRetentionService {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      clock: () => Date
      /** O diário cifrado tem armazenamento próprio: a sala só sai depois da limpeza dele. */
      journalStored: boolean
    },
  ) {}

  async sweep(): Promise<RetentionReport> {
    const now = this.deps.clock().getTime()
    const since = (ms: number) => new Date(now - ms).toISOString()
    const invalidSince = since(PRIVACY_RETENTION.invalidInvitationMs)
    const technicalSince = since(PRIVACY_RETENTION.technicalJournalMs)
    const auditSince = since(PRIVACY_RETENTION.moderationAuditMs)
    const db = this.deps.db
    const report: RetentionReport = {
      invitations: 0,
      technical: 0,
      closedRoomNames: 0,
      audit: 0,
      rooms: 0,
      links: 0,
      heldReports: 0,
    }

    // Convites inválidos há mais de 24 h (o código só servia para pedir a entrada).
    report.invitations = await this.batches(async () => {
      const doomed = await db
        .select({ id: roomInvitations.id })
        .from(roomInvitations)
        .innerJoin(rooms, eq(rooms.id, roomInvitations.roomId))
        .where(
          or(
            lte(roomInvitations.revokedAt, new Date(invalidSince)),
            lte(roomInvitations.expiresAt, new Date(invalidSince)),
            and(eq(rooms.status, 'closed'), lte(rooms.closedAt, new Date(invalidSince))),
          ),
        )
        .limit(BATCH)
      if (!doomed.length) return 0
      const ids = doomed.map((row) => row.id)
      return db.transaction(async (tx) => {
        await tx
          .update(admissionRequests)
          .set({ invitationId: null })
          .where(inArray(admissionRequests.invitationId, ids))
        const gone = await tx
          .delete(roomInvitations)
          .where(inArray(roomInvitations.id, ids))
          .returning({ id: roomInvitations.id })
        return gone.length
      })
    })

    // Registro técnico: 7 dias.
    report.technical += await this.batches(() =>
      this.deleteBatch(roomEvents, sql`${roomEvents.createdAt} <= ${technicalSince}::timestamptz`),
    )
    report.technical += await this.batches(() =>
      this.deleteBatch(
        upgradeTicketUses,
        sql`${upgradeTicketUses.expiresAt} <= ${technicalSince}::timestamptz`,
      ),
    )
    report.technical += await this.batches(() =>
      this.deleteBatch(
        idempotencyKeys,
        sql`${idempotencyKeys.expiresAt} <= ${technicalSince}::timestamptz`,
      ),
    )
    report.technical += await this.batches(() =>
      this.deleteBatch(
        roomCommands,
        sql`exists (select 1 from ${rooms} where ${rooms.id} = ${roomCommands.roomId} and ${rooms.status} = 'closed' and ${rooms.closedAt} <= ${technicalSince}::timestamptz)`,
      ),
    )
    // Os nomes da sala fechada há 7 dias (sem denúncia aberta): a sala fica só com ids e horários.
    report.closedRoomNames = await this.batches(async () => {
      const doomed = await db
        .select({ id: rooms.id })
        .from(rooms)
        .where(
          and(
            eq(rooms.status, 'closed'),
            lte(rooms.closedAt, new Date(technicalSince)),
            or(isNotNull(rooms.hostLabel), isNotNull(rooms.title)),
            NO_OPEN_REPORT,
          ),
        )
        .limit(BATCH)
      if (!doomed.length) return 0
      const changed = await db
        .update(rooms)
        .set({ hostLabel: null, title: null })
        .where(
          inArray(
            rooms.id,
            doomed.map((row) => row.id),
          ),
        )
        .returning({ id: rooms.id })
      return changed.length
    })

    // Auditoria minimizada: 90 dias.
    report.audit += await this.batches(() =>
      this.deleteBatch(
        moderationDecisions,
        sql`${moderationDecisions.createdAt} <= ${auditSince}::timestamptz`,
      ),
    )
    report.audit += await this.batches(() =>
      this.deleteBatch(
        schoolRoomActions,
        sql`${schoolRoomActions.createdAt} <= ${auditSince}::timestamptz`,
      ),
    )
    report.audit += await this.batches(() =>
      this.deleteBatch(
        reports,
        sql`${reports.status} = 'closed' and ${reports.closedAt} <= ${auditSince}::timestamptz`,
      ),
    )
    // A sala fechada há 90 dias, sem denúncia aberta e com o diário cifrado já limpo.
    report.rooms = await this.batches(async () => {
      const filters: SQL[] = [
        eq(rooms.status, 'closed'),
        lte(rooms.closedAt, new Date(auditSince)),
        NO_OPEN_REPORT,
      ]
      if (this.deps.journalStored) filters.push(isNotNull(roomJournalPurges.roomId))
      const doomed = await db
        .select({ id: rooms.id })
        .from(rooms)
        .leftJoin(roomJournalPurges, eq(roomJournalPurges.roomId, rooms.id))
        .where(and(...filters))
        .limit(BATCH)
      if (!doomed.length) return 0
      const ids = doomed.map((row) => row.id)
      return db.transaction(async (tx) => {
        await tx.delete(idempotencyKeys).where(inArray(idempotencyKeys.resultRoomId, ids))
        const gone = await tx
          .delete(rooms)
          .where(and(inArray(rooms.id, ids), eq(rooms.status, 'closed')))
          .returning({ id: rooms.id })
        return gone.length
      })
    })
    // Vínculo de confiança desfeito há 90 dias que nenhum pedido cita mais.
    report.links = await this.batches(() =>
      this.deleteBatch(
        trustedPlayLinks,
        sql`${trustedPlayLinks.revokedAt} <= ${auditSince}::timestamptz and not exists (select 1 from ${admissionRequests} where ${admissionRequests.trustedLinkId} = ${trustedPlayLinks.id})`,
      ),
    )
    const [held] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reports)
      .where(and(eq(reports.status, 'open'), lte(reports.createdAt, new Date(auditSince))))
    report.heldReports = held?.count ?? 0
    return report
  }

  /** Repete um lote até ele vir menor que o teto (ou o teto de lotes da volta). */
  private async batches(work: () => Promise<number>): Promise<number> {
    let total = 0
    for (let pass = 0; pass < PASSES; pass++) {
      const removed = await work()
      total += removed
      if (removed < BATCH) break
    }
    return total
  }

  /**
   * Apaga até `BATCH` linhas que casam com a condição (pela posição física da linha, o que vale
   * para as tabelas de chave simples e composta do mesmo jeito).
   */
  private async deleteBatch(table: PgTable, where: SQL): Promise<number> {
    const rows = await this.deps.db.execute(
      sql`delete from ${table} where ctid = any(array(select ctid from ${table} where ${where} limit ${BATCH})) returning 1 as gone`,
    )
    return [...rows].length
  }
}
