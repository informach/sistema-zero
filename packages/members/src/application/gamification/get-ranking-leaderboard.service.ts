import { ADULT_AGE_BAND, type AgeBand } from '@sistemazero/core/age-bands'
import type { AdultJourneyPosition } from '@sistemazero/core/journey'
import type { CourseAudience } from '../../domain/course/course'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { monthBoundsUtc, monthlyPeriodKey } from '../../domain/gamification/missions'
import type { AdultProfileRepository } from '../../domain/ports/adult-profile-repository.port'
import type { AuthGateway, ProfileIdentity } from '../../domain/ports/auth-gateway.port'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { RankingCursorCodec } from '../../domain/ports/ranking-cursor.port'
import { ValidationError } from '../../domain/shared/errors'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import type { RankingEntryView, RankingLeaderboardView } from '../mappers/views'
import { readPublicAdultNames } from '../profiles/public-adult-names'
import {
  assertShownInRanking,
  type FamilyTierReader,
  generalRankingRefusal,
  type RankingBandReader,
  type RankingVisibilityReader,
} from './general-ranking-access'
import type { ListRankingService } from './list-ranking.service'

const AUTH_BATCH_SIZE = 100

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let start = 0; start < items.length; start += size)
    out.push(items.slice(start, start + size))
  return out
}

/** A etapa nas listas: só a posição, o total e o nome (nunca o id da etapa). */
export function badgeOf(position: AdultJourneyPosition) {
  return { position: position.position, total: position.total, title: position.title }
}

/**
 * A etapa das pessoas de uma lista adulta, numa leitura só. Best-effort: sem jornada configurada,
 * fora do adulto ou com o banco recusando, a lista segue sem o anel.
 */
export async function adultJourneysFor(
  journey: Pick<AdultJourneyService, 'positions'> | undefined,
  audience: CourseAudience,
  userIds: readonly string[],
): Promise<Map<string, AdultJourneyPosition>> {
  if (!journey || audience !== 'adult' || userIds.length === 0) return new Map()
  try {
    return await journey.positions(userIds)
  } catch {
    return new Map()
  }
}

/** Projeção pública/redigida do ranking geral para a comunidade do aluno. */
export class GetRankingLeaderboardService {
  constructor(
    private readonly repo: GamificationRepository,
    private readonly ranking: ListRankingService,
    private readonly clock: () => Date,
    private readonly auth: AuthGateway | null,
    private readonly cursors: RankingCursorCodec,
    private readonly adultProfiles?: AdultProfileRepository,
    private readonly adultJourney?: Pick<AdultJourneyService, 'positions'>,
    /** O degrau da família (lote 12): só para dar o motivo próprio da recusa. */
    private readonly familyTier?: FamilyTierReader,
    /** As chaves dos pais (lote 12): "Deixar <nome> aparecer no ranking". */
    private readonly parentControls?: RankingVisibilityReader,
    /** Trilhas por faixa (G1): a faixa de quem vê; o ranking do mês é dentro dela. */
    private readonly bands?: RankingBandReader,
  ) {}

  async execute(
    userId: string,
    accountId: string,
    input: { audience: CourseAudience; limit: number; cursor?: string; privileged?: boolean },
  ): Promise<RankingLeaderboardView> {
    const now = this.clock()
    if (input.privileged) throw new AccessDeniedError('Você não tem matrícula ativa nesta vitrine')
    if (!(await this.repo.hasActiveAudienceAccess(accountId, input.audience, now))) {
      throw await generalRankingRefusal({
        familyTier: this.familyTier,
        accountId,
        wouldHaveAccess: () =>
          this.repo.hasActiveAudienceAccess(accountId, input.audience, now, {
            ignoreFamilyTier: true,
          }),
      })
    }
    const cursor = input.cursor ? this.cursors.decode(input.cursor) : null
    if (
      input.cursor &&
      (!cursor || cursor.audience !== input.audience || cursor.viewerUserId !== userId)
    ) {
      throw new ValidationError('Cursor do ranking inválido')
    }
    // Trilhas por faixa (G1): o ranking do mês, dentro da faixa. As páginas seguintes ficam no mês
    // e na faixa da primeira, mesmo que o mês vire ou a faixa mude no meio.
    const band = cursor ? cursor.band : await this.bandOf(userId, input.audience)
    await assertShownInRanking(this.parentControls, userId, input.audience, band)
    const monthKey = cursor?.monthKey ?? monthlyPeriodKey(localDateSaoPaulo(now))
    const result = await this.ranking.executeWithSnapshot({
      audience: input.audience,
      // Uma linha extra decide `nextCursor` sem confiar num total que possa mudar
      // por eventos alheios ao XP (por exemplo, expiração de matrícula).
      limit: input.limit + 1,
      offset: 0,
      snapshot: cursor ? { kind: 'replay', value: cursor.snapshot } : { kind: 'capture' },
      after: cursor ? { xp: cursor.xp, userId: cursor.userId } : undefined,
      viewerUserId: userId,
      period: monthBoundsUtc(monthKey),
      ...(input.audience === 'kids' ? { band } : {}),
    })
    const { page } = result
    if (!result.snapshot) throw new Error('Ranking público não devolveu snapshot')
    const hasMore = page.items.length > input.limit
    const visibleItems = page.items.slice(0, input.limit)
    const all = [...visibleItems, ...(page.me ? [page.me] : [])]
    const unique = [...new Map(all.map((entry) => [entry.userId, entry])).values()]
    const identities = await this.identities(unique, input.audience)
    const journeys = await adultJourneysFor(
      this.adultJourney,
      input.audience,
      unique
        .map((entry) => entry.userId)
        .filter((id) => id === userId || identities.get(id)?.public),
    )

    const toPublic = (entry: (typeof page.items)[number]): RankingEntryView => {
      const identity = identities.get(entry.userId)
      const journey = journeys.get(entry.userId)
      return {
        position: entry.position,
        xp: entry.xp,
        isMe: entry.userId === userId,
        firstName: identity?.firstName || null,
        // Adulto: a foto (como o nome e a etapa) só de quem mostra o perfil e da própria pessoa.
        photoUrl:
          input.audience !== 'adult' || entry.userId === userId || identity?.public
            ? entry.photoUrl
            : null,
        levelSlug: entry.levelSlug,
        division: entry.division,
        ...(entry.journeyUnavailable ? { journeyUnavailable: true as const } : {}),
        ...(identity?.public ? { profileId: entry.userId } : {}),
        ...(journey ? { journey: badgeOf(journey) } : {}),
      }
    }

    return {
      ...(input.audience === 'adult' ? { audience: 'adult' as const } : {}),
      monthKey,
      band,
      items: visibleItems.map(toPublic),
      total: page.totalParticipants,
      limit: input.limit,
      nextCursor:
        hasMore && visibleItems.length > 0
          ? this.cursors.encode({
              audience: input.audience,
              viewerUserId: userId,
              snapshot: result.snapshot,
              xp: visibleItems.at(-1)?.xp ?? 0,
              userId: visibleItems.at(-1)?.userId ?? '',
              monthKey,
              band,
            })
          : null,
      me: page.me ? toPublic(page.me) : null,
    }
  }

  private async bandOf(userId: string, audience: CourseAudience): Promise<AgeBand | null> {
    if (audience === 'adult') return ADULT_AGE_BAND
    return this.bands ? this.bands.bandOf(userId, audience) : null
  }

  /** Auth é enriquecimento best-effort: indisponibilidade não derruba o placar. */
  private async identities(
    rows: { userId: string; accountId: string | null }[],
    audience: CourseAudience,
  ): Promise<Map<string, ProfileIdentity>> {
    const out = new Map<string, ProfileIdentity>()
    if (audience === 'adult') {
      if (!this.adultProfiles) return out
      try {
        for (const batch of chunks(
          rows.map((row) => row.userId),
          AUTH_BATCH_SIZE,
        )) {
          const profiles = await this.adultProfiles.listPublic(batch)
          const names = await readPublicAdultNames(
            this.auth,
            profiles.map((profile) => profile.userId),
          )
          for (const profile of profiles)
            out.set(profile.userId, {
              firstName: names.get(profile.userId) ?? 'Criador(a)',
              public: true,
            })
        }
      } catch {
        return new Map()
      }
      return out
    }
    if (!this.auth || rows.length === 0) return out

    try {
      for (const batch of chunks(
        rows.map((row) => row.userId),
        AUTH_BATCH_SIZE,
      )) {
        const result = await this.auth.getProfileIdentities(batch)
        for (const [id, identity] of result) out.set(id, identity)
      }
    } catch {
      return new Map()
    }
    return out
  }
}
