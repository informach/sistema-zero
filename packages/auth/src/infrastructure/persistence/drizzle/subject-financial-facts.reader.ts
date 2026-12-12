import {
  LearnerStorageIdentitySchema,
  sameLearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import type {
  SubjectFinancialFactsResult,
  SubjectFinancialFactsTarget,
} from '@sistemazero/core/subject-financial-facts'
import { eq } from 'drizzle-orm'
import type { Database } from './db'
import {
  readLearnerCreationIntent,
  readLearnerFamilyOrigin,
  readLegacyPrivateRegistration,
} from './learner-legacy-origin-facts'
import { readLearnerProfileLifecycleFacts } from './learner-profile-lifecycle'
import {
  readLearnerProfileRegistrationFacts,
  readLearningAccountLifecycleFacts,
} from './learning-event-lifecycle-facts'
import { profiles } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Falha interna neutra; cada finalidade publica seu próprio erro seguro. */
export class SubjectFinancialFactsUnavailableError extends Error {
  constructor() {
    super('Fatos financeiros do sujeito indisponíveis.')
  }
}
/** Projeção literal extraída do Pensa; sem sessão, participação ou licença remota. */
export async function readSubjectFinancialFactsOn(
  tx: Tx,
  target: SubjectFinancialFactsTarget,
  beforeSql: () => Promise<void>,
): Promise<SubjectFinancialFactsResult> {
  const { identity, generationCreatedAt } = target
  await beforeSql()
  if (identity.kind === 'adult_account') {
    const [account] = await readLearningAccountLifecycleFacts(tx, [identity.accountId])
    if (!account) return { state: 'not_current', reason: 'absent' }
    if (account.createdAt !== generationCreatedAt)
      return { state: 'not_current', reason: 'generation_changed' }
    return {
      state: 'observed',
      lifecycle: {
        kind: 'adult_account',
        accountId: identity.accountId,
        account: { active: account.active, createdAt: account.createdAt },
      },
      financialOrigin: { state: 'known', kind: 'adult_self', accountId: identity.accountId },
    }
  }
  const [record] = await readLearnerProfileLifecycleFacts(tx, [identity.profileId]),
    profile = record?.profile
  if (!profile) return { state: 'not_current', reason: 'absent' }
  const actualIdentity = LearnerStorageIdentitySchema.parse({
    kind: 'learner_profile',
    profileId: identity.profileId,
    creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
    ...(profile.provenance ? { provenance: profile.provenance } : {}),
  })
  if (!sameLearningStorageIdentity(actualIdentity, identity))
    return { state: 'not_current', reason: 'origin_changed' }
  if (profile.createdAt !== generationCreatedAt)
    return { state: 'not_current', reason: 'generation_changed' }
  const intent = await readLearnerCreationIntent(tx, identity.profileId, beforeSql)
  if (intent && intent.creator !== profile.creatorAccountSnapshotId)
    throw new SubjectFinancialFactsUnavailableError()
  await beforeSql()
  const [registration] = await readLearnerProfileRegistrationFacts(tx, [identity.profileId])
  if (!registration) throw new SubjectFinancialFactsUnavailableError()
  const lifecycle = {
    kind: 'learner_profile' as const,
    profileId: identity.profileId,
    profile: { ...profile, registrationKind: registration.kind },
  }
  // V1 cannot describe a positive profile allocation. Never advertise the guardian's legacy
  // account as the financial source of a subject admitted against profile allocation.
  if (profile.creatorAccountSnapshotId === null || intent)
    return {
      state: 'observed',
      lifecycle,
      financialOrigin: { state: 'unqualified', reason: 'financial_source_unproven' },
    }
  if (registration.kind === 'unproven')
    return {
      state: 'observed',
      lifecycle,
      financialOrigin: { state: 'unqualified', reason: 'registration_unproven' },
    }
  await beforeSql()
  const [metadata] = await tx
    .select({ familyId: profiles.familyId })
    .from(profiles)
    .where(eq(profiles.id, identity.profileId))
    .limit(1)
  if (!metadata) throw new SubjectFinancialFactsUnavailableError()
  const family = await readLearnerFamilyOrigin(tx, metadata.familyId, beforeSql)
  if (metadata.familyId && !family) throw new SubjectFinancialFactsUnavailableError()
  if (family)
    return {
      state: 'observed',
      lifecycle,
      financialOrigin: {
        state: 'known',
        kind: 'family_legacy',
        familyId: family.familyId,
        familyState: family.state,
        accountId: family.legacyAccountId,
      },
    }
  if (
    registration.kind === 'legacy_private' &&
    (await readLegacyPrivateRegistration(
      tx,
      identity.profileId,
      profile.creatorAccountSnapshotId,
      beforeSql,
    ))
  )
    return {
      state: 'observed',
      lifecycle,
      financialOrigin: {
        state: 'known',
        kind: 'legacy_private',
        accountId: profile.creatorAccountSnapshotId,
      },
    }
  return {
    state: 'observed',
    lifecycle,
    financialOrigin: {
      state: 'unqualified',
      reason: 'financial_source_unproven',
    },
  }
}
