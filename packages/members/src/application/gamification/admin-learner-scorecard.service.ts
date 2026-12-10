import {
  type AgeBand,
  type LearnerAgeBandView,
  rankingVisibleByDefault,
} from '@sistemazero/core/age-bands'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { Logger } from '@sistemazero/core/logging'
import { parentRankingShown } from '@sistemazero/core/parent-controls'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import { BADGE_SLUGS, HIDDEN_UNTIL_UNLOCKED_BADGES } from '../../domain/gamification/badges'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { isLeagueTier, type LeagueTier, leaguePosition } from '../../domain/gamification/league'
import {
  monthBoundsUtc,
  monthlyPeriodKey,
  weekBoundsUtc,
  weeklyPeriodKey,
} from '../../domain/gamification/missions'
import {
  type LearnerBandReading,
  UNKNOWN_LEARNER_BAND_READING,
} from '../../domain/learner-band/learner-band-snapshot'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { LearnerTracksService } from '../band-tracks/learner-tracks.service'
import type { LearnerBandService } from '../learner-band/learner-band.service'
import type { RankingVisibilityReader } from './general-ranking-access'
import { type StreakView, streakView } from './streak-view'

/** A criança existe (o registro canônico, sem apagamento)? Sem isso, a ficha é 404. */
export interface ScorecardLearnerDirectory {
  learnerExists(profileId: string): Promise<boolean>
}

/** As conquistas mais recentes que a ficha mostra. */
export const SCORECARD_RECENT_BADGES = 6
/** O prazo das fontes da faixa (Auth e escolas); depois, vale o retrato guardado. */
const BAND_DEADLINE_MS = 1500
/** O prazo das trilhas: passado, a ficha sai sem elas ("não deu para ler agora"). */
const TRACKS_DEADLINE_MS = 4000

export type ScorecardTrackSection = 'review' | 'official' | 'free' | 'challenge'

export interface ScorecardTrackView {
  id: string
  name: string
  section: ScorecardTrackSection
  ageBand: AgeBand | null
  done: number
  total: number
}

export type ScorecardLeagueView =
  /** Na liga desta semana: a divisão e a posição na coorte (a mesma régua da liga da criança). */
  | {
      state: 'member'
      weekKey: string
      division: LeagueTier
      position: number
      cohortSize: number
    }
  /** Fora do ranking (a família ou o padrão da faixa): fica fora da liga também. */
  | { state: 'outside_ranking'; weekKey: string }
  /** Inscrita na semana, mas a conta não tem acesso à vitrine Kids (não entra na coorte). */
  | { state: 'not_eligible'; weekKey: string }
  /** Ainda não abriu a liga nesta semana (a inscrição é feita na primeira leitura dela). */
  | { state: 'not_joined'; weekKey: string }

export interface AdminLearnerScorecardView {
  profileId: string
  ageBand: LearnerAgeBandView
  xp: { total: number; month: number; monthKey: string }
  coins: { balance: number }
  streak: StreakView
  lastActivityDate: string | null
  ranking: {
    /** `false` = a faixa não foi lida agora (as fontes caíram e não há retrato): sem posição. */
    bandKnown: boolean
    /** A escolha dos pais: `true` ligou, `false` desligou, `null` = o padrão pela idade. */
    choice: boolean | null
    /**
     * O padrão pela faixa da IDADE (desligado na Faísca e sem idade conhecida; a turma não liga,
     * 07/12/2026). O nome ficou do contrato anterior.
     */
    bandDefault: boolean
    shown: boolean
    /** A posição no ranking do mês na faixa (a mesma da lista das crianças); nula sem XP no mês. */
    position: number | null
    participants: number
  }
  league: ScorecardLeagueView
  tracks: { state: 'read'; items: ScorecardTrackView[] } | { state: 'unavailable' }
  badges: {
    unlocked: number
    total: number
    recent: { slug: string; unlockedAt: string }[]
  }
}

/** As trilhas da criança como ela vê no Kids, na ordem da ficha: relembrar, da faixa, livres e desafio. */
export function scorecardTracks(view: LearnerTracksView): ScorecardTrackView[] {
  const track =
    (section: ScorecardTrackSection) => (item: LearnerTracksView['official'][number]) => ({
      id: item.id,
      name: item.name,
      section,
      ageBand: item.ageBand,
      done: item.done,
      total: item.total,
    })
  const challenges = new Map<string, ScorecardTrackView>()
  for (const item of view.challenges?.items ?? []) {
    const current = challenges.get(item.trackId) ?? {
      id: item.trackId,
      name: item.trackName,
      section: 'challenge' as const,
      ageBand: view.challenges?.band ?? null,
      done: 0,
      total: 0,
    }
    challenges.set(item.trackId, {
      ...current,
      done: current.done + (item.done ? 1 : 0),
      total: current.total + 1,
    })
  }
  return [
    ...view.review.map(track('review')),
    ...view.official.map(track('official')),
    ...view.free.map(track('free')),
    ...challenges.values(),
  ]
}

/**
 * Trilhas por faixa (U4): a ficha da criança para a equipe, aba "Trilhas e conquistas". Só leitura:
 * XP (o total e o do mês), moedas, sequência, a chave do ranking com o padrão da faixa, a posição no
 * ranking do mês na faixa, a liga da semana, as trilhas como a criança vê (`forChild`) e as
 * conquistas. A equipe não concede nada por aqui.
 */
export class AdminLearnerScorecardService {
  constructor(
    private readonly deps: {
      directory: ScorecardLearnerDirectory
      gamification: Pick<
        GamificationRepository,
        | 'getProfile'
        | 'listBadges'
        | 'sumWeeklyXp'
        | 'getLeagueMembership'
        | 'listLeagueCohort'
        | 'listRanking'
      >
      parentControls: RankingVisibilityReader
      bands: Pick<LearnerBandService, 'readings'>
      tracks: Pick<LearnerTracksService, 'forChild'>
      clock: () => Date
      logger?: Pick<Logger, 'warn'>
    },
  ) {}

  async execute(rawProfileId: string): Promise<AdminLearnerScorecardView> {
    const profileId = rawProfileId.toLowerCase()
    if (!(await this.deps.directory.learnerExists(profileId)))
      throw new ContentNotFoundError('Não encontramos esta criança.')
    const now = this.deps.clock()
    const today = localDateSaoPaulo(now)
    const monthKey = monthlyPeriodKey(today)
    const month = monthBoundsUtc(monthKey)
    const weekKey = weeklyPeriodKey(today)
    // A faixa primeiro: o ranking por faixa lê o retrato guardado, que esta leitura atualiza.
    const reading = await this.band(profileId)
    const ageBand = reading.view
    // Sem retrato e com as fontes fora, a faixa é desconhecida por falha (não por falta da data de
    // nascimento): a ficha não afirma o padrão da faixa nem a posição.
    const bandKnown = !(ageBand.band === null && ageBand.stale)
    const repo = this.deps.gamification
    const [profile, badges, monthXp, controls, ranking, league, tracks] = await Promise.all([
      repo.getProfile(profileId, 'kids'),
      repo.listBadges(profileId, 'kids'),
      repo.sumWeeklyXp('kids', [profileId], month.from, month.to),
      this.deps.parentControls.forChild(profileId),
      bandKnown
        ? repo.listRanking({
            audience: 'kids',
            now,
            limit: 1,
            offset: 0,
            userIds: [profileId],
            period: month,
            band: ageBand.band,
          })
        : null,
      this.league(profileId, weekKey, now),
      this.tracks(profileId),
    ])
    // O padrão do ranking (os pais sem escolha) pela faixa da IDADE (07/12/2026); a posição, na
    // faixa efetiva (a do ranking que a criança vê).
    const shown = bandKnown
      ? parentRankingShown(controls, reading.ageBand)
      : controls.ranking === true
    const unlockedBySlug = new Map(badges.map((badge) => [badge.badgeSlug, badge.unlockedAt]))
    const visible = BADGE_SLUGS.filter(
      (slug) => !HIDDEN_UNTIL_UNLOCKED_BADGES.has(slug) || unlockedBySlug.has(slug),
    )
    const unlocked = visible
      .flatMap((slug) => {
        const at = unlockedBySlug.get(slug)
        return at ? [{ slug, unlockedAt: at }] : []
      })
      .sort((a, b) => b.unlockedAt.getTime() - a.unlockedAt.getTime())
    return {
      profileId,
      ageBand,
      xp: { total: profile?.xp ?? 0, month: monthXp.get(profileId) ?? 0, monthKey },
      coins: { balance: profile?.coinBalance ?? 0 },
      streak: streakView(profile, today),
      lastActivityDate: profile?.lastActivityDate ?? null,
      ranking: {
        bandKnown,
        choice: controls.ranking,
        bandDefault: rankingVisibleByDefault(reading.ageBand),
        shown,
        position: shown ? (ranking?.entries[0]?.position ?? null) : null,
        participants: ranking?.totalParticipants ?? 0,
      },
      league: !shown
        ? { state: 'outside_ranking', weekKey }
        : league.state === 'outside_ranking'
          ? { state: 'not_eligible', weekKey }
          : league,
      tracks,
      badges: {
        unlocked: unlocked.length,
        total: visible.length,
        recent: unlocked.slice(0, SCORECARD_RECENT_BADGES).map((badge) => ({
          slug: badge.slug,
          unlockedAt: badge.unlockedAt.toISOString(),
        })),
      },
    }
  }

  private async band(profileId: string): Promise<LearnerBandReading> {
    const deadline = new AbortController()
    // AbortController + clearTimeout (o `AbortSignal.timeout` de fábrica pendura o `bun test`).
    const timer = setTimeout(() => deadline.abort(), BAND_DEADLINE_MS)
    try {
      const readings = await this.deps.bands.readings([profileId], { signal: deadline.signal })
      return readings.get(profileId) ?? UNKNOWN_LEARNER_BAND_READING
    } finally {
      clearTimeout(timer)
    }
  }

  /**
   * A liga desta semana sem inscrever ninguém (a inscrição é da criança, na primeira leitura): a
   * divisão guardada e a posição na coorte dela (a mesma de `GetLeagueService`). A coorte da semana
   * corrente já tira quem está fora do ranking e quem não tem acesso à vitrine.
   */
  private async league(
    profileId: string,
    weekKey: string,
    now: Date,
  ): Promise<ScorecardLeagueView> {
    const repo = this.deps.gamification
    const membership = await repo.getLeagueMembership(profileId, 'kids', weekKey)
    if (!membership) return { state: 'not_joined', weekKey }
    if (!isLeagueTier(membership.tier)) return { state: 'not_joined', weekKey }
    const cohort = await repo.listLeagueCohort(
      'kids',
      weekKey,
      membership.tier,
      now,
      membership.band,
    )
    // Fora da coorte: o motivo (o ranking desligado ou a conta sem acesso) sai em `execute`.
    if (!cohort.includes(profileId)) return { state: 'outside_ranking', weekKey }
    const { from, to } = weekBoundsUtc(weekKey)
    const xpByUser = await repo.sumWeeklyXp('kids', cohort, from, to)
    return {
      state: 'member',
      weekKey,
      division: membership.tier,
      position: leaguePosition(profileId, xpByUser),
      cohortSize: cohort.length,
    }
  }

  /** As trilhas como a criança vê no Kids, em melhor esforço (a ficha não cai por elas). */
  private async tracks(profileId: string): Promise<AdminLearnerScorecardView['tracks']> {
    const deadline = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const expired = new Promise<'expired'>((resolve) => {
      timer = setTimeout(() => {
        deadline.abort()
        resolve('expired')
      }, TRACKS_DEADLINE_MS)
    })
    const read = this.deps.tracks
      .forChild(profileId, { signal: deadline.signal, assertCurrent: () => {} })
      .then(
        (view) => ({ ok: true as const, view }),
        (error: unknown) => ({ ok: false as const, error }),
      )
    try {
      const outcome = await Promise.race([read, expired])
      if (outcome === 'expired') {
        this.deps.logger?.warn('members.admin_scorecard.tracks_expired', {
          budgetMs: TRACKS_DEADLINE_MS,
        })
        return { state: 'unavailable' }
      }
      if (!outcome.ok) {
        this.deps.logger?.warn('members.admin_scorecard.tracks_unavailable', {
          error: outcome.error instanceof Error ? outcome.error.name : 'unknown',
        })
        return { state: 'unavailable' }
      }
      return { state: 'read', items: scorecardTracks(outcome.view) }
    } finally {
      clearTimeout(timer)
    }
  }
}
