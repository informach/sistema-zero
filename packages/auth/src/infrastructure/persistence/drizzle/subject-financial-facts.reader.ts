import {
  LearnerStorageIdentitySchema,
  sameLearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import type {
  SubjectFinancialFactsResult,
  SubjectFinancialFactsTarget,
} from '@sistemazero/core/subject-financial-facts'
import { eq, inArray } from 'drizzle-orm'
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
import { familyAccounts, profileCreationIntents, profiles } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Falha interna neutra; cada finalidade publica seu próprio erro seguro. */
export class SubjectFinancialFactsUnavailableError extends Error {
  constructor() {
    super('Fatos financeiros do sujeito indisponíveis.')
  }
}

/** Uma leitura por conjunto, sempre dentro da transação e do prazo da coorte. */
export async function readCohortSources(
  tx: Tx,
  targets: readonly SubjectFinancialFactsTarget[],
  beforeSql: () => Promise<void>,
) {
  const ids = [
    ...new Set(
      targets.flatMap(({ identity }) =>
        identity.kind === 'learner_profile' ? [identity.profileId] : [],
      ),
    ),
  ]
  const adults = [
    ...new Set(
      targets.flatMap(({ identity }) =>
        identity.kind === 'adult_account' ? [identity.accountId] : [],
      ),
    ),
  ]
  if (adults.length) await beforeSql()
  const accounts = await readLearningAccountLifecycleFacts(tx, adults)
  if (ids.length) await beforeSql()
  const lives = await readLearnerProfileLifecycleFacts(tx, ids)
  if (ids.length) await beforeSql()
  const registrations = await readLearnerProfileRegistrationFacts(tx, ids)
  if (ids.length) await beforeSql()
  const origins = ids.length
    ? await tx
        .select({
          profileId: profiles.id,
          familyId: profiles.familyId,
          creator: profileCreationIntents.userId,
          family: {
            familyId: familyAccounts.id,
            state: familyAccounts.state,
            legacyAccountId: familyAccounts.legacyOwnerUserId,
          },
        })
        .from(profiles)
        .leftJoin(profileCreationIntents, eq(profileCreationIntents.profileId, profiles.id))
        .leftJoin(familyAccounts, eq(familyAccounts.id, profiles.familyId))
        .where(inArray(profiles.id, ids))
    : []
  return {
    accounts: new Map(accounts.map((row) => [row.accountId, row])),
    lives: new Map(lives.map((row) => [row.profileId, row])),
    registrations: new Map(registrations.map((row) => [row.profileId, row])),
    origins: new Map(origins.map((row) => [row.profileId, row])),
  }
}

/** Projeção literal extraída do Pensa; sem sessão, participação ou licença remota. */
export async function readSubjectFinancialFactsOn(
  tx: Tx,
  target: SubjectFinancialFactsTarget,
  beforeSql: () => Promise<void>,
  sources?: Awaited<ReturnType<typeof readCohortSources>>,
): Promise<SubjectFinancialFactsResult> {
  const { identity, generationCreatedAt } = target
  if (!sources) await beforeSql()
  if (identity.kind === 'adult_account') {
    const account = sources
      ? sources.accounts.get(identity.accountId)
      : (await readLearningAccountLifecycleFacts(tx, [identity.accountId]))[0]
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
  const record = sources
      ? sources.lives.get(identity.profileId)
      : (await readLearnerProfileLifecycleFacts(tx, [identity.profileId]))[0],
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
  const origin = sources?.origins.get(identity.profileId)
  if (sources && !origin) throw new SubjectFinancialFactsUnavailableError()
  const creator = sources
    ? origin?.creator
    : (await readLearnerCreationIntent(tx, identity.profileId, beforeSql))?.creator
  if (creator != null && creator !== profile.creatorAccountSnapshotId)
    throw new SubjectFinancialFactsUnavailableError()
  if (!sources) await beforeSql()
  const registration = sources
    ? sources.registrations.get(identity.profileId)
    : (await readLearnerProfileRegistrationFacts(tx, [identity.profileId]))[0]
  if (!registration) throw new SubjectFinancialFactsUnavailableError()
  const lifecycle = {
    kind: 'learner_profile' as const,
    profileId: identity.profileId,
    profile: { ...profile, registrationKind: registration.kind },
  }
  // V1 cannot describe a positive profile allocation. Never advertise the guardian's legacy
  // account as the financial source of an originally institutional subject.
  if (profile.creatorAccountSnapshotId === null)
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
  if (!sources) await beforeSql()
  const metadata = sources
    ? origin
    : (
        await tx
          .select({ familyId: profiles.familyId })
          .from(profiles)
          .where(eq(profiles.id, identity.profileId))
          .limit(1)
      )[0]
  if (!metadata) throw new SubjectFinancialFactsUnavailableError()
  const family = sources
    ? origin?.family
    : await readLearnerFamilyOrigin(tx, metadata.familyId, beforeSql)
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
