import type { ProfileRepository } from '../../domain/ports/profile-repository.port'
import { type ProfileView, toProfileView } from '../mappers/profile-view'

/** Lista os perfis ATIVOS da conta (a grade Netflix), na ordem da grade. */
export class ListProfilesService {
  constructor(private readonly profiles: ProfileRepository) {}

  async execute(
    accountUserId: string,
    options: { includePending: boolean },
  ): Promise<{ profiles: ProfileView[] }> {
    const list = await this.profiles.listLegacyForSession(accountUserId, options.includePending)
    return { profiles: list.map((profile) => toProfileView(profile, options.includePending)) }
  }
}
