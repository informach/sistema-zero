import type { CourseAudience } from '../../domain/course/course'
import {
  assignDailyMissions,
  assignMonthlyMissions,
  assignWeeklyMissions,
  type MissionAccessPredicate,
  type MissionDef,
  missionSourceTypes,
  monthlyPeriodKey,
  periodBoundsFor,
  periodKeyFor,
  weeklyPeriodKey,
} from '../../domain/gamification/missions'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { MissionsMeView, MissionView } from '../mappers/views'

/** Projeção e atribuição compartilhadas; o chamador qualifica identidade/comércio e seus leitores. */
export async function readMissionShelf(input: {
  userId: string
  audience: CourseAudience
  today: string
  hasAccess: MissionAccessPredicate
  freeCreation: boolean
  communityAvailable: boolean
  courseSlugs: string[]
  repo: Pick<
    GamificationRepository,
    'listContentMissionOpportunities' | 'listClaimedMissions' | 'countEventsInPeriod'
  >
}): Promise<MissionsMeView> {
  const {
      userId,
      audience,
      today,
      hasAccess,
      freeCreation,
      communityAvailable,
      courseSlugs,
      repo,
    } = input,
    weekKey = weeklyPeriodKey(today),
    monthKey = monthlyPeriodKey(today)
  const daily = assignDailyMissions(userId, today, hasAccess)
  const weekly = assignWeeklyMissions(userId, weekKey, hasAccess)
  const monthly = assignMonthlyMissions(userId, monthKey, hasAccess)
  const opportunities = await repo.listContentMissionOpportunities(userId, audience, courseSlugs)
  const claimed = await repo.listClaimedMissions(userId, audience, [today, weekKey, monthKey])

  const build = async (m: MissionDef): Promise<MissionView | null> => {
    const { from, to } = periodBoundsFor(m, today)
    const periodKey = periodKeyFor(m, today)
    const count = await repo.countEventsInPeriod(
      userId,
      audience,
      missionSourceTypes(m.goalType),
      from,
      to,
    )
    const remaining = opportunities.get(m.goalType)
    // Filter AFTER assignment so earning a rank never reshuffles in-progress missions.
    // Completed/claimed legacy missions remain redeemable even if eligibility changes.
    if (
      (((!freeCreation || !communityAvailable) &&
        (m.goalType === 'studio_published' || m.goalType === 'studio_remix')) ||
        (!communityAvailable && m.goalType === 'mural_comment')) &&
      count < m.target &&
      !claimed.has(`${m.slug}:${periodKey}`)
    )
      return null
    if (
      typeof remaining === 'number' &&
      count + remaining < m.target &&
      !claimed.has(`${m.slug}:${periodKey}`)
    )
      return null
    const progress = Math.min(count, m.target)
    return {
      slug: m.slug,
      cadence: m.cadence,
      goalType: m.goalType,
      target: m.target,
      progress,
      completed: count >= m.target,
      claimed: claimed.has(`${m.slug}:${periodKey}`),
      rewardXp: m.rewardXp,
      rewardCoins: m.rewardCoins,
      periodKey,
    }
  }

  const dailyViews: (MissionView | null)[] = [],
    weeklyViews: (MissionView | null)[] = [],
    monthlyViews: (MissionView | null)[] = []
  for (const mission of daily) dailyViews.push(await build(mission))
  for (const mission of weekly) weeklyViews.push(await build(mission))
  for (const mission of monthly) monthlyViews.push(await build(mission))
  const available = (mission: MissionView | null): mission is MissionView => mission !== null
  return {
    ...(audience === 'adult' ? { audience: 'adult' as const } : {}),
    daily: dailyViews.filter(available),
    weekly: weeklyViews.filter(available),
    monthly: monthlyViews.filter(available),
  }
}
