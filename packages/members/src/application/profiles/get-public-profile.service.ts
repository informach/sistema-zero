import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { projectMoradaRoom } from '@sistemazero/core/morada'
import { canonicalizeAvatarConfig } from '../../domain/avatar/avatar-config'
import type { AdultProfileRepository } from '../../domain/ports/adult-profile-repository.port'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import { type AdultPublicNamesSource, readPublicAdultNames } from './public-adult-names'

class AdultPublicProfileNotFoundError extends DomainError {
  readonly code = 'CONTENT_NOT_FOUND'
  constructor() {
    super('Perfil indisponível.')
  }
}

import type { CourseAudience } from '../../domain/course/course'
import { computeStudentLevel } from '../../domain/gamification/levels'
import { KidsJourneyUnavailableError } from '../../domain/kids-journey/kids-journey.errors'
import type { AvatarRepository } from '../../domain/ports/avatar-repository.port'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { HubGateway } from '../../domain/ports/hub-gateway.port'
import type { RoomRepository } from '../../domain/ports/room-repository.port'
import { canonicalizeRoomState } from '../../domain/room/room-catalog'
import type { KidsJourneyProfilesService } from '../kids-journey/kids-journey-profiles.service'
import { kidsStudentLevel } from '../kids-journey/kids-student-level'
import type { PublicProfileView } from '../mappers/views'

/**
 * Teto de jogos mostrados no perfil público (mais recentes primeiro). FIXO por
 * decisão (não é env nem query param): o perfil é vitrine, não listagem paginada —
 * 24 cobre a grade do front com folga e limita o payload do hub. Se a UX pedir
 * outro tamanho, mude AQUI (o gateway aceita qualquer `limit`).
 */
const MAX_PUBLIC_GAMES = 24

/**
 * Perfil PÚBLICO de uma criança (dado de jogo agregado), consumido pelo BFF do
 * `/crianca/[profileId]`. Compõe XP + colocação no ranking + conquistas QUE TEM
 * (não o catálogo) + avatar equipado; quarto vem na Fase 3 (`null`). A coorte do
 * ranking precisa da CONTA do perfil — vem do próprio registro de gamificação
 * (`accountId`). NÃO há dado sensível: nome é juntado pelo BFF (auth); e-mail/
 * telefone/nascimento/conta nunca passam por aqui.
 */
export class GetPublicProfileService {
  constructor(
    private readonly gamification: GamificationRepository,
    private readonly avatar: AvatarRepository,
    private readonly room: RoomRepository,
    private readonly hub: HubGateway,
    private readonly clock: () => Date,
    private readonly kidsProfiles: Pick<KidsJourneyProfilesService, 'getMany'>,
    private readonly adultProfiles?: AdultProfileRepository,
    private readonly adultJourney?: AdultJourneyService,
    private readonly morada?: import('../room/morada-house.service').MoradaHouseService,
    private readonly adultNames?: AdultPublicNamesSource | null,
    /**
     * Trilhas por faixa (G1): quem vê está no ranking? A criança fora dele (a chave dos pais, com o
     * padrão da faixa: a Faísca começa fora) não vê a posição de ninguém.
     */
    private readonly rankingViewer?: (viewerId: string) => Promise<boolean>,
  ) {}

  async execute(
    inputProfileId: string,
    audience: CourseAudience,
    viewerId?: string,
  ): Promise<PublicProfileView> {
    const profileId =
      audience === 'kids' ? IdentityUuidSchema.parse(inputProfileId) : inputProfileId
    const kids =
      audience === 'kids' ? (await this.kidsProfiles.getMany([profileId])).get(profileId) : null
    if (audience === 'kids' && !kids) throw new KidsJourneyUnavailableError()
    const adultProfile = audience === 'adult' ? await this.adultProfiles?.get(profileId) : null
    if (audience === 'adult' && !adultProfile?.publicEnabled)
      throw new AdultPublicProfileNotFoundError()
    const [
      profile,
      badges,
      qualifying,
      avatarConfig,
      avatarPhotoUrl,
      roomRaw,
      roomInventory,
      hubGames,
    ] = await Promise.all([
      this.gamification.getProfile(profileId, audience),
      this.gamification.listBadges(profileId, audience),
      audience === 'adult'
        ? this.gamification.listQualifyingJourneySlots(profileId, 'adult')
        : null,
      this.avatar.getConfig(profileId, audience),
      this.avatar.getPhotoUrl(profileId, audience),
      this.room.getState(profileId, audience),
      this.room.listInventory(profileId, audience),
      // Jogos publicados no Mural (best-effort; `null` → seção vazia). O Mural é kids;
      // p/ audiência adult ainda não há vitrine, mas o hub simplesmente devolve vazio.
      this.hub.listShowcaseByAuthor(profileId, MAX_PUBLIC_GAMES, audience),
    ])
    // Ranking só faz sentido com perfil (XP); a coorte usa a conta dona do perfil.
    const viewerSeesRanking =
      audience !== 'kids' ||
      !viewerId ||
      !this.rankingViewer ||
      (await this.rankingViewer(viewerId))
    const ranking =
      viewerSeesRanking && profile?.accountId !== null && profile
        ? await this.gamification.getRanking(profileId, profile.accountId, audience, this.clock())
        : null
    const equipped = canonicalizeAvatarConfig(avatarConfig, profileId)
    // Quarto: `null` se nunca montou; senão canonicalizado (modo visualização).
    const room = roomRaw ? canonicalizeRoomState(roomRaw, new Set(roomInventory)) : null
    const morada = await this.morada?.read(profileId, audience)
    // Quem nunca montou um quarto nem salvou casa continua sem vitrine de quarto.
    const publicRoom =
      morada && (room || morada.revision > 0)
        ? {
            ...(room ?? { theme: 'aconchego', placedItems: [], pet: null }),
            house: projectMoradaRoom(morada.house),
          }
        : room
    const names = adultProfile ? await readPublicAdultNames(this.adultNames, [profileId]) : null
    return {
      profileId,
      ...(adultProfile
        ? {
            audience: 'adult' as const,
            displayName: names?.get(profileId) ?? 'Criador(a)',
            journey: await this.adultJourney?.get(profileId),
          }
        : {}),
      xp: profile?.xp ?? 0,
      ranking,
      // Nível do aluno (rank) — mesma derivação do /gamification/me.
      level: kids ? kidsStudentLevel(kids) : computeStudentLevel(qualifying!),
      // listBadges já devolve SÓ as conquistadas (≠ do /gamification/me, que traz o catálogo).
      badges: badges.map((b) => ({ slug: b.badgeSlug, unlockedAt: b.unlockedAt.toISOString() })),
      avatar: { style: equipped.style, slots: equipped.slots },
      avatarPhotoUrl,
      room: publicRoom,
      games: (hubGames ?? []).map((g) => ({
        title: g.title,
        playId: g.playId,
        coverUrl: g.coverUrl,
        publishedAt: g.publishedAt,
      })),
    }
  }
}
