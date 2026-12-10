import type { CourseAudience } from '../../domain/course/course'
import {
  MissionNotCompletedError,
  MissionNotFoundError,
} from '../../domain/gamification/gamification.errors'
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
import type { MissionClaimView } from '../mappers/views'

/** Atribuição, recontagem e projeção originais; a transação/identidade pertencem ao chamador. */
export async function claimAssignedMissionReward(input: {
  repo: Pick<GamificationRepository, 'countEventsInPeriod' | 'claimMission'>
  userId: string
  audience: CourseAudience
  mission: MissionDef
  today: string
  hasAccess: MissionAccessPredicate
  now: () => Date
}): Promise<MissionClaimView> {
  const { repo, userId, audience, mission, today, hasAccess } = input,
    assigned =
      mission.cadence === 'daily'
        ? assignDailyMissions(userId, today, hasAccess)
        : mission.cadence === 'monthly'
          ? assignMonthlyMissions(userId, monthlyPeriodKey(today), hasAccess)
          : assignWeeklyMissions(userId, weeklyPeriodKey(today), hasAccess)
  if (!assigned.some((item) => item.slug === mission.slug)) throw new MissionNotFoundError()
  const { from, to } = periodBoundsFor(mission, today),
    count = await repo.countEventsInPeriod(
      userId,
      audience,
      missionSourceTypes(mission.goalType),
      from,
      to,
    )
  if (count < mission.target) throw new MissionNotCompletedError()
  const result = await repo.claimMission({
    userId,
    audience,
    missionSlug: mission.slug,
    periodKey: periodKeyFor(mission, today),
    rewardXp: mission.rewardXp,
    rewardCoins: mission.rewardCoins,
    today,
    now: input.now(),
  })
  return {
    claimed: result.claimed,
    xpAwarded: result.xpAwarded,
    coinsAwarded: result.coinsAwarded,
    coinBalance: result.coinBalance,
  }
}
