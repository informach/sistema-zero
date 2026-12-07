import { ValidationError } from '@sistemazero/core/errors'
import {
  AdultProfilePreferencesSchema,
  DEFAULT_ADULT_PROFILE_PREFERENCES,
} from '@sistemazero/core/profiles'
import type { AdultProfileRepository } from '../../domain/ports/adult-profile-repository.port'
import type { AvatarRepository } from '../../domain/ports/avatar-repository.port'
import { type AdultPublicNamesSource, readPublicAdultNames } from './public-adult-names'

export interface AdultPublicIdentityView {
  userId: string
  nickname: string | null
  /** A foto do avatar 3D de quem mostra o perfil (ausente sem foto). */
  photoUrl?: string
}

export class AdultProfileService {
  constructor(
    private readonly repository: AdultProfileRepository,
    private readonly clock: () => Date,
    private readonly avatars?: Pick<AvatarRepository, 'listPhotoUrlsByProfileIds'>,
    private readonly names?: AdultPublicNamesSource | null,
  ) {}
  async read(userId: string) {
    return (await this.repository.get(userId)) ?? { ...DEFAULT_ADULT_PROFILE_PREFERENCES }
  }
  async save(userId: string, input: unknown) {
    const parsed = AdultProfilePreferencesSchema.safeParse(input)
    if (!parsed.success)
      throw new ValidationError('Confira o nome e as preferências do seu perfil.')
    await this.repository.save(userId, parsed.data, this.clock())
    return parsed.data
  }
  /**
   * As identidades de quem mostra o perfil (as outras pessoas NUNCA aparecem aqui), com a foto do
   * avatar para o Mural e o Clube. A foto é best-effort: sem ela, a lista segue só com o nome. O
   * adulto não tem mais etapa (lote FA).
   */
  async publicIdentities(ids: string[]): Promise<AdultPublicIdentityView[]> {
    const identities = await this.repository.listPublic(ids)
    if (identities.length === 0) return []
    const publicIds = identities.map((identity) => identity.userId)
    const [photos, names] = await Promise.all([
      this.avatars
        ? this.avatars
            .listPhotoUrlsByProfileIds(publicIds, 'adult')
            .catch(() => new Map<string, string>())
        : Promise.resolve(new Map<string, string>()),
      readPublicAdultNames(this.names, publicIds),
    ])
    return identities.map((identity) => {
      const photoUrl = photos.get(identity.userId)
      return {
        userId: identity.userId,
        nickname: names.get(identity.userId) ?? null,
        ...(photoUrl ? { photoUrl } : {}),
      }
    })
  }
}
