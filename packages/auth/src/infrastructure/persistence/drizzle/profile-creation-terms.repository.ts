import {
  type ProfileCreationTerms,
  ProfileCreationTermsSchema,
} from '@sistemazero/core/profile-admission'
import { and, eq } from 'drizzle-orm'
import { readAssurancePolicyDocument } from './assurance-policy.repository'
import type { Database } from './db'
import { readGuardianshipPolicyDocument } from './guardianship-policy.repository'
import { assurancePolicies, guardianshipPolicies } from './schema'

/**
 * One read-only snapshot with the published responsibility policy and the published
 * educational_access/profile age policy (declared_age method). Absence stays explicit (null):
 * the parent area then explains that profile creation is not open yet.
 */
export class DrizzleProfileCreationTermsRepository {
  constructor(private readonly db: Database) {}

  current(): Promise<ProfileCreationTerms> {
    return this.db.transaction(
      async (tx) => {
        const [guardianshipHead] = await tx
          .select({ id: guardianshipPolicies.id })
          .from(guardianshipPolicies)
          .where(eq(guardianshipPolicies.state, 'published'))
          .limit(1)
        const guardianship = guardianshipHead
          ? await readGuardianshipPolicyDocument(tx, guardianshipHead.id)
          : null
        const [assuranceHead] = await tx
          .select({ id: assurancePolicies.id })
          .from(assurancePolicies)
          .where(
            and(
              eq(assurancePolicies.purpose, 'educational_access'),
              eq(assurancePolicies.subjectKind, 'profile'),
              eq(assurancePolicies.state, 'published'),
            ),
          )
          .limit(1)
        const assurance = assuranceHead
          ? await readAssurancePolicyDocument(tx, assuranceHead.id)
          : null
        const method = assurance?.methods.find((item) => item.kind === 'declared_age')
        return ProfileCreationTermsSchema.parse({
          guardianship:
            guardianship?.state === 'published'
              ? {
                  id: guardianship.id,
                  bodySha256: guardianship.bodySha256,
                  policyVersion: guardianship.policyVersion,
                  textVersion: guardianship.textVersion,
                  textBody: guardianship.textBody,
                  rules: guardianship.rules,
                }
              : null,
          ageDeclaration:
            assurance?.state === 'published' && method
              ? {
                  policyId: assurance.id,
                  policyVersion: assurance.policyVersion,
                  bodySha256: assurance.bodySha256,
                  methodRef: method.id,
                  rationale: assurance.rules.rationale,
                }
              : null,
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
