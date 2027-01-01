import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { parentRankingShown } from '@sistemazero/core/parent-controls'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { CurrentCohortEvidence } from '../../../domain/gamification/current-cohort'
import type {
  CurrentLeagueState,
  CurrentRankingAges,
  CurrentRankingRow,
} from '../../../domain/gamification/current-ranking'
import { localDateSaoPaulo } from '../../../domain/gamification/gamification'
import {
  RankingHiddenByParentError,
  RankingNotInPlanError,
} from '../../../domain/gamification/gamification.errors'
import { isLeagueTier, type LeagueTier } from '../../../domain/gamification/league'
import {
  monthBoundsUtc,
  weekBoundsUtc,
  weeklyPeriodKey,
} from '../../../domain/gamification/missions'
import type { CurrentRankingStore } from '../../../domain/ports/current-ranking.port'
import type { QualifiedCohortRead } from '../../../domain/ports/gamification-cohort.port'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import type { Database } from './db'
import { DrizzleGamificationCohortRepository } from './gamification-cohort.repository'
import {
  type CohortDomainOriginsReader,
  type CohortReadTransaction,
  withQualifiedGamificationCohortOn,
} from './gamification-cohort-read'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import { withLearningStorageRead } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { withPrivateLearningStorage } from './private-learning-storage'
import { adultProfiles, avatarConfigs, leagueMembership, parentControls, xpEvents } from './schema'
import {
  initializeEmptySubjectDomainOn,
  readAvailablePersonaOriginsOn,
  requireSubjectDomainOriginOn,
} from './subject-domain-origin'

/** Calcula na mesma RR que revalida população/proveniência/licença; não reabre leitores legados. */
export class DrizzleCurrentRankingRepository
  extends DrizzleGamificationCohortRepository
  implements CurrentRankingStore
{
  constructor(
    db: Database,
    origins: CohortDomainOriginsReader,
    private readonly clock: () => Date,
  ) {
    super(db, origins)
  }
  private async roster(
    tx: CohortReadTransaction,
    evidence: CurrentCohortEvidence,
    ages: CurrentRankingAges,
    facts: QualifiedCohortRead,
    beforeSql: () => Promise<void>,
  ) {
    ages.assertFor(evidence)
    if (!facts.viewer.eligible) throw new RankingNotInPlanError()
    const viewer = evidence.window.viewer,
      ownId =
        viewer.identity.kind === 'learner_profile'
          ? viewer.identity.profileId
          : viewer.identity.accountId
    const band = ages.viewerBand
    const eligible = facts.participants
      .filter((row) => row.state === 'eligible')
      .map((row) =>
        row.target.identity.kind === 'learner_profile'
          ? row.target.identity.profileId
          : row.target.identity.accountId,
      )
    // Só a liga admite a primeira entrada com zero XP. No mês até a própria
    // pontuação tem de vir da população comprovada, nunca só do ID da sessão.
    const ids =
      evidence.capture.scope.kind === 'ranking' ? eligible : [...new Set([...eligible, ownId])]
    if (viewer.identity.kind === 'adult_account') return { ownId, ids }
    const controls = new Map<string, boolean | null>()
    const profilesToCheck = ids.includes(ownId) ? ids : [...ids, ownId]
    for (let start = 0; start < profilesToCheck.length; start += 200) {
      await beforeSql()
      const rows = await tx
        .select({ id: parentControls.userId, ranking: parentControls.ranking })
        .from(parentControls)
        .where(inArray(parentControls.userId, profilesToCheck.slice(start, start + 200)))
      for (const row of rows) controls.set(row.id, row.ranking)
    }
    if (!parentRankingShown({ ranking: controls.get(ownId) ?? null }, band))
      throw new RankingHiddenByParentError()
    if (band === null) return evidence.window.fail()
    const scope = evidence.capture.scope
    if (
      scope.kind === 'league' &&
      scope.weekKey !== weeklyPeriodKey(localDateSaoPaulo(new Date(evidence.assertCurrent())))
    )
      return { ownId, ids }
    return {
      ownId,
      ids: ids.filter(
        (id) =>
          ages.bandOf(id) === band &&
          parentRankingShown({ ranking: controls.get(id) ?? null }, ages.bandOf(id)),
      ),
    }
  }
  private async qualified<T>(
    evidence: CurrentCohortEvidence,
    ages: CurrentRankingAges,
    action: (
      tx: CohortReadTransaction,
      roster: { ownId: string; ids: string[] },
      beforeSql: () => Promise<void>,
    ) => Promise<T>,
    write = false,
  ) {
    return this.run(
      evidence.window,
      (tx, beforeSql) =>
        withQualifiedGamificationCohortOn(tx, evidence, this.origins, beforeSql, async (facts) =>
          action(tx, await this.roster(tx, evidence, ages, facts, beforeSql), beforeSql),
        ),
      write,
      evidence.capture.scope,
    )
  }
  private async scores(
    tx: CohortReadTransaction,
    evidence: CurrentCohortEvidence,
    ids: string[],
    period: { from: Date; to: Date },
    beforeSql: () => Promise<void>,
  ) {
    const result = new Map(ids.map((id) => [id, 0])),
      audience = evidence.capture.scope.audience
    for (let start = 0; start < ids.length; start += 200) {
      const batch = ids.slice(start, start + 200)
      await beforeSql()
      const rows = await tx.execute<{ id: string; xp: number }>(
        sql`select ${xpEvents.userId} as id, coalesce(sum(${xpEvents.amount}),0)::int as xp from ${xpEvents} where ${xpEvents.audience}=${audience} and ${xpEvents.userId} in (${sql.join(
          batch.map((id) => sql`${id}::uuid`),
          sql`, `,
        )}) and ${xpEvents.createdAt}>=${period.from.toISOString()}::timestamptz and ${xpEvents.createdAt}<${period.to.toISOString()}::timestamptz ${evidence.capture.xpSnapshot ? sql`and pg_visible_in_snapshot(${xpEvents.transactionId}, ${evidence.capture.xpSnapshot}::pg_snapshot)` : sql``} group by ${xpEvents.userId}`,
      )
      for (const row of rows) result.set(row.id, Number(row.xp))
    }
    return result
  }
  private ranked(scores: Map<string, number>): CurrentRankingRow[] {
    let previous: number | null = null,
      rank = 0
    return [...scores]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([userId, xp], index) => {
        if (xp !== previous) {
          rank = index + 1
          previous = xp
        }
        return { userId, xp, position: rank, photoUrl: null, division: null }
      })
  }
  private async decorate(
    tx: CohortReadTransaction,
    evidence: CurrentCohortEvidence,
    rows: CurrentRankingRow[],
    beforeSql: () => Promise<void>,
  ) {
    if (!rows.length) return
    const viewer = evidence.window.viewer,
      audience = evidence.capture.scope.audience,
      targets = new Map(
        evidence.capture.candidates.map((row) => [
          row.target.identity.kind === 'learner_profile'
            ? row.target.identity.profileId
            : row.target.identity.accountId,
          row.target,
        ]),
      )
    targets.set(
      viewer.identity.kind === 'learner_profile'
        ? viewer.identity.profileId
        : viewer.identity.accountId,
      { identity: viewer.identity, generationCreatedAt: viewer.generationCreatedAt },
    )
    for (let start = 0; start < rows.length; start += 200) {
      const batch = rows.slice(start, start + 200),
        ids = [...new Set(batch.map((row) => row.userId))]
      const keys = ids.map((id) => {
        const identity = targets.get(id)!.identity
        return {
          physicalAudience: audience,
          userId: id,
          accountId:
            identity.kind === 'learner_profile'
              ? identity.creatorAccountSnapshotId
              : identity.accountId,
        }
      })
      const origins = await readAvailablePersonaOriginsOn(tx, keys, beforeSql)
      const proven = origins.filter(
        (origin) =>
          JSON.stringify(origin.target) === JSON.stringify(targets.get(origin.key.userId)),
      )
      const photos = new Map<string, string | null>()
      if (proven.length) {
        await beforeSql()
        const avatars = await tx
          .select({ id: avatarConfigs.userId, photoUrl: avatarConfigs.photoUrl })
          .from(avatarConfigs)
          .where(
            and(
              eq(avatarConfigs.audience, audience),
              sql`(${sql.join(
                proven.map(
                  (origin) =>
                    sql`(${avatarConfigs.userId}=${origin.key.userId}::uuid and ${avatarConfigs.accountId} is not distinct from ${origin.key.accountId}::uuid)`,
                ),
                sql` or `,
              )})`,
            ),
          )
        for (const avatar of avatars) photos.set(avatar.id, avatar.photoUrl)
      }
      await beforeSql()
      const divisions = await tx
        .select({ id: leagueMembership.userId, tier: leagueMembership.tier })
        .from(leagueMembership)
        .where(
          and(
            eq(leagueMembership.audience, audience),
            eq(
              leagueMembership.weekKey,
              weeklyPeriodKey(localDateSaoPaulo(new Date(evidence.assertCurrent()))),
            ),
            inArray(leagueMembership.userId, ids),
          ),
        )
      const tiers = new Map(
        divisions.map((row) => [row.id, isLeagueTier(row.tier) ? row.tier : null]),
      )
      let publicIds = new Set<string>()
      if (audience === 'adult') {
        await beforeSql()
        const publicProfiles = await tx
          .select({ id: adultProfiles.userId })
          .from(adultProfiles)
          .where(and(eq(adultProfiles.publicEnabled, true), inArray(adultProfiles.userId, ids)))
        publicIds = new Set(publicProfiles.map((row) => row.id))
      }
      for (const row of batch) {
        row.photoUrl = photos.get(row.userId) ?? null
        row.division = tiers.get(row.userId) ?? null
        row.publicProfileEligible =
          audience === 'kids' || proven.some((origin) => origin.key.userId === row.userId)
        row.publicProfileEnabled = publicIds.has(row.userId)
      }
    }
  }
  monthly(
    evidence: CurrentCohortEvidence,
    ages: CurrentRankingAges,
    input: {
      monthKey: string
      limit: number
      targetUserId?: string
      after?: { xp: number; userId: string }
    },
  ) {
    if (
      evidence.capture.scope.kind !== 'ranking' ||
      evidence.capture.scope.monthKey !== input.monthKey
    )
      return evidence.window.fail()
    return this.qualified(evidence, ages, async (tx, roster, beforeSql) => {
      const scores = await this.scores(
        tx,
        evidence,
        roster.ids,
        monthBoundsUtc(input.monthKey),
        beforeSql,
      )
      const ranked = this.ranked(new Map([...scores].filter(([, xp]) => xp > 0)))
      const page = input.after
        ? ranked.filter(
            (row) =>
              row.xp < input.after!.xp ||
              (row.xp === input.after!.xp && row.userId > input.after!.userId),
          )
        : ranked
      await this.decorate(
        tx,
        evidence,
        [...page.slice(0, input.limit), ...ranked.filter((row) => row.userId === roster.ownId)],
        beforeSql,
      )
      return {
        items: page.slice(0, input.limit),
        me: ranked.find((row) => row.userId === roster.ownId) ?? null,
        target: input.targetUserId
          ? (ranked.find((row) => row.userId === input.targetUserId) ?? null)
          : null,
        total: ranked.length,
        hasMore: page.length > input.limit,
      }
    })
  }
  league(
    evidence: CurrentCohortEvidence,
    ages: CurrentRankingAges,
    historicalBand?: AgeBand | null,
  ) {
    return this.qualified(evidence, ages, async (tx, roster, beforeSql) => {
      const scope = evidence.capture.scope
      if (scope.kind !== 'league') return evidence.window.fail()
      const currentWeek = weeklyPeriodKey(localDateSaoPaulo(new Date(evidence.assertCurrent())))
      // O board atual não pode virar fechamento histórico quando a semana muda durante a consulta.
      if (scope.weekKey !== currentWeek && historicalBand === undefined)
        return evidence.window.fail()
      let ids = roster.ids
      // A faixa histórica ainda decide o fechamento da semana; a idade atual estreita a seleção de pares.
      if (scope.weekKey !== currentWeek && historicalBand !== undefined) {
        await beforeSql()
        const members = await tx
          .select({ id: leagueMembership.userId })
          .from(leagueMembership)
          .where(
            and(
              eq(leagueMembership.audience, scope.audience),
              eq(leagueMembership.weekKey, scope.weekKey),
              eq(leagueMembership.tier, scope.tier),
              sql`${leagueMembership.band} is not distinct from ${historicalBand}`,
            ),
          )
        const selected = new Set(members.map((row) => row.id))
        ids = ids.filter((id) => selected.has(id) || id === roster.ownId)
      }
      const rows = this.ranked(
        await this.scores(tx, evidence, ids, weekBoundsUtc(scope.weekKey), beforeSql),
      )
      if (scope.weekKey === currentWeek) await this.decorate(tx, evidence, rows, beforeSql)
      return { rows, myPosition: rows.find((row) => row.userId === roster.ownId)?.position ?? 1 }
    })
  }
  async ownLeagueState(
    viewer: CurrentLearningActorContext,
    weekKey: string,
  ): Promise<CurrentLeagueState | null> {
    const context = LearningCreationContext.capture(viewer, this.clock),
      owner = learningSubjectCoordinates(viewer.identity),
      audience = viewer.identity.kind === 'learner_profile' ? 'kids' : 'adult'
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(
        this.db,
        context.storage,
        this.clock,
        async (tx, _identity, budget) => {
          await qualifyCreationSubjectGeneration(tx, context, false, budget, 'gamification')
          await budget()
          const rows = await tx
            .select({
              weekKey: leagueMembership.weekKey,
              tier: leagueMembership.tier,
              band: leagueMembership.band,
            })
            .from(leagueMembership)
            .where(
              and(
                eq(leagueMembership.userId, owner.userId),
                eq(leagueMembership.audience, audience),
                sql`${leagueMembership.accountId} is not distinct from ${owner.accountId}`,
                sql`${leagueMembership.weekKey} <= ${weekKey}`,
              ),
            )
            .orderBy(desc(leagueMembership.weekKey))
            .limit(1)
          const row = rows[0]
          context.assertCurrent()
          if (!row) return null
          if (!isLeagueTier(row.tier)) throw new Error('Divisão inválida.')
          return { ...row, tier: row.tier }
        },
      ),
    )
  }
  enroll(evidence: CurrentCohortEvidence, ages: CurrentRankingAges, tier: LeagueTier) {
    return this.qualified(
      evidence,
      ages,
      async (tx, _roster, beforeSql) => {
        const scope = evidence.capture.scope,
          viewer = evidence.window.viewer,
          context = LearningCreationContext.capture(viewer, this.clock),
          owner = learningSubjectCoordinates(viewer.identity)
        if (
          scope.kind !== 'league' ||
          scope.tier !== tier ||
          scope.weekKey !== weeklyPeriodKey(localDateSaoPaulo(new Date(evidence.assertCurrent())))
        )
          return evidence.window.fail()
        if (viewer.identity.kind === 'learner_profile') {
          const identity = viewer.identity
          await lockCanonicalLearnerProfile(
            tx,
            identity.creatorAccountSnapshotId === null
              ? { ...identity, authCreatedAtUTC6: viewer.generationCreatedAt }
              : {
                  profileId: identity.profileId,
                  creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
                },
            new Date(evidence.assertCurrent()),
            beforeSql,
          )
        } else {
          await beforeSql()
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${owner.userId}`},0))`,
          )
          await beforeSql()
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${owner.userId}`},0))`,
          )
          await beforeSql()
          await assertAdultNamespaceOpen(tx, owner.userId)
        }
        await qualifyCreationSubjectGeneration(tx, context, true, beforeSql, 'gamification')
        await initializeEmptySubjectDomainOn(tx, context, 'gamification', beforeSql)
        await requireSubjectDomainOriginOn(tx, context, 'gamification', beforeSql)
        await beforeSql()
        await tx
          .insert(leagueMembership)
          .values({
            id: randomUUID(),
            userId: owner.userId,
            accountId: owner.accountId,
            institutionOriginSha256:
              viewer.identity.kind === 'learner_profile' &&
              viewer.identity.creatorAccountSnapshotId === null
                ? institutionalProfileProvenance(viewer.identity, viewer.generationCreatedAt)
                    .institutionOriginSha256
                : null,
            audience: scope.audience,
            weekKey: scope.weekKey,
            tier,
            band: ages.viewerBand,
            createdAt: new Date(evidence.assertCurrent()),
          })
          .onConflictDoNothing({
            target: [leagueMembership.userId, leagueMembership.audience, leagueMembership.weekKey],
          })
        await beforeSql()
        const [row] = await tx
          .select({
            weekKey: leagueMembership.weekKey,
            tier: leagueMembership.tier,
            band: leagueMembership.band,
          })
          .from(leagueMembership)
          .where(
            and(
              eq(leagueMembership.userId, owner.userId),
              eq(leagueMembership.audience, scope.audience),
              eq(leagueMembership.weekKey, scope.weekKey),
              sql`${leagueMembership.accountId} is not distinct from ${owner.accountId}`,
            ),
          )
          .limit(1)
        if (!row || !isLeagueTier(row.tier)) return evidence.window.fail()
        return { ...row, tier: row.tier }
      },
      true,
    )
  }
}
