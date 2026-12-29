/** Compatibilidade de regras antigas no harness HTTP. Não qualifica população, Auth ou SQL atuais.
 * O caminho produtivo completo tem provas próprias em tests/db/current-ranking.test.ts.
 */
import { isTeamRole } from '@sistemazero/core/identity'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { CurrentRankingService } from '../../src/application/gamification/current-ranking.service'
import type { GetLeagueService } from '../../src/application/gamification/get-league.service'
import type { GetRankingLeaderboardService } from '../../src/application/gamification/get-ranking-leaderboard.service'
export function legacyRankingProtocolFixture(input: {
  league: GetLeagueService
  ranking: GetRankingLeaderboardService
  roleOf: (id: string) => string
}): Pick<CurrentRankingService, 'monthly' | 'league' | 'publicPosition'> {
  const subject = (actor: LearningDeliveryActor) =>
    actor.kind === 'learner_profile'
      ? { id: actor.actor.profileId, accountId: actor.actor.userId }
      : { id: actor.accountId, accountId: actor.accountId }
  return {
    publicPosition: async (actor, targetId) => {
      const owner = subject(actor)
      try {
        const ranking = await input.ranking.execute(owner.id, owner.accountId, {
          audience: 'kids',
          limit: 100,
          privileged: isTeamRole(input.roleOf(owner.id)),
        })
        const row = ranking.items.find((row) => row.profileId === targetId)
        return row ? { position: row.position, totalStudents: ranking.total } : null
      } catch {
        return null
      }
    },
    monthly: async (actor, query) => {
      const owner = subject(actor)
      return input.ranking.execute(owner.id, owner.accountId, {
        ...query,
        audience: query.audience ?? 'adult',
        privileged: isTeamRole(input.roleOf(owner.id)),
      })
    },
    league: async (actor, audience) => {
      const owner = subject(actor)
      return input.league.execute(
        owner.id,
        owner.accountId,
        audience ?? 'kids',
        isTeamRole(input.roleOf(owner.id)),
      )
    },
  }
}
