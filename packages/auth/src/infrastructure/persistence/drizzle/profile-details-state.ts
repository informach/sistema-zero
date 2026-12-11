import { eq } from 'drizzle-orm'
import type {
  ProfileSnapshot,
  VoiceInputConsentChange,
} from '../../../domain/profile/profile.aggregate'
import { ProfileAggregate } from '../../../domain/profile/profile.aggregate'
import { ProfileDetailsVersionConflictError } from '../../../domain/profile/profile.errors'
import type { ProfileDetailsDecision } from '../../../domain/profile/profile-details'
import { applyProfileDetails } from '../../../domain/profile/profile-details'
import type { Database } from './db'
import { queueFamilyDependencyChange } from './family-dependency-changes'
import { profiles, profileVoiceInputEvents } from './schema'

type Row = typeof profiles.$inferSelect
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** A linha da trilha append-only do consentimento da fala (sempre junto do perfil). */
export function voiceInputEventRow(
  s: ProfileSnapshot,
  change: VoiceInputConsentChange,
): typeof profileVoiceInputEvents.$inferInsert {
  return {
    profileId: s.id,
    accountUserId: s.accountUserId,
    enabled: change.enabled,
    actor: change.actor,
    impersonatorId: change.impersonatorId,
    // A MESMA hora do `voice_input_enabled_at` (quando liga): as duas se cruzam na consulta.
    createdAt: change.at,
  }
}

/**
 * O perfil da família (com a conta dona). ⚠️ E5: o perfil provisório da escola não tem conta e nunca
 * vira `ProfileAggregate`; os leitores por id filtram `ownedProfilePredicate()` antes de chegar aqui.
 */
export function profileFromRow(row: Row): ProfileAggregate {
  if (row.accountUserId === null)
    throw new Error('O perfil provisório da escola não pertence a uma conta.')
  return ProfileAggregate.restore({
    id: row.id,
    accountUserId: row.accountUserId,
    name: row.name,
    publicNickname: row.publicNickname,
    identityConfirmedAt: row.identityConfirmedAt,
    avatarUrl: row.avatarUrl,
    whatsapp: row.whatsapp,
    birthDate: row.birthDate,
    publicProfileEnabled: row.publicProfileEnabled,
    voiceInputEnabled: row.voiceInputEnabled,
    voiceInputEnabledAt: row.voiceInputEnabledAt,
    status: row.status,
    admissionState: row.admissionState,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  })
}

export async function persistProfileDetails(
  tx: Transaction,
  row: Row,
  decision: ProfileDetailsDecision,
): Promise<Row | null> {
  if (row.detailsVersion >= 2_147_483_647) throw new ProfileDetailsVersionConflictError()
  const profile = profileFromRow(row)
  applyProfileDetails(profile, decision)
  const state = profile.toSnapshot()
  const changes = decision.changes
  const patch: Partial<typeof profiles.$inferInsert> = {
    updatedAt: state.updatedAt,
    detailsVersion: row.detailsVersion + 1,
  }
  if (changes.name !== undefined) patch.name = state.name
  if (changes.name !== undefined || changes.publicNickname !== undefined) {
    patch.publicNickname = state.publicNickname ?? null
    patch.identityConfirmedAt = state.identityConfirmedAt ?? null
  }
  if (changes.avatarUrl !== undefined) patch.avatarUrl = state.avatarUrl
  if (changes.whatsapp !== undefined) patch.whatsapp = state.whatsapp
  if (changes.birthDate !== undefined) {
    patch.birthDate = state.birthDate
    if (state.birthDate !== row.birthDate) {
      if (row.ageVersion >= 2_147_483_647) throw new ProfileDetailsVersionConflictError()
      patch.ageVersion = row.ageVersion + 1
    }
  }
  if (changes.publicProfileEnabled !== undefined)
    patch.publicProfileEnabled = state.publicProfileEnabled
  const consent = profile.voiceInputChange
  if (consent) {
    patch.voiceInputEnabled = state.voiceInputEnabled
    patch.voiceInputEnabledAt = state.voiceInputEnabledAt
  }
  const [saved] = await tx.update(profiles).set(patch).where(eq(profiles.id, row.id)).returning()
  if (saved && saved.ageVersion !== row.ageVersion)
    await queueFamilyDependencyChange(tx, saved, state.updatedAt)
  if (consent) await tx.insert(profileVoiceInputEvents).values(voiceInputEventRow(state, consent))

  return saved ?? null
}
