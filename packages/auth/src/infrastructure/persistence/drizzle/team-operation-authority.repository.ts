import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalTeamOperationAuthority,
  type TeamOperationAuthority,
  type TeamOperationAuthorityRequest,
  TeamOperationAuthorityRequestSchema,
  TeamOperationAuthoritySchema,
} from '@sistemazero/core/team-operations/authority'
import { eq, inArray, notExists, sql } from 'drizzle-orm'
import type { TeamOperationAuthorityRepository } from '../../../domain/ports/team-operation-authority.port'
import { TeamOperationAuthorityUnavailableError } from '../../../domain/staff/team-operation-authority.errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { userDeletionReceipts, users } from './schema'
import { readCurrentStaffSession } from './staff-session-state'

/** Sessão própria e papéis atuais no mesmo RR. Candidatos não fornecem SID nem papel. */
export class DrizzleTeamOperationAuthorityRepository implements TeamOperationAuthorityRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: TeamOperationAuthorityRequest): Promise<TeamOperationAuthority> {
    const request = TeamOperationAuthorityRequestSchema.parse(input),
      started = this.clock().getTime()
    let deadline = Math.min(started + 2000, Date.parse(request.window.validUntil)),
      last = started,
      closed = false
    const current = () => {
      const at = this.clock().getTime()
      if (
        closed ||
        ![at, started, deadline].every(Number.isFinite) ||
        at < last ||
        at >= deadline ||
        Date.parse(request.window.checkedAt) > started
      ) {
        closed = true
        throw new TeamOperationAuthorityUnavailableError()
      }
      last = at
      return at
    }
    try {
      current()
      const result = await this.db.transaction(
        async (tx) => {
          const beforeSql = async () => {
              const remaining = Math.max(1, Math.floor(deadline - current()))
              await tx.execute(
                sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
              )
              current()
            },
            frame = (operator: unknown, candidates: unknown) => {
              current()
              const payload = {
                source: 'auth-team-operation-authority-v1',
                request,
                operator,
                candidates,
                checkedAt: request.window.checkedAt,
                validUntil: new Date(deadline).toISOString(),
              }
              return TeamOperationAuthoritySchema.parse({
                ...payload,
                snapshotHash: sha256Hex(canonicalTeamOperationAuthority(payload)),
              })
            }
          await beforeSql()
          const operator = await readCurrentStaffSession(tx, request, new Date(current()))
          current()
          if (!operator) return frame({ state: 'denied' }, [])
          deadline = Math.min(deadline, operator.expiresAt.getTime())
          current()
          await beforeSql()
          const rows = request.candidateIds.length
            ? await tx
                .select({
                  userId: users.id,
                  role: users.role,
                  userVersion: users.version,
                  active: sql<boolean>`(${activeAccountPredicate()}) and ${notExists(tx.select({ id: userDeletionReceipts.userId }).from(userDeletionReceipts).where(eq(userDeletionReceipts.userId, users.id)))}`,
                })
                .from(users)
                .where(inArray(users.id, [...request.candidateIds]))
            : []
          current()
          return frame(
            {
              state: 'resolved',
              userId: request.actor.userId,
              role: operator.role,
              userVersion: operator.version,
            },
            request.candidateIds.map((userId) => {
              const found = rows.find((row) => row.userId === userId)
              return found ? { state: 'observed', ...found } : { state: 'absent', userId }
            }),
          )
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      current()
      return result
    } catch {
      closed = true
      throw new TeamOperationAuthorityUnavailableError()
    }
  }
}
