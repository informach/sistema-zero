import {
  type OwnRegularSessionRequest,
  OwnRegularSessionRequestSchema,
  type OwnRegularSessionScope,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { OwnRegularSessionUnavailableError } from '../../../domain/account-session/errors'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { OwnRegularSessionRepository } from '../../../domain/ports/own-regular-session.port'
import { readAccountFamilyMembership } from './account-family-membership-state'
import { readAuthSnapshot } from './auth-read-snapshot'
import type { Database } from './db'
import { readCurrentRegularSession } from './regular-session-state'
import { isSqlWindowFailure } from './sql-window-failure'

/** Identidade factual própria no snapshot/prazo original; os consumidores decidem cada finalidade. */
export class DrizzleOwnRegularSessionRepository implements OwnRegularSessionRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(input: OwnRegularSessionRequest): Promise<OwnRegularSessionScope> {
    const request = OwnRegularSessionRequestSchema.parse(input)
    try {
      return await readAuthSnapshot(this.db, this.clock, async (tx, window) => {
        const row = await readCurrentRegularSession(tx, request, window.now)
        if (
          !row ||
          row.app === 'escola' ||
          (row.authenticatedAt !== null && row.authenticatedAt > window.now)
        )
          return OwnRegularSessionScopeSchema.parse({ state: 'denied', request })
        window.narrow(row.expiresAt)
        const familyMembership = request.includeFamilyMembership
          ? await readAccountFamilyMembership(tx, request.actor.userId, window)
          : undefined
        return OwnRegularSessionScopeSchema.parse({
          state: 'resolved',
          request,
          accountId: request.actor.userId,
          role: row.role,
          userVersion: row.version,
          ...(familyMembership ? { familyMembership } : {}),
          checkedAt: window.now.toISOString(),
          validUntil: window.validUntil(),
          ...(request.includeAuthentication
            ? {
                authentication: {
                  authenticatedAt: row.authenticatedAt?.toISOString() ?? null,
                  passwordSet: row.passwordSetAt !== null && row.passwordSetAt <= window.now,
                },
              }
            : {}),
        })
      })
    } catch (cause) {
      if (cause instanceof FamilyAuthorityUnavailableError || isSqlWindowFailure(cause))
        throw new OwnRegularSessionUnavailableError()
      throw cause
    }
  }
}
