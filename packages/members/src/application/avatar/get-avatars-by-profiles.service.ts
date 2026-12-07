import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { CourseAudience } from '../../domain/course/course'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { isLeagueTier, type LeagueTier } from '../../domain/gamification/league'
import { weeklyPeriodKey } from '../../domain/gamification/missions'
import type { AvatarRepository } from '../../domain/ports/avatar-repository.port'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'

/** Rosto + aura de um autor do fórum: foto do boneco 3D (`null` = boneco padrão) + a divisão. */
export interface ProfileAvatarView {
  photoUrl: string | null
  /**
   * Trilhas por faixa (G1): a divisão da liga desta semana (a cor em volta do avatar), no lugar do
   * posto da Jornada (que saiu no lote FK). `null` = ainda não entrou na liga da semana.
   */
  division: LeagueTier | null
}

/**
 * Avatar (foto) + DIVISÃO da liga (para a aura) de VÁRIOS perfis numa ida — consumido pelo BFF do
 * Clube/Mural kids para pintar rosto+aura de cada autor de tópico/comentário sem N+1.
 * Peer-viewable (como o perfil público): só dado de jogo (foto do avatar 3D que a criança montou e
 * a divisão), NUNCA nome/e-mail/PII. Cada id pedido volta no mapa (sem foto → photoUrl:null).
 */
export class GetAvatarsByProfilesService {
  constructor(
    private readonly avatar: AvatarRepository,
    private readonly gamification: Pick<GamificationRepository, 'leagueTiersOf'>,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Auth device selection needs only photos, with no pedagogical policy/rank dependency. */
  async photos(
    profileIds: readonly string[],
    audience: CourseAudience,
  ): Promise<Record<string, string | null>> {
    const unique = [
      ...new Set(profileIds.map((id) => (audience === 'kids' ? IdentityUuidSchema.parse(id) : id))),
    ]
    if (!unique.length) return {}
    const photos = await this.avatar.listPhotoUrlsByProfileIds(unique, audience)
    return Object.fromEntries(unique.map((id) => [id, photos.get(id) ?? null]))
  }

  async execute(
    profileIds: string[],
    audience: CourseAudience,
  ): Promise<Record<string, ProfileAvatarView>> {
    const unique = [
      ...new Set(profileIds.map((id) => (audience === 'kids' ? IdentityUuidSchema.parse(id) : id))),
    ]
    const result: Record<string, ProfileAvatarView> = {}
    if (unique.length === 0) return result
    const weekKey = weeklyPeriodKey(localDateSaoPaulo(this.clock()))
    const [photos, tiers] = await Promise.all([
      this.avatar.listPhotoUrlsByProfileIds(unique, audience),
      // A divisão é enriquecimento: sem ela, o avatar segue sem a cor da liga.
      this.gamification
        .leagueTiersOf(unique, audience, weekKey)
        .catch(() => new Map<string, string>()),
    ])
    for (const id of unique) {
      result[id] = {
        photoUrl: photos.get(id) ?? null,
        division: divisionOf(tiers.get(id)),
      }
    }
    return result
  }
}

function divisionOf(tier: string | undefined): LeagueTier | null {
  return tier && isLeagueTier(tier) ? tier : null
}
