import {
  type StaffLearningPreviewAuthorization,
  StaffLearningPreviewAuthorizationSchema,
  type StaffLearningPreviewRequest,
  StaffLearningPreviewRequestSchema,
} from '@sistemazero/core/staff'
import { sql } from 'drizzle-orm'
import type { StaffLearningPreviewAuthorityRepository } from '../../../domain/ports/staff-learning-preview.port'
import { StaffAuthorityUnavailableError } from '../../../domain/staff/staff-authority.errors'
import type { Database } from './db'
import { readCurrentStaffSession, throwStaffAuthoritySqlError } from './staff-session-state'

/** Prévia com papel atual e sessão regular própria; não cria identidade ou licença de aluno. */
export class DrizzleStaffLearningPreviewRepository
  implements StaffLearningPreviewAuthorityRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(input: StaffLearningPreviewRequest): Promise<StaffLearningPreviewAuthorization> {
    const request = StaffLearningPreviewRequestSchema.parse(input),
      started = this.clock().getTime()
    if (!Number.isFinite(started)) throw new StaffAuthorityUnavailableError()
    let deadline = started + 2000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < started || at >= deadline)
        throw new StaffAuthorityUnavailableError()
      return at
    }
    try {
      return await this.db.transaction(
        async (tx) => {
          const remaining = deadline - assertCurrent()
          await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
          const row = await readCurrentStaffSession(tx, request, new Date(started))
          let result: StaffLearningPreviewAuthorization
          if (row) {
            deadline = Math.min(deadline, row.expiresAt.getTime())
            result = StaffLearningPreviewAuthorizationSchema.parse({
              state: 'resolved',
              request,
              role: row.role,
              userVersion: row.version,
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          } else
            result = StaffLearningPreviewAuthorizationSchema.parse({ state: 'denied', request })
          assertCurrent()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      throwStaffAuthoritySqlError(cause)
    }
  }
}
