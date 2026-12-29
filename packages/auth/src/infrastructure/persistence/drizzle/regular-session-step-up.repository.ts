import { and, eq, sql } from 'drizzle-orm'
import type {
  RegularSessionActor,
  RegularSessionStepUpRepository,
} from '../../../domain/ports/regular-session-step-up-repository.port'
import type { Database } from './db'
import { readCurrentRegularSession } from './regular-session-state'
import { refreshTokenFamilies } from './schema'

/**
 * Confirmação de identidade da sessão regular própria. A família fica travada (`FOR UPDATE`)
 * enquanto a MESMA transação revalida a sessão com `readCurrentRegularSession` e grava
 * `authenticated_at`. Os refresh tokens não são tocados: a confirmação não rotaciona nada.
 */
export class DrizzleRegularSessionStepUpRepository implements RegularSessionStepUpRepository {
  constructor(private readonly db: Database) {}

  async isCurrent(actor: RegularSessionActor, at: Date): Promise<boolean> {
    return (await readCurrentRegularSession(this.db, { actor }, at)) !== null
  }

  async confirm(actor: RegularSessionActor, at: Date) {
    if (!Number.isFinite(at.getTime())) return null
    return this.db.transaction(async (tx) => {
      const own = and(
        eq(refreshTokenFamilies.id, actor.sessionId),
        eq(refreshTokenFamilies.userId, actor.userId),
      )
      await tx
        .select({ id: refreshTokenFamilies.id })
        .from(refreshTokenFamilies)
        .where(own)
        .for('update')
      const current = await readCurrentRegularSession(tx, { actor }, at)
      if (!current) return null
      // Nunca anda para trás: um relógio atrasado não "envelhece" uma confirmação mais nova.
      const [updated] = await tx
        .update(refreshTokenFamilies)
        .set({
          authenticatedAt: sql`greatest(coalesce(${refreshTokenFamilies.authenticatedAt}, ${at.toISOString()}::timestamptz), ${at.toISOString()}::timestamptz)`,
          updatedAt: at,
        })
        .where(own)
        .returning({ authenticatedAt: refreshTokenFamilies.authenticatedAt })
      if (!updated?.authenticatedAt) return null
      return { authenticatedAt: updated.authenticatedAt, expiresAt: current.expiresAt }
    })
  }
}
