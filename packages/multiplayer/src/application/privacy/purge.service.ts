import type { ProfileRevocation } from '@sistemazero/core/multiplayer/profile-revocation'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import {
  type SubjectPurgeCommand,
  SubjectPurgeCommandSchema,
  type SubjectPurgeReceipt,
} from '@sistemazero/core/multiplayer/subject-purge'
import {
  and,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  lte,
  ne,
  or,
  type SQL,
  sql,
} from 'drizzle-orm'
import { z } from 'zod'
import type {
  CheckpointBlobLister,
  CheckpointBlobStore,
} from '../../domain/ports/checkpoint-blob-store.port'
import { RoomRefusal } from '../../domain/room-refusal'
import { errorLogFields } from '../../infrastructure/observability/error-fields'
import {
  admissionRequests,
  authorRoomSlots,
  idempotencyKeys,
  reports,
  roomBlocks,
  roomCommands,
  roomEvents,
  roomInvitations,
  roomParticipants,
  rooms,
  trustedPlayLinks,
  upgradeTicketUses,
} from '../../infrastructure/persistence/drizzle/schema'
import { subjectPurges } from '../../infrastructure/persistence/drizzle/schema-privacy'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import { purgeLock } from '../../infrastructure/persistence/drizzle/subject-fence'
import {
  type MultiplayerDatabase,
  type RoomTransaction,
  roomAuthorScope,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'
import { closeLockedRoom } from '../rooms/close-room'
import { SECOND_SWEEP_AFTER_MS } from './retention-policy'

/** O motivo gravado na sala fechada pela exclusão (`rooms.close_reason`). */
export const PURGE_CLOSE_REASON = 'account-purged' satisfies RoomCloseReason
/**
 * Quem desfez o vínculo de confiança na exclusão: o próprio sistema (o id nulo). O vínculo exige
 * quem desfez; quem o criou ou a criança podem ser justamente quem saiu.
 */
export const PURGE_SYSTEM_ACCOUNT = '00000000-0000-0000-0000-000000000000'
/** A cópia da lápide fora do banco (o armazenamento privado da retomada). */
export const TOMBSTONE_PREFIX = 'privacy/subject-purges/'
const TOMBSTONE_KEY = /^privacy\/subject-purges\/([0-9a-f-]{36})\.(account|profile)\.json$/
/** Salas por volta de cada etapa; o resto fica para a volta seguinte (a fila é a lápide). */
const ROOMS_PER_PASS = 200
const SUBJECTS_PER_SWEEP = 50
const OBJECTS_PER_ROOM = 5_000
const PARALLEL_DELETES = 8
/** Quantas lápides a volta ao banco lê de uma vez depois de uma restauração. */
const TOMBSTONES_PER_RECONCILE = 50_000

type Scope = 'account' | 'profile'
interface Subject {
  readonly id: string
  readonly scope: Scope
}
interface Revoked {
  roomsClosed: number
  seatsRemoved: number
  invitationsRevoked: number
}
type Room = typeof rooms.$inferSelect

const TombstoneSchema = z.strictObject({
  v: z.literal(1),
  subjectId: z.uuid(),
  scope: z.enum(['account', 'profile']),
  fencedAt: z.iso.datetime({ offset: true }),
})

/**
 * Exclusão no Multiplayer (MP-55). Ordem, sempre a mesma:
 * 1. a lápide (`subject_purges`), sob a trava exclusiva de cada pessoa: dali em diante os gatilhos
 *    recusam sala, lugar, convite, pedido, vínculo e bilhete novos dela;
 * 2. a cópia da lápide fora do banco (volta antes de o nó ficar pronto depois de um backup);
 * 3. a revogação: salas abertas delas fechadas, lugares tirados (e a sala aberta avisada), convites,
 *    pedidos e vínculos de confiança desfeitos;
 * 4. o apagamento do que é delas (ver `erase`). Falhou: a lápide fica sem `first_swept_at` e a
 *    varredura repete. A segunda varredura roda depois de `SECOND_SWEEP_AFTER_MS`.
 *
 * A conta (`account`) cobre o perfil adulto (mesmo id) e as SESSÕES dela; nunca os perfis das
 * crianças da família, que só saem quando vierem na lista. Tudo é idempotente entre réplicas.
 */
export class SubjectPurgeService {
  #sweeping = false

  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      clock: () => Date
      /** O armazenamento privado que lista por prefixo (sem ele, nada durável a apagar ou copiar). */
      blobs?: (CheckpointBlobStore & CheckpointBlobLister) | null
      /** Avisa a sala aberta (aqui ou no nó dono) do fechamento ou da saída de alguém. */
      notify?: {
        locate(roomId: string): Promise<{
          closed(): Promise<void>
          removed(profileId: string): Promise<void>
        }>
      }
      /** Os lugares de quem entrou por um vínculo desfeito são reconferidos (o aviso de sempre). */
      recheck?: (notice: ProfileRevocation) => Promise<unknown>
      log?: (event: string, fields: Record<string, unknown>) => void
    },
  ) {}

  /** O pedido do Members (síncrono): cerca, revoga e tenta apagar já. */
  async purge(raw: SubjectPurgeCommand): Promise<SubjectPurgeReceipt> {
    const parsed = SubjectPurgeCommandSchema.safeParse(raw)
    if (!parsed.success) throw new RoomRefusal('RULES_INVALID')
    const command = parsed.data
    const subjects = subjectsOf(command)
    const now = this.deps.clock()
    await this.fence(subjects, command.source, now)
    const fenced = await this.tombstones(subjects.map((subject) => subject.id))
    await this.mirror(fenced).catch((error) => this.failed('privacy.mirror_failed', error))
    const revoked = await this.revoke(subjects)
    let erasure: 'done' | 'pending' = 'done'
    try {
      if (!(await this.erase(subjects))) erasure = 'pending'
      else await this.markFirstSweep(subjects.map((subject) => subject.id))
    } catch (error) {
      erasure = 'pending'
      this.failed('privacy.erase_failed', error)
    }
    const due = fenced.reduce(
      (latest, row) => (row.secondSweepDue > latest ? row.secondSweepDue : latest),
      new Date(now.getTime() + SECOND_SWEEP_AFTER_MS),
    )
    return {
      subjects: subjects.length,
      ...revoked,
      erasure,
      secondSweepAfter: due.toISOString(),
    }
  }

  /**
   * A varredura periódica: o primeiro apagamento que ficou pendente, a segunda varredura vencida e
   * a cópia da lápide que ainda não saiu do banco. Uma volta por vez neste processo.
   */
  async sweep(): Promise<{ first: number; second: number; mirrored: number }> {
    if (this.#sweeping) return { first: 0, second: 0, mirrored: 0 }
    this.#sweeping = true
    try {
      const now = this.deps.clock()
      const pendingFirst = await this.deps.db
        .select()
        .from(subjectPurges)
        .where(isNull(subjectPurges.firstSweptAt))
        .limit(SUBJECTS_PER_SWEEP)
      let first = 0
      for (const row of pendingFirst)
        if (await this.sweepOne(row, 'first').catch((error) => this.failedFalse(error))) first++
      const dueSecond = await this.deps.db
        .select()
        .from(subjectPurges)
        .where(
          and(
            isNotNull(subjectPurges.firstSweptAt),
            isNull(subjectPurges.secondSweptAt),
            lte(subjectPurges.secondSweepDue, now),
          ),
        )
        .limit(SUBJECTS_PER_SWEEP)
      let second = 0
      for (const row of dueSecond)
        if (await this.sweepOne(row, 'second').catch((error) => this.failedFalse(error))) second++
      let mirrored = 0
      if (this.deps.blobs) {
        const unmirrored = await this.deps.db
          .select()
          .from(subjectPurges)
          .where(isNull(subjectPurges.mirroredAt))
          .limit(SUBJECTS_PER_SWEEP * 2)
        mirrored = await this.mirror(unmirrored).catch((error) => {
          this.failed('privacy.mirror_failed', error)
          return 0
        })
      }
      return { first, second, mirrored }
    } finally {
      this.#sweeping = false
    }
  }

  /**
   * Depois de restaurar um backup do banco: as lápides copiadas fora dele voltam (com
   * `source = 'restore'`) e a varredura apaga de novo o que o backup trouxe. O nó só fica pronto
   * depois disto. Sem armazenamento privado, não há cópia (o documento de operação diz o limite).
   */
  async reconcileTombstones(): Promise<number> {
    const blobs = this.deps.blobs
    if (!blobs) return 0
    const keys = await blobs.list(TOMBSTONE_PREFIX, TOMBSTONES_PER_RECONCILE)
    if (keys.length >= TOMBSTONES_PER_RECONCILE)
      this.deps.log?.('privacy.tombstones_truncated', { listed: keys.length })
    const found = new Map<string, { scope: Scope; fencedAt: Date }>()
    for (const key of keys) {
      const match = TOMBSTONE_KEY.exec(key)
      if (!match) continue
      const bytes = await blobs.get(key)
      if (!bytes) continue
      let parsed: z.infer<typeof TombstoneSchema>
      try {
        parsed = TombstoneSchema.parse(JSON.parse(new TextDecoder().decode(bytes)))
      } catch {
        this.deps.log?.('privacy.tombstone_unreadable', {})
        continue
      }
      if (parsed.subjectId !== match[1] || parsed.scope !== match[2]) continue
      const known = found.get(parsed.subjectId)
      // O alcance maior vence (a conta cobre o perfil adulto).
      if (!known || (known.scope === 'profile' && parsed.scope === 'account'))
        found.set(parsed.subjectId, { scope: parsed.scope, fencedAt: new Date(parsed.fencedAt) })
    }
    if (!found.size) return 0
    const existing = new Set(
      (
        await this.deps.db
          .select({ id: subjectPurges.subjectId, scope: subjectPurges.scope })
          .from(subjectPurges)
          .where(inArray(subjectPurges.subjectId, [...found.keys()]))
      )
        .filter((row) => row.scope === 'account' || found.get(row.id)?.scope === 'profile')
        .map((row) => row.id),
    )
    const missing = [...found].filter(([id]) => !existing.has(id))
    const now = this.deps.clock()
    for (const [id, tombstone] of missing)
      await this.fence([{ id, scope: tombstone.scope }], 'restore', tombstone.fencedAt, now)
    if (missing.length) this.deps.log?.('privacy.tombstones_restored', { restored: missing.length })
    return missing.length
  }

  // ---------------------------------------------------------------------------------------------
  // 1. Lápide

  private async fence(
    subjects: readonly Subject[],
    source: 'account_purge' | 'adult_removal' | 'learner_removal' | 'guest_removal' | 'restore',
    fencedAt: Date,
    now: Date = fencedAt,
  ) {
    const ordered = [...subjects].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    await this.deps.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='5000ms'`)
      // A trava exclusiva espera as criações e entradas em voo dessas pessoas terminarem.
      for (const subject of ordered) await tx.execute(purgeLock(subject.id))
      await tx
        .insert(subjectPurges)
        .values(
          ordered.map((subject) => ({
            subjectId: subject.id,
            scope: subject.scope,
            source,
            fencedAt,
            secondSweepDue: new Date(
              Math.max(now.getTime(), fencedAt.getTime()) + SECOND_SWEEP_AFTER_MS,
            ),
            ...(source === 'restore' ? { mirroredAt: now } : {}),
          })),
        )
        .onConflictDoUpdate({
          target: subjectPurges.subjectId,
          set: { scope: sql`'account'` },
          setWhere: sql`${subjectPurges.scope} = 'profile' and excluded.scope = 'account'`,
        })
    })
  }

  private tombstones(ids: readonly string[]) {
    return this.deps.db
      .select()
      .from(subjectPurges)
      .where(inArray(subjectPurges.subjectId, [...ids]))
  }

  // ---------------------------------------------------------------------------------------------
  // 2. Cópia fora do banco

  private async mirror(rows: readonly (typeof subjectPurges.$inferSelect)[]): Promise<number> {
    const blobs = this.deps.blobs
    if (!blobs) return 0
    let mirrored = 0
    for (const row of rows) {
      if (row.mirroredAt) continue
      const body = JSON.stringify({
        v: 1,
        subjectId: row.subjectId,
        scope: row.scope,
        fencedAt: row.fencedAt.toISOString(),
      })
      await blobs.put(
        `${TOMBSTONE_PREFIX}${row.subjectId}.${row.scope}.json`,
        new TextEncoder().encode(body),
      )
      await this.deps.db
        .update(subjectPurges)
        .set({ mirroredAt: this.deps.clock() })
        .where(and(eq(subjectPurges.subjectId, row.subjectId), isNull(subjectPurges.mirroredAt)))
      mirrored++
    }
    return mirrored
  }

  // ---------------------------------------------------------------------------------------------
  // 3. Revogação

  private async revoke(subjects: readonly Subject[]): Promise<Revoked> {
    const ids = subjects.map((subject) => subject.id)
    const accounts = subjects.filter((subject) => subject.scope === 'account').map((s) => s.id)
    let roomsClosed = 0
    for (let pass = 0; pass < 10; pass++) {
      const open = await this.deps.db
        .select({
          id: rooms.id,
          audience: rooms.audience,
          authorProfileId: rooms.authorProfileId,
          hostProfileId: rooms.hostProfileId,
        })
        .from(rooms)
        .where(
          and(
            ne(rooms.status, 'closed'),
            or(
              inArray(rooms.authorProfileId, ids),
              inArray(rooms.hostProfileId, ids),
              ...(accounts.length ? [inArray(rooms.authorAccountId, accounts)] : []),
            ),
          ),
        )
        .limit(ROOMS_PER_PASS)
      if (!open.length) break
      for (const known of open) if (await this.closeRoom(known)) roomsClosed++
      if (open.length < ROOMS_PER_PASS) break
    }
    const seatsRemoved = await this.removeSeats(ids, accounts)
    const now = this.deps.clock()
    const invitations = await this.deps.db
      .update(roomInvitations)
      .set({ revokedAt: now })
      .where(
        and(
          isNull(roomInvitations.revokedAt),
          or(
            inArray(roomInvitations.issuerProfileId, ids),
            inArray(roomInvitations.recipientProfileId, ids),
          ),
        ),
      )
      .returning({ id: roomInvitations.id })
    // Os pedidos de quem saiu (e os que uma criança fez pela sessão da conta que saiu) param aqui,
    // antes de os vínculos desfeitos devolverem pedidos à espera do responsável.
    const asking: SQL[] = [inArray(admissionRequests.profileId, ids)]
    if (accounts.length) asking.push(inArray(admissionRequests.participantAccountId, accounts))
    await this.deps.db
      .update(admissionRequests)
      .set({ status: 'revoked', decidedAt: now })
      .where(
        and(
          inArray(admissionRequests.status, ['pending', 'guardian_pending', 'approved']),
          or(...asking),
        ),
      )
    await this.revokeTrust(ids, accounts, now)
    return { roomsClosed, seatsRemoved, invitationsRevoked: invitations.length }
  }

  private async closeRoom(known: {
    id: string
    audience: 'kids' | 'adult'
    authorProfileId: string
    hostProfileId: string
  }): Promise<boolean> {
    const owner = await this.locate(known.id)
    const changed = await this.inRoom(known, async (context, room) => {
      if (room.status === 'closed') return false
      await closeLockedRoom(context, room, PURGE_CLOSE_REASON, this.deps.clock())
      return true
    })
    if (changed && owner) await this.tell(() => owner.closed())
    return changed === true
  }

  /** Os lugares de quem saiu nas salas abertas de outras pessoas (a sala segue sem eles). */
  private async removeSeats(ids: readonly string[], accounts: readonly string[]): Promise<number> {
    const holding: SQL[] = [inArray(roomParticipants.profileId, [...ids])]
    if (accounts.length) holding.push(inArray(roomParticipants.sessionAccountId, [...accounts]))
    const seats = await this.deps.db
      .select({
        roomId: roomParticipants.roomId,
        profileId: roomParticipants.profileId,
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
      })
      .from(roomParticipants)
      .innerJoin(rooms, eq(rooms.id, roomParticipants.roomId))
      .where(and(ne(roomParticipants.status, 'left'), ne(rooms.status, 'closed'), or(...holding)))
      .limit(ROOMS_PER_PASS * 4)
    const byRoom = new Map<string, { known: (typeof seats)[number]; profiles: string[] }>()
    for (const seat of seats) {
      const entry = byRoom.get(seat.roomId) ?? { known: seat, profiles: [] }
      entry.profiles.push(seat.profileId)
      byRoom.set(seat.roomId, entry)
    }
    let removed = 0
    for (const [roomId, { known, profiles }] of byRoom) {
      const owner = await this.locate(roomId)
      const left = await this.inRoom(
        {
          id: roomId,
          audience: known.audience,
          authorProfileId: known.authorProfileId,
          hostProfileId: known.hostProfileId,
        },
        async (context, room) => {
          if (room.status === 'closed') return [] as string[]
          const now = this.deps.clock()
          const seatsRepo = new SeatRepository(context)
          const out: string[] = []
          for (const profileId of profiles)
            if (await seatsRepo.leave({ roomId, profileId, now })) out.push(profileId)
          return out
        },
      )
      if (!left) continue
      removed += left.length
      if (owner) for (const profileId of left) await this.tell(() => owner.removed(profileId))
    }
    return removed
  }

  /**
   * Os vínculos de confiança em que quem saiu é a criança, a amiga ou quem criou: desfeitos pelo
   * sistema. Como no "desfazer" do responsável, os pedidos que o vínculo pulou e ainda esperam
   * voltam a esperar o responsável, e os lugares dessas crianças são reconferidos.
   */
  private async revokeTrust(ids: readonly string[], accounts: readonly string[], now: Date) {
    const involved: SQL[] = [
      inArray(trustedPlayLinks.profileId, [...ids]),
      inArray(trustedPlayLinks.friendProfileId, [...ids]),
    ]
    if (accounts.length) involved.push(inArray(trustedPlayLinks.createdByAccountId, [...accounts]))
    const links = await this.deps.db
      .select({ id: trustedPlayLinks.id, profileId: trustedPlayLinks.profileId })
      .from(trustedPlayLinks)
      .where(and(isNull(trustedPlayLinks.revokedAt), or(...involved)))
    if (!links.length) return
    const children = [...new Set(links.map((link) => link.profileId))].sort()
    await this.deps.db.transaction(async (tx) => {
      // A mesma trava do pedido e do "desfazer" (`mp.trust:<criança>`), em ordem de id.
      for (const child of children)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`mp.trust:${child}`},0))`,
        )
      const linkIds = links.map((link) => link.id)
      await tx
        .update(trustedPlayLinks)
        .set({ revokedAt: now, revokedByAccountId: PURGE_SYSTEM_ACCOUNT })
        .where(and(inArray(trustedPlayLinks.id, linkIds), isNull(trustedPlayLinks.revokedAt)))
      await tx
        .update(admissionRequests)
        .set({ status: 'guardian_pending', guardianVia: null, trustedLinkId: null })
        .where(
          and(
            inArray(admissionRequests.trustedLinkId, linkIds),
            eq(admissionRequests.status, 'pending'),
          ),
        )
    })
    const staying = children.filter((child) => !ids.includes(child))
    if (staying.length && this.deps.recheck)
      await this.deps
        .recheck({ accountId: null, profileIds: staying.slice(0, 50), reason: 'guardian_changed' })
        .catch((error) => this.failed('privacy.recheck_failed', error))
  }

  // ---------------------------------------------------------------------------------------------
  // 4. Apagamento

  /**
   * O que é de quem saiu, em ordem (as linhas que citam vêm antes das citadas):
   * - as salas FECHADAS que essas pessoas abriram como autoras: os objetos privados do prefixo e a
   *   linha (com lugares, pedidos, convites, bloqueios, diário e eventos, em cascata). Sala com
   *   denúncia aberta fica, sem nomes, até a denúncia ser resolvida (retenção justificada);
   * - nas salas fechadas de outras pessoas: o nome de quem abriu, quando foi quem saiu;
   * - lugares (já fora), pedidos, convites (com a referência dos pedidos de outros), bloqueios
   *   sofridos, eventos, bilhetes, chaves de repetição e comandos em sala fechada;
   * - a denúncia feita por quem saiu fica anônima; os vínculos desfeitos saem se nada os cita.
   * Ficam (pseudônimos, até o prazo da auditoria): as decisões da equipe e da escola, o id de quem
   * aprovou ou foi responsável num pedido de OUTRA pessoa e quem bloqueou alguém.
   * `false`: ainda há sala a limpar (a próxima volta segue).
   */
  private async erase(subjects: readonly Subject[]): Promise<boolean> {
    const ids = subjects.map((subject) => subject.id)
    const complete = await this.eraseAuthoredRooms(ids)
    const now = this.deps.clock()
    await this.deps.db.transaction(async (tx) => {
      // O nome de quem abriu a sala fechada de outra pessoa: quem tem a vez agora ou quem a abriu
      // (o evento da reserva, apagado logo abaixo; a retenção tira todos os nomes em 7 dias).
      await tx
        .update(rooms)
        .set({ hostLabel: null })
        .where(
          and(
            eq(rooms.status, 'closed'),
            isNotNull(rooms.hostLabel),
            or(
              inArray(rooms.hostProfileId, ids),
              exists(
                tx
                  .select({ id: roomEvents.id })
                  .from(roomEvents)
                  .where(
                    and(
                      eq(roomEvents.roomId, rooms.id),
                      eq(roomEvents.kind, 'room-reserved'),
                      inArray(roomEvents.actorProfileId, ids),
                    ),
                  ),
              ),
            ),
          ),
        )
      await tx
        .delete(roomParticipants)
        .where(and(inArray(roomParticipants.profileId, ids), eq(roomParticipants.status, 'left')))
      const issued = tx
        .select({ id: roomInvitations.id })
        .from(roomInvitations)
        .where(
          or(
            inArray(roomInvitations.issuerProfileId, ids),
            inArray(roomInvitations.recipientProfileId, ids),
          ),
        )
      await tx
        .update(admissionRequests)
        .set({ invitationId: null })
        .where(inArray(admissionRequests.invitationId, issued))
      await tx
        .delete(roomInvitations)
        .where(
          or(
            inArray(roomInvitations.issuerProfileId, ids),
            inArray(roomInvitations.recipientProfileId, ids),
          ),
        )
      await tx.delete(admissionRequests).where(inArray(admissionRequests.profileId, ids))
      await tx.delete(roomBlocks).where(inArray(roomBlocks.profileId, ids))
      await tx
        .update(reports)
        .set({ reporterProfileId: null, anonymizedAt: now })
        .where(inArray(reports.reporterProfileId, ids))
      await tx.delete(roomEvents).where(inArray(roomEvents.actorProfileId, ids))
      await tx.delete(upgradeTicketUses).where(inArray(upgradeTicketUses.profileId, ids))
      await tx.delete(idempotencyKeys).where(inArray(idempotencyKeys.actorId, ids))
      await tx.delete(roomCommands).where(
        and(
          inArray(roomCommands.profileId, ids),
          exists(
            tx
              .select({ id: rooms.id })
              .from(rooms)
              .where(and(eq(rooms.id, roomCommands.roomId), eq(rooms.status, 'closed'))),
          ),
        ),
      )
      await tx
        .delete(authorRoomSlots)
        .where(and(inArray(authorRoomSlots.profileId, ids), isNull(authorRoomSlots.roomId)))
      await tx
        .delete(trustedPlayLinks)
        .where(
          and(
            isNotNull(trustedPlayLinks.revokedAt),
            or(
              inArray(trustedPlayLinks.profileId, ids),
              inArray(trustedPlayLinks.friendProfileId, ids),
            ),
            sql`not exists (select 1 from ${admissionRequests} where ${admissionRequests.trustedLinkId} = ${trustedPlayLinks.id})`,
          ),
        )
    })
    return complete
  }

  /** As salas fechadas de que essas pessoas são autoras. `false`: sobrou objeto ou sala. */
  private async eraseAuthoredRooms(ids: readonly string[]): Promise<boolean> {
    const authored = await this.deps.db
      .select({ id: rooms.id })
      .from(rooms)
      .where(and(eq(rooms.status, 'closed'), inArray(rooms.authorProfileId, [...ids])))
      .limit(ROOMS_PER_PASS)
    let complete = authored.length < ROOMS_PER_PASS
    for (const { id } of authored) {
      const [held] = await this.deps.db
        .select({ id: reports.id })
        .from(reports)
        .where(and(eq(reports.roomId, id), eq(reports.status, 'open')))
        .limit(1)
      if (held) {
        // Denúncia em investigação: a sala fica, sem os nomes, até a decisão (o prazo da
        // auditoria começa quando ela for resolvida).
        await this.deps.db
          .update(rooms)
          .set({ hostLabel: null, title: null })
          .where(and(eq(rooms.id, id), or(isNotNull(rooms.hostLabel), isNotNull(rooms.title))))
        continue
      }
      if (this.deps.blobs) {
        const keys = await this.deps.blobs.list(`rooms/${id}/`, OBJECTS_PER_ROOM)
        await this.deleteAll(keys)
        if (keys.length >= OBJECTS_PER_ROOM) {
          complete = false
          continue
        }
      }
      await this.deps.db.transaction(async (tx) => {
        await tx.delete(idempotencyKeys).where(eq(idempotencyKeys.resultRoomId, id))
        await tx.delete(rooms).where(and(eq(rooms.id, id), eq(rooms.status, 'closed')))
      })
    }
    return complete
  }

  private async deleteAll(keys: readonly string[]) {
    const blobs = this.deps.blobs
    if (!blobs) return
    for (let index = 0; index < keys.length; index += PARALLEL_DELETES) {
      const results = await Promise.allSettled(
        keys.slice(index, index + PARALLEL_DELETES).map((key) => blobs.delete(key)),
      )
      const failed = results.find((result) => result.status === 'rejected')
      if (failed?.status === 'rejected') throw failed.reason
    }
  }

  private async markFirstSweep(ids: readonly string[]) {
    await this.deps.db
      .update(subjectPurges)
      .set({ firstSweptAt: this.deps.clock() })
      .where(and(inArray(subjectPurges.subjectId, [...ids]), isNull(subjectPurges.firstSweptAt)))
  }

  /** Uma pessoa da fila: revoga e apaga de novo; marca a volta quando nada sobrou. */
  private async sweepOne(
    row: typeof subjectPurges.$inferSelect,
    pass: 'first' | 'second',
  ): Promise<boolean> {
    const subjects = [{ id: row.subjectId, scope: row.scope }]
    await this.revoke(subjects)
    if (!(await this.erase(subjects))) return false
    if (pass === 'first') await this.markFirstSweep([row.subjectId])
    else
      await this.deps.db
        .update(subjectPurges)
        .set({ secondSweptAt: this.deps.clock() })
        .where(and(eq(subjectPurges.subjectId, row.subjectId), isNull(subjectPurges.secondSweptAt)))
    return true
  }

  // ---------------------------------------------------------------------------------------------

  /** A sala travada na ordem do serviço; se a vez de anfitrião mudou no meio, lê de novo uma vez. */
  private async inRoom<T>(
    known: {
      id: string
      audience: 'kids' | 'adult'
      authorProfileId: string
      hostProfileId: string
    },
    work: (context: RoomTransaction, room: Room) => Promise<T>,
  ): Promise<T | null> {
    let scope = known
    for (let attempt = 0; attempt < 3; attempt++) {
      const result = await withRoomTransaction(
        this.deps.db,
        roomAuthorScope(scope, [scope.hostProfileId]),
        async (context) => {
          const room = await context.lockRoom(scope.id)
          return room ? { value: await work(context, room) } : null
        },
      )
      if (result) return result.value
      const [again] = await this.deps.db
        .select({
          audience: rooms.audience,
          authorProfileId: rooms.authorProfileId,
          hostProfileId: rooms.hostProfileId,
        })
        .from(rooms)
        .where(eq(rooms.id, scope.id))
      if (!again) return null
      scope = { id: scope.id, ...again }
    }
    throw new Error('A vez de anfitrião mudou durante a exclusão; a varredura repete.')
  }

  private async locate(roomId: string) {
    if (!this.deps.notify) return null
    try {
      return await this.deps.notify.locate(roomId)
    } catch (error) {
      this.failed('privacy.notify_failed', error)
      return null
    }
  }

  /** O banco já mudou: avisar a sala aberta é melhor esforço (a vigia do lugar confirma). */
  private async tell(work: () => Promise<void>) {
    try {
      await work()
    } catch (error) {
      this.failed('privacy.notify_failed', error)
    }
  }

  private failed(event: string, error: unknown) {
    this.deps.log?.(event, { ...errorLogFields(error) })
  }

  private failedFalse(error: unknown): false {
    this.failed('privacy.sweep_subject_failed', error)
    return false
  }
}

/** As pessoas do pedido: a conta (alcance de conta) e os perfis, sem repetição. */
export function subjectsOf(command: SubjectPurgeCommand): Subject[] {
  const subjects = new Map<string, Subject>()
  if (command.accountId)
    subjects.set(command.accountId.toLowerCase(), {
      id: command.accountId.toLowerCase(),
      scope: 'account',
    })
  for (const raw of command.profileIds) {
    const id = raw.toLowerCase()
    if (!subjects.has(id)) subjects.set(id, { id, scope: 'profile' })
  }
  return [...subjects.values()]
}
