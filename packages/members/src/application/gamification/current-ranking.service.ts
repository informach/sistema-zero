import type { ProfileAgeBandsResponse } from '@sistemazero/core/age-bands'
import { IdentityUuidSchema, isTeamRole } from '@sistemazero/core/identity'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import type { CourseAudience } from '../../domain/course/course'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { CohortScope, CurrentCohortEvidence } from '../../domain/gamification/current-cohort'
import {
  CurrentRankingAges,
  cohortProfileIds,
  currentRankingSubjectKey,
  RankingCohortChangedError,
} from '../../domain/gamification/current-ranking'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import {
  DEFAULT_LEAGUE_TIER,
  promotionCount,
  relegationCount,
  resolveTier,
} from '../../domain/gamification/league'
import { monthlyPeriodKey, weeklyPeriodKey } from '../../domain/gamification/missions'
import type { ProfileIdentity } from '../../domain/ports/auth-gateway.port'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { CurrentRankingStore } from '../../domain/ports/current-ranking.port'
import type { ProfileAgeBandSource } from '../../domain/ports/learner-band-sources.port'
import type { RankingCursorCodec } from '../../domain/ports/ranking-cursor.port'
import {
  anonymizeSelfOnly,
  type RankingSelfOnlyReader,
  readSelfOnly,
} from '../../domain/ports/ranking-self-only.port'
import { ValidationError } from '../../domain/shared/errors'
import type { LeagueMeView, RankingLeaderboardView } from '../mappers/views'
import type { PrepareCurrentCohortService } from './prepare-current-cohort.service'

/** Posições só saem da coorte completa revalidada; o histórico/XP próprio permanece independente. */
export class CurrentRankingService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      prepare: PrepareCurrentCohortService
      store: CurrentRankingStore
      ages: ProfileAgeBandSource
      cursors: RankingCursorCodec
      identities?: (
        ids: string[],
        audience: CourseAudience,
      ) => Promise<ReadonlyMap<string, ProfileIdentity>>
      /**
       * Quem fica sem nome nem foto para os outros. Só o adulto passa por aqui: quem nunca escolheu
       * não aparece (16/12/2026). Sem leitor, o adulto fica de fora (o padrão dele).
       */
      selfOnly?: RankingSelfOnlyReader
      clock: () => Date
    },
  ) {}
  private async viewer(
    input: LearningDeliveryActor,
    presentation?: CourseAudience,
    signal?: AbortSignal,
  ) {
    const actor = LearningDeliveryActorSchema.parse(input),
      viewer = await this.deps.actors.resolve(actor, signal)
    viewer.assertCurrent()
    if (JSON.stringify(actor) !== JSON.stringify(viewer.actor)) throw new AccessDeniedError()
    const audience: CourseAudience = viewer.identity.kind === 'learner_profile' ? 'kids' : 'adult'
    if (
      (presentation && presentation !== audience) ||
      (viewer.identity.kind === 'adult_account' && isTeamRole(viewer.currentRole))
    )
      throw new AccessDeniedError()
    return { viewer, audience }
  }
  private async prepare(
    viewer: CurrentLearningActorContext,
    scope: CohortScope,
    budget?: { validUntil?: string; signal?: AbortSignal },
  ) {
    const evidence = await this.deps.prepare.prepare(viewer, scope, budget),
      ids = cohortProfileIds(evidence),
      frames: ProfileAgeBandsResponse[] = []
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), evidence.window.remainingMs)
    try {
      const batches: string[][] = []
      for (let start = 0; start < ids.length; start += 100)
        batches.push(ids.slice(start, start + 100))
      let next = 0
      const work = async () => {
        while (next < batches.length) {
          const index = next++,
            asked = batches[index]!
          const frame = await this.deps.ages.read(asked, controller.signal)
          evidence.assertCurrent()
          if (
            !frame ||
            frame.bands.length !== asked.length ||
            frame.bands.some((row, i) => row.profileId !== asked[i])
          )
            return evidence.window.fail()
          frames[index] = frame
        }
      }
      const workers = Array.from({ length: Math.min(4, batches.length) }, work)
      try {
        await Promise.all(workers)
      } catch {
        controller.abort()
        await Promise.allSettled(workers)
        return evidence.window.fail()
      }
      return { evidence, ages: CurrentRankingAges.accept(evidence, frames) }
    } finally {
      clearTimeout(timer)
    }
  }
  private async names(evidence: CurrentCohortEvidence, ids: string[]) {
    const result = new Map<string, ProfileIdentity>()
    const source = this.deps.identities
    if (!source || evidence.window.remainingMs < 450) return result
    // Enriquecimento limitado; nunca muda a população já qualificada ou expõe IDs sem opt-in.
    for (let start = 0; start < ids.length; start += 100) {
      if (evidence.window.remainingMs < 450) break
      try {
        for (const [id, value] of await source(
          ids.slice(start, start + 100),
          evidence.capture.scope.audience,
        ))
          if (ids.includes(id)) result.set(id, value)
      } catch {}
      evidence.assertCurrent()
    }
    return result
  }
  /** Os adultos (fora a própria pessoa) que não aparecem para os outros; a criança não passa aqui. */
  private async hiddenAdults(
    audience: CourseAudience,
    ids: readonly string[],
    ownId: string,
  ): Promise<ReadonlySet<string>> {
    if (audience !== 'adult') return new Set()
    return readSelfOnly(
      this.deps.selfOnly,
      [...new Set(ids)].filter((id) => id !== ownId),
      'adult_account',
    )
  }
  private scopeKey(viewer: CurrentLearningActorContext) {
    return currentRankingSubjectKey(viewer.identity, viewer.generationCreatedAt)
  }
  async monthly(
    actor: LearningDeliveryActor,
    input: {
      audience?: CourseAudience
      limit: number
      cursor?: string
      expectedSubjectKey?: string
      validUntil?: string
      signal?: AbortSignal
    },
  ): Promise<RankingLeaderboardView> {
    const { viewer, audience } = await this.viewer(actor, input.audience, input.signal),
      cursor = input.cursor ? this.deps.cursors.decode(input.cursor) : null
    if (input.expectedSubjectKey && input.expectedSubjectKey !== this.scopeKey(viewer))
      throw new RankingCohortChangedError()
    if (
      input.cursor &&
      (!cursor || cursor.audience !== audience || cursor.viewerUserId !== this.scopeKey(viewer))
    )
      throw new ValidationError('Este placar mudou. Abra o ranking novamente.')
    const monthKey =
      cursor?.monthKey ?? monthlyPeriodKey(localDateSaoPaulo(new Date(viewer.assertCurrent())))
    const { evidence, ages } = await this.prepare(
        viewer,
        {
          kind: 'ranking',
          monthKey,
          audience,
          xpSnapshot: cursor ? { kind: 'replay', value: cursor.snapshot } : { kind: 'capture' },
        },
        { validUntil: input.validUntil, signal: input.signal },
      ),
      band = ages.viewerBand
    if (cursor && cursor.band !== band) throw new RankingCohortChangedError()
    const result = await this.deps.store.monthly(evidence, ages, {
      monthKey,
      limit: input.limit,
      ...(cursor ? { after: { xp: cursor.xp, userId: cursor.userId } } : {}),
    })
    evidence.assertCurrent()
    const identities = await this.names(evidence, [
      ...new Set([...result.items, ...(result.me ? [result.me] : [])].map((row) => row.userId)),
    ])
    const viewerId =
      viewer.identity.kind === 'learner_profile'
        ? viewer.identity.profileId
        : viewer.identity.accountId
    const hidden = await this.hiddenAdults(
      audience,
      [...result.items, ...(result.me ? [result.me] : [])].map((row) => row.userId),
      viewerId,
    )
    evidence.assertCurrent()
    const peerProfiles = band !== 'faisca' && band !== 'explorador'
    const view = (row: (typeof result.items)[number]) => ({
      position: row.position,
      xp: row.xp,
      isMe:
        row.userId ===
        (viewer.identity.kind === 'learner_profile'
          ? viewer.identity.profileId
          : viewer.identity.accountId),
      firstName:
        audience === 'kids' ||
        (row.publicProfileEligible &&
          identities.get(row.userId)?.public &&
          row.publicProfileEnabled === true)
          ? (identities.get(row.userId)?.firstName ?? null)
          : null,
      photoUrl:
        audience === 'kids' ||
        row.userId ===
          (viewer.identity.kind === 'adult_account'
            ? viewer.identity.accountId
            : viewer.identity.profileId) ||
        (row.publicProfileEligible &&
          row.publicProfileEnabled &&
          identities.get(row.userId)?.public)
          ? row.photoUrl
          : null,
      division: row.division,
      ...(peerProfiles &&
      row.publicProfileEligible &&
      identities.get(row.userId)?.public &&
      (audience === 'kids' || row.publicProfileEnabled === true)
        ? { profileId: row.userId }
        : {}),
    })
    const project = (row: (typeof result.items)[number]) =>
      anonymizeSelfOnly(view(row), hidden.has(row.userId))
    const last = result.items.at(-1)
    return {
      ...(audience === 'adult' ? { audience: 'adult' as const } : {}),
      monthKey,
      band,
      items: result.items.map(project),
      total: result.total,
      limit: input.limit,
      me: result.me ? project(result.me) : null,
      nextCursor:
        result.hasMore && last
          ? this.deps.cursors.encode({
              audience,
              viewerUserId: this.scopeKey(viewer),
              snapshot: evidence.capture.xpSnapshot!,
              xp: last.xp,
              userId: last.userId,
              monthKey,
              band,
            })
          : null,
    }
  }
  /** Posição do alvo dentro da coorte do visitante; sem ler nem mostrar pares de outra faixa. */
  async publicPosition(actor: LearningDeliveryActor, targetId: string) {
    IdentityUuidSchema.parse(targetId)
    const { viewer, audience } = await this.viewer(actor, 'kids')
    try {
      const monthKey = monthlyPeriodKey(localDateSaoPaulo(new Date(viewer.assertCurrent())))
      const { evidence, ages } = await this.prepare(viewer, {
        kind: 'ranking',
        monthKey,
        audience,
        xpSnapshot: { kind: 'capture' },
      })
      const result = await this.deps.store.monthly(evidence, ages, {
        monthKey,
        limit: 0,
        targetUserId: targetId,
      })
      evidence.assertCurrent()
      return result.target
        ? { position: result.target.position, totalStudents: result.total }
        : null
    } catch {
      viewer.assertCurrent()
      return null
    }
  }
  async league(
    actor: LearningDeliveryActor,
    presentation?: CourseAudience,
    view?: 'position',
  ): Promise<LeagueMeView> {
    const { viewer, audience } = await this.viewer(actor, presentation),
      weekKey = weeklyPeriodKey(localDateSaoPaulo(new Date(viewer.assertCurrent())))
    const state = await this.deps.store.ownLeagueState(viewer, weekKey)
    let tier = state?.tier ?? DEFAULT_LEAGUE_TIER
    if (state && state.weekKey !== weekKey) {
      const previous = await this.prepare(viewer, {
        kind: 'league',
        audience,
        weekKey: state.weekKey,
        tier: state.tier,
      })
      const board = await this.deps.store.league(previous.evidence, previous.ages, state.band)
      tier = resolveTier(state.tier, board.myPosition, board.rows.length)
    }
    let prepared = await this.prepare(viewer, { kind: 'league', audience, weekKey, tier })
    if (!state || state.weekKey !== weekKey) {
      const enrolled = await this.deps.store.enroll(prepared.evidence, prepared.ages, tier)
      tier = enrolled.tier
      // A inserção muda a população: capturar de novo dentro da MESMA janela do viewer.
      prepared = await this.prepare(viewer, { kind: 'league', audience, weekKey, tier })
    }
    const board = await this.deps.store.league(prepared.evidence, prepared.ages)
    prepared.evidence.assertCurrent()
    // A festa da aula precisa só da colocação. Verificar a coorte inteira como na
    // liga, sem ir ao Auth buscar nomes nem montar a lista de colegas.
    const summary = {
      ...(audience === 'adult' ? { audience: 'adult' as const } : {}),
      tier,
      weekKey,
      band: prepared.ages.viewerBand,
      promotionCount: promotionCount(board.rows.length),
      relegationCount: relegationCount(board.rows.length),
      myPosition: board.myPosition,
    }
    if (view === 'position') return { ...summary, entries: [] }
    const identities = await this.names(
      prepared.evidence,
      board.rows.map((row) => row.userId),
    )
    const peerProfiles =
      prepared.ages.viewerBand !== 'faisca' && prepared.ages.viewerBand !== 'explorador'
    const ownId =
      viewer.identity.kind === 'learner_profile'
        ? viewer.identity.profileId
        : viewer.identity.accountId
    const hidden = await this.hiddenAdults(
      audience,
      board.rows.map((row) => row.userId),
      ownId,
    )
    prepared.evidence.assertCurrent()
    return {
      ...summary,
      entries: board.rows.map((row) =>
        anonymizeSelfOnly(
          {
            position: row.position,
            weeklyXp: row.xp,
            isMe: row.userId === ownId,
            photoUrl:
              audience === 'kids' ||
              row.userId === ownId ||
              (row.publicProfileEligible &&
                row.publicProfileEnabled &&
                identities.get(row.userId)?.public)
                ? row.photoUrl
                : null,
            division: tier,
            firstName:
              audience === 'kids' ||
              (row.publicProfileEligible &&
                identities.get(row.userId)?.public &&
                row.publicProfileEnabled === true)
                ? (identities.get(row.userId)?.firstName ?? null)
                : null,
            ...(peerProfiles &&
            row.publicProfileEligible &&
            identities.get(row.userId)?.public &&
            (audience === 'kids' || row.publicProfileEnabled === true)
              ? { profileId: row.userId }
              : {}),
          },
          hidden.has(row.userId),
        ),
      ),
    }
  }
}
