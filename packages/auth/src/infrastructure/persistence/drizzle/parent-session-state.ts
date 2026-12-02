import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { parseKidsSessionClaim } from '@sistemazero/core/security'
import { and, eq, gt, inArray, isNull, notExists, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { VerifiedParentSession } from '../../../domain/ports/family-repository.port'
import { ParentReauthenticationRequiredError } from '../../../domain/study-access/errors'
import {
  isRecentParentAuth,
  PARENT_AUTH_MAX_AGE_SECONDS,
} from '../../../domain/study-access/policy'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { refreshTokenFamilies, userDeletionReceipts, users } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Lê a sessão parental atual inclusive dentro de uma transação do Auth. */
export async function readCurrentParentSession(
  db: Pick<Database, 'select'>,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<VerifiedParentSession | null> {
  const [row] = await db
    .select({ user: users, session: refreshTokenFamilies })
    .from(refreshTokenFamilies)
    .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
    .where(
      and(
        eq(refreshTokenFamilies.id, sessionId),
        eq(refreshTokenFamilies.userId, userId),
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
        gt(refreshTokenFamilies.expiresAt, now),
      ),
    )
    .limit(1)
  if (!row) return null
  const claim = parseKidsSessionClaim(row.session.kidsContext)
  if (claim?.kind !== 'parent' || claim.sessionId !== row.session.id) return null
  const actor = VerifiedActorSchema.safeParse({
    actorId: row.user.id,
    sessionId: row.session.id,
    familyId: null,
    kind: 'adult',
    effectiveProfileId: null,
    supportCaseId: null,
    authorizationVersion: row.user.version + 1,
  })
  return actor.success
    ? {
        actor: actor.data,
        authenticatedAt: claim.authenticatedAt,
        expiresAt: row.session.expiresAt.toISOString(),
      }
    : null
}

/**
 * Sessão de suporte atual em nome de um responsável: a família canônica de impersonação do alvo,
 * viva, em modo escrita, sem contexto Kids/desktop, com o ator real ativo e de papel que pode
 * entrar como alguém (superadmin/admin). O SID da impersonação não chega ao serviço; a prova é a
 * existência da família viva do par alvo/ator, que a revogação encerra na hora.
 */
export async function readCurrentSupportSession(
  db: Pick<Database, 'select'>,
  userId: string,
  impersonatorUserId: string,
  now: Date,
): Promise<{ expiresAt: string } | null> {
  const operator = alias(users, 'support_operator')
  const [row] = await db
    .select({ expiresAt: refreshTokenFamilies.expiresAt })
    .from(refreshTokenFamilies)
    .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
    .innerJoin(operator, eq(operator.id, refreshTokenFamilies.impersonatorUserId))
    .where(
      and(
        eq(refreshTokenFamilies.userId, userId),
        eq(refreshTokenFamilies.impersonatorUserId, impersonatorUserId),
        eq(refreshTokenFamilies.impersonationWritable, true),
        isNull(refreshTokenFamilies.revokedAt),
        isNull(refreshTokenFamilies.kidsContext),
        isNull(refreshTokenFamilies.desktopContext),
        gt(refreshTokenFamilies.expiresAt, now),
        activeAccountPredicate(),
        eq(operator.status, 'active'),
        inArray(operator.role, ['superadmin', 'admin']),
      ),
    )
    .orderBy(sql`${refreshTokenFamilies.expiresAt} desc`)
    .limit(1)
  return row ? { expiresAt: row.expiresAt.toISOString() } : null
}

/** Chamado depois das cercas de conta/perfil. A sessão fica travada até o commit. */
export async function withCurrentParentCommand<T>(
  tx: Transaction,
  userId: string,
  sessionId: string,
  clock: () => Date,
  requireRecent: boolean,
  command: (authority: { now: Date; limitUntil: (deadline: Date | null) => void }) => Promise<T>,
): Promise<T> {
  await tx
    .select({ id: refreshTokenFamilies.id })
    .from(refreshTokenFamilies)
    .where(and(eq(refreshTokenFamilies.id, sessionId), eq(refreshTokenFamilies.userId, userId)))
    .for('update')
  const now = clock()
  if (!Number.isFinite(now.getTime())) throw new FamilyAuthorityUnavailableError()
  const session = await readCurrentParentSession(tx, userId, sessionId, now)
  if (!session || session.authenticatedAt > Math.floor(now.getTime() / 1000))
    throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
  const recentUntil = (session.authenticatedAt + PARENT_AUTH_MAX_AGE_SECONDS) * 1000
  if (
    requireRecent &&
    (!isRecentParentAuth(session.authenticatedAt, now) || now.getTime() >= recentUntil)
  )
    throw new ParentReauthenticationRequiredError()
  let validUntil = Math.min(
    now.getTime() + 2000,
    Date.parse(session.expiresAt),
    requireRecent ? recentUntil : Infinity,
  )
  const result = await command({
    now,
    limitUntil: (deadline) => {
      if (deadline !== null) validUntil = Math.min(validUntil, deadline.getTime())
    },
  })
  const completedAt = clock().getTime()
  // A exceção desfaz inclusive auditoria/convite/guarda se a janela vencer durante o SQL.
  if (!Number.isFinite(completedAt) || completedAt < now.getTime() || completedAt >= validUntil)
    throw new FamilyAuthorityUnavailableError()
  return result
}

export async function readForCurrentParent<T>(
  db: Database,
  clock: () => Date,
  actorInput: VerifiedActor,
  now: Date,
  read: (tx: Transaction, userId: string) => Promise<{ value: T; validUntil: number }>,
): Promise<T> {
  const actor = VerifiedActorSchema.parse(actorInput)
  if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
    throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
  if (!Number.isFinite(now.getTime())) throw new FamilyAuthorityUnavailableError()
  return db.transaction(
    async (tx) => {
      const session = await readCurrentParentSession(tx, actor.actorId, actor.sessionId, now)
      if (!session || session.authenticatedAt > Math.floor(now.getTime() / 1000))
        throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
      const result = await read(tx, actor.actorId),
        completedAt = clock()
      const validUntil = Math.min(
        now.getTime() + 2000,
        Date.parse(session.expiresAt),
        result.validUntil,
      )
      if (
        !Number.isFinite(completedAt.getTime()) ||
        completedAt < now ||
        validUntil <= completedAt.getTime()
      )
        throw new FamilyAuthorityUnavailableError()
      return result.value
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}
