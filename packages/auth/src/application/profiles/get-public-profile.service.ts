import { ageBandForBirthDate } from '@sistemazero/core/age-bands'
import { kidsCommunityCohort } from '@sistemazero/core/hub-access'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { ProfileRepository } from '../../domain/ports/profile-repository.port'
import { ProfileNotFoundError } from '../../domain/profile/profile.errors'

/** Identidade PÚBLICA de um perfil (S2S): só nome + flag. NUNCA e-mail/telefone/nascimento/conta. */
export interface PublicProfileIdentity {
  name: string
  publicProfileEnabled: boolean
}

/**
 * Leitura S2S da identidade pública de um perfil, p/ o BFF do perfil público kids.
 * Perfil inexistente/arquivado/privado → 404 (não vaza nome de perfil sem opt-in).
 */
export class GetPublicProfileService {
  constructor(
    private readonly profiles: ProfileRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async execute(
    profileId: string,
    viewer?: { profileId?: string; accountId?: string; privileged?: boolean },
  ): Promise<PublicProfileIdentity> {
    const profile = await this.profiles.findById(profileId)
    if (!profile?.isSelectable || !profile.publicProfileEnabled) throw new ProfileNotFoundError()
    if (!viewer) throw new ProfileNotFoundError()
    if (
      !viewer.privileged &&
      viewer.profileId !== profileId &&
      viewer.accountId !== profile.accountUserId
    ) {
      if (!viewer.profileId) throw new ProfileNotFoundError()
      const origin = await this.profiles.findById(viewer.profileId)
      const today = saoPauloDayKey(this.clock())
      const cohort = origin?.isSelectable
        ? kidsCommunityCohort(ageBandForBirthDate(origin.birthDate, today))
        : null
      if (
        (cohort !== 'minor' && cohort !== 'adult') ||
        cohort !== kidsCommunityCohort(ageBandForBirthDate(profile.birthDate, today))
      )
        throw new ProfileNotFoundError()
    }
    return { name: profile.displayName, publicProfileEnabled: profile.publicProfileEnabled }
  }
}
