import { InstantSchema } from '@sistemazero/core/contracts'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { and, eq, sql } from 'drizzle-orm'
import type { FamilyMembershipStaffActor } from '../../../domain/ports/family-membership-repository.port'
import { StaffAuthorityUnavailableError } from '../../../domain/staff/staff-authority.errors'
import type { Database } from './db'
import { refreshTokenFamilies, users } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'
import { readCurrentStaffSession } from './staff-session-state'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Conta → sessão → efeito: papel/estado/revogação não mudam até o COMMIT do comando. */
export async function withCurrentFamilyStaffCommand<T>(
  db: Database,
  staff: FamilyMembershipStaffActor,
  clock: () => Date,
  command: (tx: Transaction, beforeSql: () => Promise<void>, now: Date) => Promise<T>,
): Promise<T> {
  const userId = IdentityUuidSchema.safeParse(staff.userId)
  const sessionId = IdentityUuidSchema.safeParse(staff.sessionId)
  const expiresAt = InstantSchema.safeParse(staff.sessionExpiresAt)
  if (!userId.success || !sessionId.success || !expiresAt.success)
    throw new UnauthorizedError('Entre novamente com a sua conta da equipe.')
  const started = clock().getTime()
  let deadline = Math.min(started + 2000, Date.parse(expiresAt.data)),
    last = started
  const current = () => {
    const at = clock().getTime()
    if (![started, deadline, at].every(Number.isFinite) || at < last || at >= deadline)
      throw new StaffAuthorityUnavailableError()
    last = at
    return at
  }
  current()
  try {
    const result = await db.transaction(async (tx) => {
      const beforeSql = async () => {
        const remaining = Math.max(1, Math.floor(deadline - current()))
        await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true),
          set_config('lock_timeout', ${`${remaining}ms`}, true)`)
        current()
      }
      await beforeSql()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${userId.data}`}, 0))`,
      )
      await beforeSql()
      await tx.select({ id: users.id }).from(users).where(eq(users.id, userId.data)).for('share')
      await beforeSql()
      await tx
        .select({ id: refreshTokenFamilies.id })
        .from(refreshTokenFamilies)
        .where(
          and(
            eq(refreshTokenFamilies.id, sessionId.data),
            eq(refreshTokenFamilies.userId, userId.data),
          ),
        )
        .for('share')
      await beforeSql()
      const actor = { userId: userId.data, sessionId: sessionId.data }
      const session = await readCurrentStaffSession(tx, { actor }, new Date(current()))
      if (!session) throw new UnauthorizedError('A sessão atual da equipe não está disponível.')
      if (!TEAM_ADMIN_ROLES.some((role) => role === session.role))
        throw new ForbiddenError('Sem permissão atual para esta operação.')
      deadline = Math.min(deadline, session.expiresAt.getTime())
      current()
      const value = await command(tx, beforeSql, new Date(started))
      current()
      return value
    })
    current()
    return result
  } catch (error) {
    if (isSqlWindowFailure(error)) throw new StaffAuthorityUnavailableError()
    throw error
  }
}
