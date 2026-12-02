import { and, eq, exists, gt, isNotNull, isNull, notExists, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { refreshTokenFamilies, refreshTokens, userDeletionReceipts, users } from './schema'

/** Identidade regular própria atual; o consumidor define finalidade, janela e capacidades. */
export async function readCurrentRegularSession(
  db: Pick<Database, 'select'>,
  request: { readonly actor: { readonly userId: string; readonly sessionId: string } },
  at: Date,
) {
  const liveRefresh = and(
    eq(refreshTokens.familyId, refreshTokenFamilies.id),
    eq(refreshTokens.userId, users.id),
    isNull(refreshTokens.activeProfileId),
    isNull(refreshTokens.rotatedAt),
    isNull(refreshTokens.revokedAt),
    gt(refreshTokens.expiresAt, at),
  )
  const latestRefreshExpiry = db
    .select({
      value: sql<Date>`max(${refreshTokens.expiresAt})`,
    })
    .from(refreshTokens)
    .where(liveRefresh)
  const [row] = await db
    .select({
      role: users.role,
      passwordSetAt: users.passwordSetAt,
      version: users.version,
      expiresAt:
        sql<Date>`least(${refreshTokenFamilies.expiresAt}, (${latestRefreshExpiry}))`.mapWith(
          refreshTokenFamilies.expiresAt,
        ),
    })
    .from(refreshTokenFamilies)
    .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
    .where(
      and(
        eq(refreshTokenFamilies.id, request.actor.sessionId),
        eq(refreshTokenFamilies.userId, request.actor.userId),
        activeAccountPredicate(),
        notExists(
          db
            .select({ id: userDeletionReceipts.userId })
            .from(userDeletionReceipts)
            .where(eq(userDeletionReceipts.userId, users.id)),
        ),
        isNull(refreshTokenFamilies.revokedAt),
        isNull(refreshTokenFamilies.kidsContext),
        isNull(refreshTokenFamilies.desktopContext),
        isNull(refreshTokenFamilies.impersonatorUserId),
        exists(db.select({ id: refreshTokens.id }).from(refreshTokens).where(liveRefresh)),
        notExists(
          db
            .select({ id: refreshTokens.id })
            .from(refreshTokens)
            .where(
              and(
                eq(refreshTokens.familyId, refreshTokenFamilies.id),
                isNotNull(refreshTokens.activeProfileId),
                isNull(refreshTokens.rotatedAt),
                isNull(refreshTokens.revokedAt),
                gt(refreshTokens.expiresAt, at),
              ),
            ),
        ),
        gt(refreshTokenFamilies.expiresAt, at),
      ),
    )
    .limit(1)
  return row ?? null
}
