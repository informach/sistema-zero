import { TEAM_ROLES } from '@sistemazero/core/identity'
import { StaffAuthorityUnavailableError } from '../../../domain/staff/staff-authority.errors'
import type { Database } from './db'
import { readCurrentRegularSession } from './regular-session-state'
import { isSqlWindowFailure } from './sql-window-failure'

/** A sessão factual regular não substitui papel de equipe nem senha preparada. */
export async function readCurrentStaffSession(
  db: Pick<Database, 'select'>,
  request: { readonly actor: { readonly userId: string; readonly sessionId: string } },
  at: Date,
) {
  const row = await readCurrentRegularSession(db, request, at)
  return row?.passwordSetAt && (TEAM_ROLES as readonly string[]).includes(row.role) ? row : null
}

export function throwStaffAuthoritySqlError(cause: unknown): never {
  if (isSqlWindowFailure(cause)) throw new StaffAuthorityUnavailableError()
  throw cause
}
