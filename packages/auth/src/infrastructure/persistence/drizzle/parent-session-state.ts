import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { parseKidsSessionClaim } from '@sistemazero/core/security'
import { and, eq, gt, inArray, isNull, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import {
  type GuardianSessionCarrier,
  resolveGuardianSessionCarrier,
} from '../../../domain/guardian-session/guardian-session-carrier'
import type { VerifiedParentSession } from '../../../domain/ports/family-repository.port'
import { ParentReauthenticationRequiredError } from '../../../domain/study-access/errors'
import {
  isRecentParentAuth,
  PARENT_AUTH_MAX_AGE_SECONDS,
} from '../../../domain/study-access/policy'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { ownLiveFamilyPredicate, regularRefreshState } from './regular-session-state'
import { refreshTokenFamilies, users } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * Estado SQL do PORTADOR da sessão do responsável, para compor em qualquer consulta que una
 * `refresh_token_families` a `users`. Dois portadores, uma definição:
 *
 * - família adulta do Kids (`kids_context.kind = 'parent'`, a regra de sempre);
 * - família regular própria (`regularRefreshState`: sem contexto, refresh vivo da conta e
 *   nenhum refresh vivo com perfil ativo).
 *
 * Ambas sobre `ownLiveFamilyPredicate` (conta ativa sem recibo de exclusão, família viva, sem
 * suporte nem desktop). `columns` é o que `verifyGuardianSessionRow` precisa; `expiresAt` da
 * regular é o menor entre a família e o último refresh vivo.
 */
export function guardianSessionState(db: Pick<Database, 'select'>, at: Date) {
  const regular = regularRefreshState(db, at)
  return {
    predicate: sql`(${ownLiveFamilyPredicate(db, at)} and (${refreshTokenFamilies.kidsContext}->>'kind' = 'parent' or ${regular.predicate}))`,
    columns: {
      id: refreshTokenFamilies.id,
      kidsContext: refreshTokenFamilies.kidsContext,
      impersonatorUserId: refreshTokenFamilies.impersonatorUserId,
      desktopContext: refreshTokenFamilies.desktopContext,
      authenticatedAt: refreshTokenFamilies.authenticatedAt,
      expiresAt:
        sql<Date>`case when ${refreshTokenFamilies.kidsContext} is null then ${regular.expiresAt} else ${refreshTokenFamilies.expiresAt} end`.mapWith(
          refreshTokenFamilies.expiresAt,
        ),
    },
  }
}

type GuardianSessionRow = {
  id: string
  kidsContext: unknown
  impersonatorUserId: string | null
  desktopContext: unknown
  authenticatedAt: Date | null
  expiresAt: Date
}

/**
 * Interpreta a linha lida com `guardianSessionState`. A claim Kids continua lida de forma
 * estrita e presa ao id da família; a família regular leva `authenticated_at` em segundos,
 * ou `0` quando NULL (as checagens de login recente falham fechadas e pedem a confirmação).
 */
export function verifyGuardianSessionRow(
  row: GuardianSessionRow,
): (GuardianSessionCarrier & { expiresAt: Date }) | null {
  const claim = row.kidsContext === null ? null : parseKidsSessionClaim(row.kidsContext)
  const carrier = resolveGuardianSessionCarrier({
    kidsPresent: row.kidsContext !== null,
    kidsParent: claim?.kind === 'parent' ? claim : null,
    regularSessionId: row.kidsContext === null ? row.id : null,
    regularAuthenticatedAt: row.authenticatedAt
      ? Math.floor(row.authenticatedAt.getTime() / 1_000)
      : null,
    // Perfil ativo é fato das linhas de refresh: o predicado SQL já o excluiu.
    profile: false,
    impersonation: row.impersonatorUserId !== null,
    desktop: row.desktopContext !== null,
  })
  return carrier && carrier.sessionId === row.id
    ? { ...carrier, expiresAt: row.expiresAt }
    : null
}

/** O portador atual (qual sessão, hora da autenticação e prazo) com a versão da conta. */
export async function readGuardianSession(
  db: Pick<Database, 'select'>,
  userId: string,
  sessionId: string,
  now: Date,
) {
  const state = guardianSessionState(db, now)
  const [row] = await db
    .select({ userId: users.id, userVersion: users.version, session: state.columns })
    .from(refreshTokenFamilies)
    .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
    .where(
      and(
        eq(refreshTokenFamilies.id, sessionId),
        eq(refreshTokenFamilies.userId, userId),
        state.predicate,
      ),
    )
    .limit(1)
  if (!row) return null
  const session = verifyGuardianSessionRow(row.session)
  return session ? { ...session, userId: row.userId, userVersion: row.userVersion } : null
}

/**
 * Lê a sessão atual do responsável inclusive dentro de uma transação do Auth. Aceita os dois
 * portadores de `guardianSessionState`; a guarda de cada criança é conferida por quem chama.
 * `authenticatedAt` é `0` na sessão regular sem hora conhecida: nunca conta como login recente.
 */
export async function readCurrentParentSession(
  db: Pick<Database, 'select'>,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<VerifiedParentSession | null> {
  const session = await readGuardianSession(db, userId, sessionId, now)
  if (!session) return null
  const actor = VerifiedActorSchema.safeParse({
    actorId: session.userId,
    sessionId: session.sessionId,
    familyId: null,
    kind: 'adult',
    effectiveProfileId: null,
    supportCaseId: null,
    authorizationVersion: session.userVersion + 1,
  })
  return actor.success
    ? {
        actor: actor.data,
        authenticatedAt: session.authenticatedAt,
        expiresAt: session.expiresAt.toISOString(),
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
