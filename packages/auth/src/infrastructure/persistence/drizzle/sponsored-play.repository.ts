import {
  isSponsoredGuestNicknameParts,
  SPONSORED_GUESTS_MAX,
  type SponsoredGuestNicknameParts,
} from '@sistemazero/core/family-identity/sponsored-play'
import { and, asc, eq, gt, inArray, isNotNull, isNull, notExists } from 'drizzle-orm'
import type {
  SponsoredGuestPurgeRepository,
  SponsoredGuestRecord,
  SponsoredGuestSessionRecord,
  SponsoredPlayRepository,
} from '../../../domain/ports/sponsored-play-repository.port'
import { activeAccountPredicate, lockActiveAccounts } from './account-deletion-state'
import type { Database } from './db'
import {
  sponsoredPlayGuestCodes,
  sponsoredPlayGuestSessions,
  sponsoredPlayGuests,
  userDeletionReceipts,
  users,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type GuestRow = typeof sponsoredPlayGuests.$inferSelect

/** A conta do responsável ativa e sem exclusão (o mesmo do `subject-standing`). */
const activeSponsor = (db: Database | Tx) =>
  and(
    activeAccountPredicate(),
    notExists(
      db
        .select({ id: userDeletionReceipts.userId })
        .from(userDeletionReceipts)
        .where(eq(userDeletionReceipts.userId, users.id)),
    ),
  )

function partsOf(row: Pick<GuestRow, 'animal' | 'color' | 'number'>): SponsoredGuestNicknameParts {
  const parts = { animal: row.animal, color: row.color, number: row.number }
  // O banco confere as listas por CHECK; uma linha fora delas é erro de dados, nunca apelido.
  if (!isSponsoredGuestNicknameParts(parts)) throw new Error('Apelido de convidado inválido.')
  return parts
}

/** Convidados gratuitos do Multiplayer (5.4) no Postgres do Auth. */
export class DrizzleSponsoredPlayRepository
  implements SponsoredPlayRepository, SponsoredGuestPurgeRepository
{
  constructor(private readonly db: Database) {}

  async create(input: {
    id: string
    sponsorUserId: string
    parts: SponsoredGuestNicknameParts
    now: Date
  }): Promise<
    { outcome: 'created'; guest: SponsoredGuestRecord } | { outcome: 'full' | 'inactive' }
  > {
    return this.db.transaction(async (tx) => {
      // Trava a conta (também contra a remoção dela) e serializa as vagas do responsável.
      if (!(await lockActiveAccounts(tx, [input.sponsorUserId])))
        return { outcome: 'inactive' as const }
      const used = await tx
        .select({ slot: sponsoredPlayGuests.slot })
        .from(sponsoredPlayGuests)
        .where(
          and(
            eq(sponsoredPlayGuests.sponsorUserId, input.sponsorUserId),
            isNull(sponsoredPlayGuests.deletedAt),
          ),
        )
      const taken = new Set(used.map((row) => row.slot))
      const slot = Array.from({ length: SPONSORED_GUESTS_MAX }, (_, i) => i + 1).find(
        (candidate) => !taken.has(candidate),
      )
      if (slot === undefined) return { outcome: 'full' as const }
      const [row] = await tx
        .insert(sponsoredPlayGuests)
        .values({
          id: input.id,
          sponsorUserId: input.sponsorUserId,
          slot,
          animal: input.parts.animal,
          color: input.parts.color,
          number: input.parts.number,
          createdAt: input.now,
        })
        .returning()
      if (!row) throw new Error('Convidado não gravado.')
      return {
        outcome: 'created' as const,
        guest: {
          id: row.id,
          sponsorUserId: row.sponsorUserId,
          parts: partsOf(row),
          createdAt: row.createdAt,
          codeExpiresAt: null,
        },
      }
    })
  }

  async list(sponsorUserId: string, now: Date): Promise<SponsoredGuestRecord[]> {
    const rows = await this.db
      .select({ guest: sponsoredPlayGuests, codeExpiresAt: sponsoredPlayGuestCodes.expiresAt })
      .from(sponsoredPlayGuests)
      .leftJoin(
        sponsoredPlayGuestCodes,
        and(
          eq(sponsoredPlayGuestCodes.guestId, sponsoredPlayGuests.id),
          isNull(sponsoredPlayGuestCodes.consumedAt),
          isNull(sponsoredPlayGuestCodes.revokedAt),
          gt(sponsoredPlayGuestCodes.expiresAt, now),
        ),
      )
      .where(
        and(
          eq(sponsoredPlayGuests.sponsorUserId, sponsorUserId),
          isNull(sponsoredPlayGuests.deletedAt),
        ),
      )
      .orderBy(asc(sponsoredPlayGuests.slot))
      .limit(SPONSORED_GUESTS_MAX)
    return rows.map(({ guest, codeExpiresAt }) => ({
      id: guest.id,
      sponsorUserId: guest.sponsorUserId,
      parts: partsOf(guest),
      createdAt: guest.createdAt,
      codeExpiresAt,
    }))
  }

  async remove(input: { sponsorUserId: string; guestId: string; now: Date }): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      // Revisão da 5.4: a mesma ordem de travas da troca do código (conta, depois código e
      // convidado), para o apagar e a troca ao mesmo tempo não se travarem (deadlock).
      if (!(await lockActiveAccounts(tx, [input.sponsorUserId]))) return false
      const [guest] = await tx
        .update(sponsoredPlayGuests)
        .set({ deletedAt: input.now })
        .where(
          and(
            eq(sponsoredPlayGuests.id, input.guestId),
            eq(sponsoredPlayGuests.sponsorUserId, input.sponsorUserId),
            isNull(sponsoredPlayGuests.deletedAt),
          ),
        )
        .returning({ id: sponsoredPlayGuests.id })
      if (!guest) return false
      await tx
        .update(sponsoredPlayGuestCodes)
        .set({ revokedAt: input.now })
        .where(
          and(
            eq(sponsoredPlayGuestCodes.guestId, guest.id),
            isNull(sponsoredPlayGuestCodes.consumedAt),
            isNull(sponsoredPlayGuestCodes.revokedAt),
          ),
        )
      await tx
        .update(sponsoredPlayGuestSessions)
        .set({ revokedAt: input.now })
        .where(
          and(
            eq(sponsoredPlayGuestSessions.guestId, guest.id),
            isNull(sponsoredPlayGuestSessions.revokedAt),
          ),
        )
      return true
    })
  }

  async issueCode(input: {
    id: string
    sponsorUserId: string
    guestId: string
    tokenHash: string
    now: Date
    expiresAt: Date
  }): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      if (!(await lockActiveAccounts(tx, [input.sponsorUserId]))) return false
      const [guest] = await tx
        .select({ id: sponsoredPlayGuests.id })
        .from(sponsoredPlayGuests)
        .where(
          and(
            eq(sponsoredPlayGuests.id, input.guestId),
            eq(sponsoredPlayGuests.sponsorUserId, input.sponsorUserId),
            isNull(sponsoredPlayGuests.deletedAt),
          ),
        )
        .for('update')
      if (!guest) return false
      // Gerar outro cancela o anterior que ainda não foi usado (um código vivo por convidado).
      await tx
        .update(sponsoredPlayGuestCodes)
        .set({ revokedAt: input.now })
        .where(
          and(
            eq(sponsoredPlayGuestCodes.guestId, guest.id),
            isNull(sponsoredPlayGuestCodes.consumedAt),
            isNull(sponsoredPlayGuestCodes.revokedAt),
          ),
        )
      await tx.insert(sponsoredPlayGuestCodes).values({
        id: input.id,
        guestId: guest.id,
        tokenHash: input.tokenHash,
        createdAt: input.now,
        expiresAt: input.expiresAt,
      })
      return true
    })
  }

  async exchange(input: {
    tokenHash: string
    sessionId: string
    now: Date
  }): Promise<SponsoredGuestSessionRecord | null> {
    return this.db.transaction(async (tx) => {
      const [found] = await tx
        .select({ code: sponsoredPlayGuestCodes, guest: sponsoredPlayGuests })
        .from(sponsoredPlayGuestCodes)
        .innerJoin(sponsoredPlayGuests, eq(sponsoredPlayGuests.id, sponsoredPlayGuestCodes.guestId))
        .where(eq(sponsoredPlayGuestCodes.tokenHash, input.tokenHash))
        .limit(1)
      if (!found || found.guest.deletedAt !== null) return null
      if (!(await lockActiveAccounts(tx, [found.guest.sponsorUserId]))) return null
      // O consumo é atômico: dois pedidos com o mesmo código disputam e só um vence.
      const [code] = await tx
        .update(sponsoredPlayGuestCodes)
        .set({ consumedAt: input.now })
        .where(
          and(
            eq(sponsoredPlayGuestCodes.id, found.code.id),
            isNull(sponsoredPlayGuestCodes.consumedAt),
            isNull(sponsoredPlayGuestCodes.revokedAt),
            gt(sponsoredPlayGuestCodes.expiresAt, input.now),
          ),
        )
        .returning()
      if (!code) return null
      // Relido com a conta presa: apagado entre a leitura e o consumo não abre sessão.
      const [guest] = await tx
        .select()
        .from(sponsoredPlayGuests)
        .where(and(eq(sponsoredPlayGuests.id, code.guestId), isNull(sponsoredPlayGuests.deletedAt)))
        .for('update')
      if (!guest) return null
      await tx.insert(sponsoredPlayGuestSessions).values({
        id: input.sessionId,
        guestId: guest.id,
        codeId: code.id,
        createdAt: input.now,
        expiresAt: code.expiresAt,
      })
      return {
        sessionId: input.sessionId,
        guestId: guest.id,
        sponsorUserId: guest.sponsorUserId,
        parts: partsOf(guest),
        expiresAt: code.expiresAt,
      }
    })
  }

  async session(input: {
    sessionId: string
    guestId: string
    sponsorUserId: string
    now: Date
  }): Promise<SponsoredGuestSessionRecord | null> {
    const [row] = await this.db
      .select({ session: sponsoredPlayGuestSessions, guest: sponsoredPlayGuests })
      .from(sponsoredPlayGuestSessions)
      .innerJoin(
        sponsoredPlayGuests,
        eq(sponsoredPlayGuests.id, sponsoredPlayGuestSessions.guestId),
      )
      .innerJoin(users, eq(users.id, sponsoredPlayGuests.sponsorUserId))
      .where(
        and(
          eq(sponsoredPlayGuestSessions.id, input.sessionId),
          eq(sponsoredPlayGuestSessions.guestId, input.guestId),
          isNull(sponsoredPlayGuestSessions.revokedAt),
          gt(sponsoredPlayGuestSessions.expiresAt, input.now),
          eq(sponsoredPlayGuests.sponsorUserId, input.sponsorUserId),
          isNull(sponsoredPlayGuests.deletedAt),
          activeSponsor(this.db),
        ),
      )
      .limit(1)
    if (!row) return null
    return {
      sessionId: row.session.id,
      guestId: row.guest.id,
      sponsorUserId: row.guest.sponsorUserId,
      parts: partsOf(row.guest),
      expiresAt: row.session.expiresAt,
    }
  }

  async deletedGuests(limit: number): Promise<{ id: string; deletedAt: Date }[]> {
    const rows = await this.db
      .select({ id: sponsoredPlayGuests.id, deletedAt: sponsoredPlayGuests.deletedAt })
      .from(sponsoredPlayGuests)
      .where(isNotNull(sponsoredPlayGuests.deletedAt))
      .orderBy(asc(sponsoredPlayGuests.deletedAt), asc(sponsoredPlayGuests.id))
      .limit(limit)
    return rows.flatMap((row) => (row.deletedAt ? [{ id: row.id, deletedAt: row.deletedAt }] : []))
  }

  async erase(guestIds: readonly string[]): Promise<number> {
    if (!guestIds.length) return 0
    // Os códigos e as sessões saem em cascata; o convidado vivo nunca sai por aqui.
    const removed = await this.db
      .delete(sponsoredPlayGuests)
      .where(
        and(
          inArray(sponsoredPlayGuests.id, [...guestIds]),
          isNotNull(sponsoredPlayGuests.deletedAt),
        ),
      )
      .returning({ id: sponsoredPlayGuests.id })
    return removed.length
  }
}
