import { and, asc, desc, eq, gte, inArray, isNull, lt, or, type SQLWrapper, sql } from 'drizzle-orm'
import type {
  BandScoreboardPage,
  BandScoreboardQuery,
  BandScoreboardReader,
} from '../../../application/gamification/admin-band-scoreboard.service'
import type { ScorecardLearnerDirectory } from '../../../application/gamification/admin-learner-scorecard.service'
import { LEAGUE_TIERS } from '../../../domain/gamification/league'
import { weekBoundsUtc } from '../../../domain/gamification/missions'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import type { Database } from './db'
import {
  activeAudienceAccessPredicate,
  entitlementInAudience,
  rankingDefaultOn,
  shownInRanking,
} from './general-gamification-access.sql'
import { learnerBandSnapshots } from './learner-band.schema'
import {
  courses,
  entitlements,
  gamificationProfiles,
  leagueMembership,
  parentControls,
  xpEvents,
} from './schema'

/**
 * Trilhas por faixa (U4): as leituras da equipe sobre a gamificação por faixa ("XP e liga" e a ficha
 * da criança). Só leitura.
 *
 * O placar usa a MESMA régua do `listRanking` com `band` e `period` (o ranking que as crianças
 * veem): perfil Kids de cliente (`privileged = false`), conta com acesso à vitrine
 * (`activeAudienceAccessPredicate`), a faixa do retrato guardado e `shownInRanking`; a posição é o
 * `rank()` do XP do período entre quem aparece e ganhou XP nele. Na semana, a posição é a da liga:
 * a mesma coorte do `listLeagueCohort` (semana × divisão × faixa da inscrição, conta com acesso,
 * `shownInRanking`, sem equipe) e o mesmo empate do `GetLeagueService` (competition ranking pelo XP
 * da semana, quem não ganhou nada conta zero). A diferença: aqui também saem as crianças fora do
 * ranking (sem posição), com a escolha dos pais. `tests/db/admin-band-scoreboard` confere as
 * posições contra o `listRanking` e contra a liga.
 */
export class DrizzleAdminBandScoreboardReader
  implements BandScoreboardReader, ScorecardLearnerDirectory
{
  constructor(private readonly db: Database) {}

  async learnerExists(profileId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ profileId: canonicalLearnerProfiles.profileId })
      .from(canonicalLearnerProfiles)
      .where(
        and(
          eq(canonicalLearnerProfiles.profileId, profileId),
          isNull(canonicalLearnerProfiles.deletedAt),
        ),
      )
      .limit(1)
    return Boolean(row)
  }

  async scoreboard(query: BandScoreboardQuery): Promise<BandScoreboardPage> {
    return this.db.transaction(
      async (tx) => {
        const accountsWithEntitlement = tx
          .select({ accountId: entitlements.userId })
          .from(entitlements)
          .leftJoin(courses, entitlementInAudience('kids'))
          .where(activeAudienceAccessPredicate('kids', query.now))
        const bandProfiles = tx
          .select({ profileId: learnerBandSnapshots.profileId })
          .from(learnerBandSnapshots)
          .where(eq(learnerBandSnapshots.band, query.band))
        const periodXp = tx
          .select({
            userId: xpEvents.userId,
            amount: sql<number>`coalesce(sum(${xpEvents.amount}), 0)::int`.as('period_amount'),
          })
          .from(xpEvents)
          .where(
            and(
              eq(xpEvents.audience, 'kids'),
              gte(xpEvents.createdAt, query.period.from),
              lt(xpEvents.createdAt, query.period.to),
              inArray(xpEvents.userId, bandProfiles),
            ),
          )
          .groupBy(xpEvents.userId)
          .as('scoreboard_period_xp')
        // A liga da semana (só no modo semana): a posição de cada inscrito dentro da coorte.
        const week = weekBoundsUtc(query.weekKey)
        const weekMembers = tx
          .select({ userId: leagueMembership.userId })
          .from(leagueMembership)
          .where(
            and(eq(leagueMembership.audience, 'kids'), eq(leagueMembership.weekKey, query.weekKey)),
          )
        const weekXp = tx
          .select({
            userId: xpEvents.userId,
            amount: sql<number>`coalesce(sum(${xpEvents.amount}), 0)::int`.as('week_amount'),
          })
          .from(xpEvents)
          .where(
            and(
              eq(xpEvents.audience, 'kids'),
              gte(xpEvents.createdAt, week.from),
              lt(xpEvents.createdAt, week.to),
              inArray(xpEvents.userId, weekMembers),
            ),
          )
          .groupBy(xpEvents.userId)
          .as('scoreboard_week_xp')
        const cohort = tx
          .select({
            userId: sql<string>`${leagueMembership.userId}`.as('cohort_user_id'),
            leaguePosition:
              sql<number>`(rank() over (partition by ${leagueMembership.tier}, ${leagueMembership.band} order by coalesce(${weekXp.amount}, 0) desc))::int`.as(
                'cohort_position',
              ),
          })
          .from(leagueMembership)
          .leftJoin(
            gamificationProfiles,
            and(
              eq(gamificationProfiles.userId, leagueMembership.userId),
              eq(gamificationProfiles.audience, 'kids'),
            ),
          )
          .leftJoin(weekXp, eq(weekXp.userId, leagueMembership.userId))
          .where(
            and(
              eq(leagueMembership.audience, 'kids'),
              eq(leagueMembership.weekKey, query.weekKey),
              inArray(leagueMembership.accountId, accountsWithEntitlement),
              shownInRanking(leagueMembership.userId, 'kids'),
              or(isNull(gamificationProfiles.userId), eq(gamificationProfiles.privileged, false)),
            ),
          )
          .as('scoreboard_cohort')
        // `shownInRanking` é sempre definido no Kids; o `coalesce` só fecha o tipo.
        const shown = sql<boolean>`coalesce(${shownInRanking(gamificationProfiles.userId, 'kids')}, false)`
        // Uma consulta com junções: as colunas saem com o nome da tabela (sem ambiguidade de
        // `user_id` entre o perfil, as chaves dos pais e a liga).
        const base = tx.$with('scoreboard_base').as(
          tx
            .select({
              profileId: sql<string>`${gamificationProfiles.userId}`.as('sb_profile_id'),
              accountId: sql<string>`${gamificationProfiles.accountId}`.as('sb_account_id'),
              totalXp: sql<number>`${gamificationProfiles.xp}`.as('sb_total_xp'),
              lastActivityDate: sql<string | null>`${gamificationProfiles.lastActivityDate}`.as(
                'sb_last_activity_date',
              ),
              parentChoice: sql<boolean | null>`${parentControls.ranking}`.as('sb_parent_choice'),
              rankingDefault: rankingDefaultOn(gamificationProfiles.userId).as(
                'sb_ranking_default',
              ),
              shown: shown.as('sb_shown'),
              periodXp: sql<number>`coalesce(${periodXp.amount}, 0)::int`.as('sb_period_xp'),
              tier: sql<string | null>`${leagueMembership.tier}`.as('sb_tier'),
              leaguePosition: sql<number | null>`${cohort.leaguePosition}`.as('sb_league_position'),
            })
            .from(gamificationProfiles)
            .leftJoin(parentControls, eq(parentControls.userId, gamificationProfiles.userId))
            .leftJoin(periodXp, eq(periodXp.userId, gamificationProfiles.userId))
            .leftJoin(
              leagueMembership,
              and(
                eq(leagueMembership.userId, gamificationProfiles.userId),
                eq(leagueMembership.audience, 'kids'),
                eq(leagueMembership.weekKey, query.weekKey),
              ),
            )
            .leftJoin(cohort, eq(cohort.userId, gamificationProfiles.userId))
            .where(
              and(
                eq(gamificationProfiles.audience, 'kids'),
                eq(gamificationProfiles.privileged, false),
                inArray(gamificationProfiles.accountId, accountsWithEntitlement),
                inArray(gamificationProfiles.userId, bandProfiles),
              ),
            ),
        )
        // Quem está no ranking da faixa no mês: aparece e ganhou XP (como no `listRanking`).
        const ranked = sql<boolean>`(${base.shown} and ${base.periodXp} > 0)`
        const position =
          query.kind === 'week'
            ? sql<number | null>`case when ${base.shown} then ${base.leaguePosition} else null end`
            : sql<
                number | null
              >`case when ${ranked} then (rank() over (partition by ${ranked} order by ${base.periodXp} desc))::int else null end`
        const board = tx.$with('scoreboard').as(
          tx
            .select({
              profileId: sql<string>`${base.profileId}`.as('profile_id'),
              accountId: sql<string>`${base.accountId}`.as('account_id'),
              totalXp: sql<number>`${base.totalXp}`.as('total_xp'),
              lastActivityDate: sql<string | null>`${base.lastActivityDate}`.as(
                'last_activity_date',
              ),
              parentChoice: sql<boolean | null>`${base.parentChoice}`.as('parent_choice'),
              rankingDefault: sql<boolean>`${base.rankingDefault}`.as('ranking_default'),
              shown: sql<boolean>`${base.shown}`.as('shown'),
              periodXp: sql<number>`${base.periodXp}`.as('period_xp'),
              division: sql<
                string | null
              >`case when ${base.shown} then ${base.tier} else null end`.as('division'),
              position: position.as('position'),
            })
            .from(base),
        )
        const stats = tx.$with('scoreboard_stats').as(
          tx
            .select({
              inBand: sql<number>`count(*)::int`.as('in_band'),
              shownCount: sql<number>`(count(*) filter (where ${board.shown}))::int`.as(
                'shown_count',
              ),
              hiddenByFamily:
                sql<number>`(count(*) filter (where not ${board.shown} and ${board.parentChoice} = false))::int`.as(
                  'hidden_by_family',
                ),
              hiddenByBandDefault:
                sql<number>`(count(*) filter (where not ${board.shown} and ${board.parentChoice} is distinct from false))::int`.as(
                  'hidden_by_band_default',
                ),
              inLeague:
                sql<number>`(count(*) filter (where ${board.division} is not null))::int`.as(
                  'in_league',
                ),
              leagueDivisions: sql<number>`(count(distinct ${board.division}))::int`.as(
                'league_divisions',
              ),
            })
            .from(board),
        )
        // Primeiro o ranking (pela posição, como a lista das crianças: XP desc e id), depois quem
        // está sem posição (fora do ranking ou sem XP no período), pelo XP do período. Na semana, a
        // posição é por divisão: a divisão mais alta primeiro.
        const tierOrder = sql.raw(`array[${LEAGUE_TIERS.map((tier) => `'${tier}'`).join(',')}]`)
        const divisionFirst = (division: SQLWrapper) =>
          query.kind === 'week'
            ? [sql`array_position(${tierOrder}, ${division}) desc nulls last`]
            : []
        const pageOrder = [
          sql`${board.position} is null`,
          ...divisionFirst(board.division),
          asc(board.position),
          desc(board.periodXp),
          asc(board.profileId),
        ]
        const page = tx.$with('scoreboard_page').as(
          tx
            .select({
              rowProfileId: sql<string>`${board.profileId}`.as('row_profile_id'),
              rowAccountId: sql<string>`${board.accountId}`.as('row_account_id'),
              rowTotalXp: sql<number>`${board.totalXp}`.as('row_total_xp'),
              rowLastActivityDate: sql<string | null>`${board.lastActivityDate}`.as(
                'row_last_activity_date',
              ),
              rowParentChoice: sql<boolean | null>`${board.parentChoice}`.as('row_parent_choice'),
              rowRankingDefault: sql<boolean>`${board.rankingDefault}`.as('row_ranking_default'),
              rowShown: sql<boolean>`${board.shown}`.as('row_shown'),
              rowPeriodXp: sql<number>`${board.periodXp}`.as('row_period_xp'),
              rowDivision: sql<string | null>`${board.division}`.as('row_division'),
              rowPosition: sql<number | null>`${board.position}`.as('row_position'),
            })
            .from(board)
            .orderBy(...pageOrder)
            .limit(query.limit)
            .offset(query.offset),
        )
        const rows = await tx
          .with(base, board, stats, page)
          .select({
            inBand: stats.inBand,
            shownCount: stats.shownCount,
            hiddenByFamily: stats.hiddenByFamily,
            hiddenByBandDefault: stats.hiddenByBandDefault,
            inLeague: stats.inLeague,
            leagueDivisions: stats.leagueDivisions,
            profileId: page.rowProfileId,
            accountId: page.rowAccountId,
            totalXp: page.rowTotalXp,
            lastActivityDate: page.rowLastActivityDate,
            parentChoice: page.rowParentChoice,
            rankingDefault: page.rowRankingDefault,
            shown: page.rowShown,
            periodXp: page.rowPeriodXp,
            division: page.rowDivision,
            position: page.rowPosition,
          })
          .from(stats)
          .leftJoin(page, sql<boolean>`true`)
          .orderBy(
            sql`${page.rowPosition} is null`,
            ...divisionFirst(page.rowDivision),
            asc(page.rowPosition),
            desc(page.rowPeriodXp),
            asc(page.rowProfileId),
          )
        const first = rows[0]
        if (!first) throw new Error('PostgreSQL não devolveu as contagens do placar da faixa')
        return {
          counts: {
            inBand: first.inBand,
            shown: first.shownCount,
            hiddenByFamily: first.hiddenByFamily,
            hiddenByBandDefault: first.hiddenByBandDefault,
            inLeague: first.inLeague,
            leagueDivisions: first.leagueDivisions,
          },
          rows: rows.flatMap((row) =>
            row.profileId && row.accountId
              ? [
                  {
                    profileId: row.profileId,
                    accountId: row.accountId,
                    position: row.position,
                    periodXp: Number(row.periodXp ?? 0),
                    totalXp: Number(row.totalXp ?? 0),
                    parentChoice: row.parentChoice,
                    rankingDefault: Boolean(row.rankingDefault),
                    shown: Boolean(row.shown),
                    division: row.division,
                    lastActivityDate: row.lastActivityDate,
                  },
                ]
              : [],
          ),
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
