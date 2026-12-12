import { sql } from 'drizzle-orm'
import { AccessEvidenceUnavailableError } from '../../../domain/access-rights/access-evidence.errors'
import {
  type CurrentAccountFamilyMembership,
  type FamilyAdultLicenseSelection,
  familyAdultLicenseCoverage,
} from '../../../domain/access-rights/family-adult-license'
import type { FamilyAdultLicenseReader } from '../../../domain/ports/family-adult-license-reader.port'
import type { Database } from './db'
import { readFamilyAdultSourceEvidenceOn } from './family-adult-license.reader'

/** License-only reader: current Auth facts are prepared before opening the SQL snapshot. */
export class DrizzleFamilyAdultLicenseReader implements FamilyAdultLicenseReader {
  constructor(private readonly db: Database) {}

  read(
    selection: FamilyAdultLicenseSelection,
    membership: CurrentAccountFamilyMembership,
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
        const sources = await readFamilyAdultSourceEvidenceOn(
          tx,
          membership,
          selection.resource,
          at,
          budget,
        )
        return familyAdultLicenseCoverage(selection, membership, sources, new Date(at()))
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
