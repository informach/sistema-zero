import { and, eq, exists, gt, isNotNull, isNull, notExists, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { refreshTokenFamilies, refreshTokens, userDeletionReceipts, users } from './schema'

type ReadDb = Pick<Database, 'select'>

/**
 * Família viva de uma conta utilizável, sem suporte nem desktop: a base de toda sessão
 * PRÓPRIA (regular ou adulta do Kids). ⚠️ Exige `users` unido a `refresh_token_families` na
 * consulta: o Drizzle só qualifica as colunas destas expressões quando há join.
 */
export function ownLiveFamilyPredicate(db: ReadDb, at: Date) {
  return and(
    activeAccountPredicate(),
    notExists(
      db
        .select({ id: userDeletionReceipts.userId })
        .from(userDeletionReceipts)
        .where(eq(userDeletionReceipts.userId, users.id)),
    ),
    isNull(refreshTokenFamilies.revokedAt),
    isNull(refreshTokenFamilies.impersonatorUserId),
    isNull(refreshTokenFamilies.desktopContext),
    gt(refreshTokenFamilies.expiresAt, at),
  )
}

/**
 * O que torna REGULAR uma família própria viva: nenhum contexto Kids, um refresh vivo da
 * CONTA e nenhum refresh vivo com perfil ativo. `expiresAt` é o menor entre o prazo da
 * família e o último refresh vivo. Mesma regra para a equipe, a identidade própria e o
 * portador regular do responsável (`guardianSessionState`).
 */
export function regularRefreshState(db: ReadDb, at: Date) {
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
  return {
    predicate: and(
      isNull(refreshTokenFamilies.kidsContext),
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
    ),
    expiresAt: sql<Date>`least(${refreshTokenFamilies.expiresAt}, (${latestRefreshExpiry}))`,
  }
}

/** Identidade regular própria atual; o consumidor define finalidade, janela e capacidades. */
export async function readCurrentRegularSession(
  db: ReadDb,
  request: { readonly actor: { readonly userId: string; readonly sessionId: string } },
  at: Date,
) {
  const regular = regularRefreshState(db, at)
  const [row] = await db
    .select({
      role: users.role,
      app: refreshTokenFamilies.app,
      passwordSetAt: users.passwordSetAt,
      version: users.version,
      expiresAt: regular.expiresAt.mapWith(refreshTokenFamilies.expiresAt),
      // Última autenticação real do dono nesta família; `null` = desconhecida (nunca recente).
      authenticatedAt: refreshTokenFamilies.authenticatedAt,
    })
    .from(refreshTokenFamilies)
    .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
    .where(
      and(
        eq(refreshTokenFamilies.id, request.actor.sessionId),
        eq(refreshTokenFamilies.userId, request.actor.userId),
        ownLiveFamilyPredicate(db, at),
        regular.predicate,
      ),
    )
    .limit(1)
  return row ?? null
}
