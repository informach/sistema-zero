import { and, asc, eq, inArray, lt, lte, or, sql } from 'drizzle-orm'
import { canonicalRowIsLive } from './canonical-provenance'
import { lockRetirementOwner, readRetirementIdentity } from './canonical-retirement-owner'
import { canonicalCreationSqlStore } from './creation-sql-store'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import { expirePintaUnits } from './pinta-causal-leases'
import { learningPintaCausalUnits as units } from './schema'

/** Manutenção de uma intenção aceita, sem criar perfil ou dar acesso ao autor. */
export async function reapCanonicalPintaUnits(db: Database, now: Date) {
  const cutoff = new Date(now.getTime() - 90 * 24 * 3600_000)
  // TX própria evita manter travas de dois donos ao selecionar depois o próximo objeto.
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('statement_timeout','5000ms',true),set_config('lock_timeout','5000ms',true)`,
    )
    // Virada, lote V4: a unidade importada no escuro não vence nem sai antes da ativação.
    const terminal = and(
      inArray(units.state, ['committed', 'expired', 'aborted']),
      lt(units.expiresAt, cutoff),
      canonicalRowIsLive(units.provenance),
    )
    const [owner] = await tx
      .select({
        subjectKind: units.subjectKind,
        userId: units.userId,
        accountId: units.accountId,
        audience: units.audience,
      })
      .from(units)
      .where(
        or(
          and(
            inArray(units.state, ['collecting', 'reserved']),
            lte(units.expiresAt, now),
            canonicalRowIsLive(units.provenance),
          ),
          terminal,
        ),
      )
      .orderBy(asc(units.expiresAt), asc(units.opId))
      .limit(1)
    if (!owner) return
    const subject = await readRetirementIdentity(tx, owner)
    await lockRetirementOwner(tx, subject)
    await expirePintaUnits(tx, owner, now, true, canonicalCreationSqlStore(subject))
    const scoped = and(
      eq(units.subjectKind, owner.subjectKind),
      eq(units.userId, owner.userId),
      creatorAccountMatches(units.accountId, owner.accountId),
      terminal,
    )
    const rows = await tx
      .select({ id: units.opId })
      .from(units)
      .where(scoped)
      .orderBy(asc(units.opId))
      .limit(100)
    if (rows.length)
      await tx.delete(units).where(
        and(
          scoped,
          inArray(
            units.opId,
            rows.map((row) => row.id),
          ),
        ),
      )
  })
}
