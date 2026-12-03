import type { LegacyParentProfileView } from '@sistemazero/core/family-identity/parent-directory'
import type { ProfileAggregate } from '../../domain/profile/profile.aggregate'

/** View da própria família/sessão. fullName é privado; nunca usar esta view em lotes sociais. */
export type ProfileView = LegacyParentProfileView

export function toProfileView(p: ProfileAggregate, includePrivateIdentity = true): ProfileView {
  return {
    id: p.id,
    admissionState: p.admissionState,
    name: p.displayName,
    ...(includePrivateIdentity ? { fullName: p.name } : {}),
    publicNickname: p.publicNickname,
    identityConfirmed: Boolean(p.identityConfirmedAt && p.publicNickname),
    avatarUrl: p.avatarUrl,
    whatsapp: p.whatsapp,
    birthDate: p.birthDate,
    publicProfileEnabled: p.publicProfileEnabled,
    voiceInputEnabled: p.voiceInputEnabled,
    sortOrder: p.sortOrder,
  }
}
