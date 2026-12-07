import { ADULT_AGE_BAND, type AgeBand } from '@sistemazero/core/age-bands'
import type { CourseAudience } from '../../domain/course/course'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import {
  DEFAULT_LEAGUE_TIER,
  isLeagueTier,
  type LeagueTier,
  promotionCount,
  relegationCount,
  resolveTier,
} from '../../domain/gamification/league'
import { weekBoundsUtc, weeklyPeriodKey } from '../../domain/gamification/missions'
import type { AdultProfileRepository } from '../../domain/ports/adult-profile-repository.port'
import type { AuthGateway, ProfileIdentity } from '../../domain/ports/auth-gateway.port'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import type {
  GetAvatarsByProfilesService,
  ProfileAvatarView,
} from '../avatar/get-avatars-by-profiles.service'
import type { LeagueEntryView, LeagueMeView } from '../mappers/views'
import { readPublicAdultNames } from '../profiles/public-adult-names'
import {
  assertShownInRanking,
  type FamilyTierReader,
  generalRankingRefusal,
  type RankingBandReader,
  type RankingVisibilityReader,
} from './general-ranking-access'
import { adultJourneysFor, badgeOf } from './get-ranking-leaderboard.service'

/**
 * Liga semanal do aluno. Resolve o tier da semana de forma LAZY (sem cron): se ainda
 * não há membership, fecha a semana anterior (coloca o aluno pela XP da semana na coorte
 * do mesmo tier) e promove/rebaixa. Depois monta o board da semana corrente (XP DERIVADO
 * do ledger). Na vitrine kids, cada linha é HIDRATADA com rosto+nível+1º nome do colega
 * (decisão do usuário, espelha o Clube/Mural) — best-effort; o link p/ o perfil público
 * sai só p/ quem é público (opt-in dos pais).
 */
export class GetLeagueService {
  constructor(
    private readonly repo: GamificationRepository,
    private readonly clock: () => Date,
    private readonly avatars: GetAvatarsByProfilesService,
    /** Nome/flag-público via auth S2S; `null` (dev/local sem envs) → sem nome/link. */
    private readonly auth: AuthGateway | null,
    private readonly adultProfiles?: AdultProfileRepository,
    private readonly adultJourney?: Pick<AdultJourneyService, 'positions'>,
    /** O degrau da família (lote 12): só para dar o motivo próprio da recusa. */
    private readonly familyTier?: FamilyTierReader,
    /** As chaves dos pais (lote 12): "Deixar <nome> aparecer no ranking". */
    private readonly parentControls?: RankingVisibilityReader,
    /** Trilhas por faixa (G1): a faixa de quem joga; a liga da semana é dentro dela. */
    private readonly bands?: RankingBandReader,
  ) {}

  /** Colocação 1-based de `userId` na coorte por XP da semana (empate → competition rank). */
  private rankOf(userId: string, xpByUser: Map<string, number>): number {
    const mine = xpByUser.get(userId) ?? 0
    let ahead = 0
    for (const [id, xp] of xpByUser) {
      if (id !== userId && xp > mine) ahead++
    }
    return ahead + 1
  }

  /**
   * Resolve (criando se preciso) o tier e a faixa da semana corrente — fechamento lazy. A faixa é a
   * de quando a pessoa entrou na liga da semana (trilhas por faixa, G1): mudar de faixa no meio da
   * semana não troca a coorte; a semana seguinte já começa na faixa nova. A semana anterior fecha
   * na coorte dela (a faixa guardada, nula nas semanas de antes das faixas).
   */
  private async ensureTier(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    weekKey: string,
    now: Date,
    band: AgeBand | null,
  ): Promise<{ tier: LeagueTier; band: AgeBand | null }> {
    const existing = await this.repo.getLeagueMembership(userId, audience, weekKey)
    if (existing)
      return {
        tier: isLeagueTier(existing.tier) ? existing.tier : DEFAULT_LEAGUE_TIER,
        band: existing.band,
      }

    const prev = await this.repo.getMostRecentLeagueMembership(userId, audience, weekKey)
    let tier: LeagueTier = DEFAULT_LEAGUE_TIER
    if (prev) {
      const prevTier = isLeagueTier(prev.tier) ? prev.tier : DEFAULT_LEAGUE_TIER
      const cohort = await this.repo.listLeagueCohort(
        audience,
        prev.weekKey,
        prevTier,
        now,
        prev.band,
      )
      const { from, to } = weekBoundsUtc(prev.weekKey)
      const xpByUser = await this.repo.sumWeeklyXp(audience, cohort, from, to)
      tier = resolveTier(prevTier, this.rankOf(userId, xpByUser), cohort.length)
    }
    await this.repo.createLeagueMembership(userId, accountId, audience, weekKey, tier, now, band)
    // Outra leitura pode ter criado a da semana antes: vale a que ficou gravada.
    const created = await this.repo.getLeagueMembership(userId, audience, weekKey)
    return {
      tier: created && isLeagueTier(created.tier) ? created.tier : tier,
      band: created ? created.band : band,
    }
  }

  async execute(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    privileged = false,
  ): Promise<LeagueMeView> {
    const now = this.clock()
    if (privileged) throw new AccessDeniedError('Você não tem matrícula ativa nesta vitrine')
    if (!(await this.repo.hasActiveAudienceAccess(accountId, audience, now))) {
      throw await generalRankingRefusal({
        familyTier: this.familyTier,
        accountId,
        wouldHaveAccess: () =>
          this.repo.hasActiveAudienceAccess(accountId, audience, now, { ignoreFamilyTier: true }),
      })
    }
    // O adulto não tem coorte por faixa (é todo Realizador): a membership dele fica sem faixa, a
    // mesma das semanas de antes, e a coorte adulta não se divide.
    const currentBand =
      audience === 'adult' ? null : ((await this.bands?.bandOf(userId, audience)) ?? null)
    // Antes do `ensureTier`: o perfil fora do ranking não ganha lugar na liga da semana.
    await assertShownInRanking(
      this.parentControls,
      userId,
      audience,
      audience === 'adult' ? ADULT_AGE_BAND : currentBand,
    )
    const today = localDateSaoPaulo(now)
    const weekKey = weeklyPeriodKey(today)
    const { tier, band } = await this.ensureTier(
      userId,
      accountId,
      audience,
      weekKey,
      now,
      currentBand,
    )

    const cohort = await this.repo.listLeagueCohort(
      audience,
      weekKey,
      tier,
      now,
      audience === 'adult' ? undefined : band,
    )
    const { from, to } = weekBoundsUtc(weekKey)
    const xpByUser = await this.repo.sumWeeklyXp(audience, cohort, from, to)

    // Ordena por XP desc; empate desempata pelo userId (determinístico, sem vazar o id).
    const ranked = [...cohort].sort((a, b) => {
      const dx = (xpByUser.get(b) ?? 0) - (xpByUser.get(a) ?? 0)
      return dx !== 0 ? dx : a.localeCompare(b)
    })
    // Posição = COMPETITION ranking ("1224"): empates dividem a mesma posição. PRECISA
    // casar com o `rankOf` que decide promoção/rebaixamento (ensureTier) — antes o board
    // mostrava posição DENSA (i+1) e, em semanas com empate, contradizia quem subia/caía.
    let currentRank = 0
    let prevXp: number | null = null
    const rows = ranked.map((id, i) => {
      const weeklyXp = xpByUser.get(id) ?? 0
      if (prevXp === null || weeklyXp !== prevXp) {
        currentRank = i + 1
        prevXp = weeklyXp
      }
      return { id, position: currentRank, weeklyXp, isMe: id === userId }
    })
    const myPosition = rows.find((e) => e.isMe)?.position ?? this.rankOf(userId, xpByUser)

    return {
      ...(audience === 'adult' ? { audience: 'adult' as const } : {}),
      tier,
      weekKey,
      band,
      promotionCount: promotionCount(cohort.length),
      relegationCount: relegationCount(cohort.length),
      entries: await this.hydrate(rows, audience),
      myPosition,
    }
  }

  /**
   * Enriquece cada linha com foto+nível (avatar 3D + rank) e 1º nome (auth). BEST-EFFORT:
   * falha do avatar/auth degrada p/ a linha base (o front cai em "Colega"/boneco padrão).
   * O `profileId` só sai p/ perfil PÚBLICO (opt-in dos pais) → habilita o link; nunca
   * expõe o id de um não-público. Coorte é limitada por tier (bem abaixo do teto de 100
   * do batch do auth) — sem chunking.
   */
  private async adultIdentities(ids: string[]) {
    const result = new Map<string, ProfileIdentity>()
    try {
      const profiles = (await this.adultProfiles?.listPublic(ids)) ?? []
      const names = await readPublicAdultNames(
        this.auth,
        profiles.map((profile) => profile.userId),
      )
      for (const profile of profiles)
        result.set(profile.userId, {
          firstName: names.get(profile.userId) ?? 'Criador(a)',
          public: true,
        })
    } catch {
      return new Map<string, ProfileIdentity>()
    }
    return result
  }

  private async hydrate(
    rows: { id: string; position: number; weeklyXp: number; isMe: boolean }[],
    audience: CourseAudience,
  ): Promise<LeagueEntryView[]> {
    const ids = rows.map((r) => r.id)
    const [avatars, identities] = await Promise.all([
      this.avatars.execute(ids, audience).catch((): Record<string, ProfileAvatarView> => ({})),
      audience === 'adult'
        ? this.adultIdentities(ids)
        : this.auth
          ? this.auth.getProfileIdentities(ids).catch(() => new Map<string, ProfileIdentity>())
          : Promise.resolve(new Map<string, ProfileIdentity>()),
    ])
    const journeys = await adultJourneysFor(
      this.adultJourney,
      audience,
      rows.filter((r) => r.isMe || identities.get(r.id)?.public).map((r) => r.id),
    )
    return rows.map((r) => {
      const avatar = avatars[r.id]
      const identity = identities.get(r.id)
      const journey = journeys.get(r.id)
      return {
        position: r.position,
        weeklyXp: r.weeklyXp,
        isMe: r.isMe,
        // Adulto: foto e etapa respeitam o perfil público; Kids mantém seu posto canônico.
        photoUrl:
          audience !== 'adult' || r.isMe || identity?.public ? (avatar?.photoUrl ?? null) : null,
        levelSlug: audience === 'kids' ? (avatar?.level ?? null) : avatar?.level,
        division: avatar?.division ?? null,
        ...(audience === 'kids' && (avatar?.journeyUnavailable || !avatar?.level)
          ? { journeyUnavailable: true as const }
          : {}),
        firstName: identity?.firstName ?? null,
        profileId: identity?.public ? r.id : undefined,
        ...(journey ? { journey: badgeOf(journey) } : {}),
      }
    })
  }
}
