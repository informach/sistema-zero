import type { ResourceRef } from '@sistemazero/core/access-rights'
import { sql } from 'drizzle-orm'
import { AccessEvidenceUnavailableError } from '../../../domain/access-rights/access-evidence.errors'
import {
  type CurrentAccountFamilyMembership,
  type FamilyAdultLicenseSelection,
  FamilyAdultLicenseSnapshot,
} from '../../../domain/access-rights/family-adult-license'
import type { FamilyAdultLicenseReader } from '../../../domain/ports/family-adult-license-reader.port'
import type { Database } from './db'
import { readFamilyAdultSourceEvidenceOn } from './family-adult-license.reader'

/** License-only reader: current Auth facts are prepared before opening the SQL snapshot. */
export class DrizzleFamilyAdultLicenseReader implements FamilyAdultLicenseReader {
  constructor(private readonly db: Database) {}

  async read(
    selection: FamilyAdultLicenseSelection,
    membership: CurrentAccountFamilyMembership,
    at: () => number,
  ) {
    const snapshot = await this.captureSources(membership, selection.resource, at)
    return snapshot.coverage(selection, new Date(at()))
  }

  capture(membership: CurrentAccountFamilyMembership, at: () => number) {
    return this.captureSources(membership, null, at)
  }

  private captureSources(
    membership: CurrentAccountFamilyMembership,
    resource: ResourceRef | null,
    at: () => number,
  ) {
    return this.db.transaction(
      async (tx) => {
        const budget = async () => {
          const remaining = Math.floor(Date.parse(membership.window.validUntil) - at())
          if (remaining <= 0 || remaining > 2000) throw new AccessEvidenceUnavailableError()
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
          at()
        }
        const sources = await readFamilyAdultSourceEvidenceOn(tx, membership, resource, at, budget)
        at()
        const snapshot = FamilyAdultLicenseSnapshot.capture(membership, sources)
        if (!snapshot) throw new AccessEvidenceUnavailableError()
        return snapshot
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
