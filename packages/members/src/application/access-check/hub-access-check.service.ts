import { type AgeBand, ProfileAgeBandsResponseSchema } from '@sistemazero/core/age-bands'
import { creatorCommunityAccessRef } from '@sistemazero/core/creations'
import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import {
  HubAccessCheckRequestSchema,
  HubAccessCheckScopeSchema,
  type HubAccessFacts,
} from '@sistemazero/core/hub-access'
import { isTeamRole } from '@sistemazero/core/identity'
import { saoPauloDayKey, saoPauloNextMidnight } from '@sistemazero/core/time'
import { ADULT_MURAL_FULL_REF, MURAL_FULL_REF } from '../../domain/entitlement/mural-visitor'
import { CLUBE_ACCESS_REF } from '../../domain/gamification/missions'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { AdultCommunityAuthority } from '../../domain/ports/family-commerce-authority.port'
import type { ProfileAgeBandSource } from '../../domain/ports/learner-band-sources.port'
import type { HubAccessReadPort } from './hub-access-read.port'
import { readProfileHubAccess } from './profile-hub-access'

/** Identity and billing are resolved here; the Hub cannot nominate a payer or a profile. */
export class HubAccessCheckService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      reader: HubAccessReadPort
      ages?: ProfileAgeBandSource
      families?: AdultCommunityAuthority
    },
  ) {}

  async execute(input: unknown) {
    const request = HubAccessCheckRequestSchema.parse(input)
    const context = await this.deps.actors.resolve(request.actor)
    let deadline = Date.parse(context.validUntil),
      closed = false
    const assertCurrent = () => {
      const at = context.assertCurrent()
      if (closed || at >= deadline) {
        closed = true
        throw new LearningIdentityUnavailableError()
      }
      return at
    }
    assertCurrent()
    const profileId = context.kind === 'learner_profile' ? context.identity.profileId : undefined
    let personalBand: AgeBand | null = null
    if (profileId && this.deps.ages) {
      const abort = new AbortController()
      const timer = setTimeout(() => abort.abort(), Math.max(1, deadline - assertCurrent()))
      try {
        const result = ProfileAgeBandsResponseSchema.safeParse(
          await this.deps.ages.read([profileId], abort.signal),
        )
        const acceptedAt = assertCurrent()
        if (
          result.success &&
          result.data.today === saoPauloDayKey(new Date(acceptedAt)) &&
          result.data.bands.length === 1 &&
          result.data.bands[0]?.profileId === profileId
        ) {
          personalBand = result.data.bands[0].band
          deadline = Math.min(deadline, saoPauloNextMidnight(new Date(acceptedAt)).getTime())
          assertCurrent()
        }
      } finally {
        clearTimeout(timer)
      }
    }
    let access: HubAccessFacts
    if (context.kind === 'adult_account' && isTeamRole(context.currentRole)) {
      // Effective team access is not a paid family, enrollment, award or Study.
      access = {
        granted: [...request.courseRefs],
        communities: [...request.communityRefs],
        hasMaster: true,
        hasMasterKids: true,
        clube: null,
        fullPlan: true,
        familyTier: null,
        liveMural: 'unavailable',
      }
    } else {
      access = await this.deps.reader.read(
        { validUntil: new Date(deadline).toISOString(), assertCurrent },
        async (session) => {
          const { access: accessReader, controls: controlReader } = session
          const asksCommunity =
            profileId &&
            request.communityTargets?.some((target) =>
              target.readRefs.some((ref) => ref === MURAL_FULL_REF || ref === CLUBE_ACCESS_REF),
            )
          const familyId = context.financialOrigin.familyId
          let familyCommunity = false
          if (asksCommunity && profileId && familyId && session.learnerCommunityUntil) {
            const end = await session.learnerCommunityUntil(familyId, profileId)
            const now = assertCurrent()
            if (end !== null && Number.isFinite(end) && end > now) {
              deadline = Math.min(deadline, end)
              familyCommunity = true
            }
          }
          const benefit = familyCommunity ? { familyCommunity: true as const } : {}
          if (
            context.kind === 'learner_profile' &&
            context.financialOrigin.allocationRequired === true
          ) {
            const result = await readProfileHubAccess(
              context.identity.profileId,
              request,
              session,
              assertCurrent,
            )
            deadline = Math.min(deadline, result.validUntil)
            assertCurrent()
            return { ...result.access, ...benefit }
          }
          const payer = context.financialOrigin.accountId
          if (payer === null) {
            const controls = profileId ? await controlReader.forChild(profileId) : null
            assertCurrent()
            return {
              granted: [],
              communities: [],
              hasMaster: false,
              hasMasterKids: false,
              ...benefit,
              clube: controls?.clube ?? null,
              fullPlan: false,
              familyTier: null,
              liveMural: 'unavailable',
            }
          } else {
            // A consulta por espaço precisa da chave dos pais de todo perfil (o Clube vem nas
            // refs de comunidade, que o leitor da conta não recebe): pede de propósito.
            const result = await accessReader.executeQualified(
              payer,
              [...request.courseRefs],
              profileId,
              { clube: true },
            )
            assertCurrent()
            if (result.nextChangeAt !== null) {
              if (!Number.isFinite(result.nextChangeAt.getTime()))
                throw new LearningIdentityUnavailableError()
              deadline = Math.min(deadline, result.nextChangeAt.getTime())
            }
            assertCurrent()
            const facts = result.access
            if (
              typeof facts.fullPlan !== 'boolean' ||
              facts.familyTier === undefined ||
              (profileId !== undefined && typeof facts.clube !== 'boolean')
            )
              throw new LearningIdentityUnavailableError()
            const communities = new Set(request.communityRefs)
            return {
              ...(asksCommunity && 'familyCommunity' in result && result.familyCommunity === true
                ? { familyCommunity: true as const }
                : benefit),
              granted: [...facts.grants].sort(),
              communities: [
                ...new Set(facts.communities.filter((ref) => communities.has(ref))),
              ].sort(),
              hasMaster: facts.hasMaster,
              hasMasterKids: facts.hasMasterKids,
              clube: profileId ? (facts.clube ?? null) : null,
              fullPlan: facts.fullPlan,
              familyTier: facts.familyTier,
              // Official workshop occurrences are qualified by P1-15/16, never by raw IDs here.
              liveMural: 'unavailable',
            }
          }
        },
      )
    }
    assertCurrent()
    // As duas abas da Comunidade dos adultos usam a mesma prova da casa.
    // Entregar somente as referências solicitadas, sem conceder acesso infantil.
    const adultClub = creatorCommunityAccessRef(CLUBE_ACCESS_REF, 'adult')
    const missing = request.communityRefs.filter(
      (ref) =>
        (ref === ADULT_MURAL_FULL_REF || ref === adultClub) && !access.communities.includes(ref),
    )
    if (context.kind === 'adult_account' && missing.length > 0 && this.deps.families) {
      const startedAt = new Date(assertCurrent())
      const scope = await this.deps.families
        .adultCommunityScope(context.identity.accountId)
        .catch(() => null)
      const now = new Date(assertCurrent())
      // Preserva as matrículas já conferidas mesmo se o Auth estiver indisponível.
      if (
        scope &&
        scope.accountId === context.identity.accountId &&
        scope.familyIds.length &&
        isCurrentFamilyCommerceProof(scope, startedAt, now)
      ) {
        const until = Math.min(deadline, Date.parse(scope.validUntil))
        const current = () => {
          const at = assertCurrent()
          if (at >= until) throw new LearningIdentityUnavailableError()
          return at
        }
        const grantEnd = await this.deps.reader.read(
          { validUntil: new Date(until).toISOString(), assertCurrent: current },
          async (session) => session.adultCommunityUntil?.(scope.familyIds) ?? null,
        )
        if (grantEnd !== null) {
          deadline = Math.min(until, grantEnd)
          assertCurrent()
          access = { ...access, communities: [...access.communities, ...missing].sort() }
        }
      }
    }
    const answer = HubAccessCheckScopeSchema.parse({
      state: 'resolved',
      request,
      identity: context.identity,
      generationCreatedAt: context.generationCreatedAt,
      authorizerAccountId: context.authorizerAccountId,
      currentRole: context.currentRole,
      authorizationVersion: context.authorizationVersion,
      currentUserVersion: context.currentUserVersion,
      financialOrigin: context.financialOrigin,
      access: { ...access, personalBand },
      checkedAt: context.checkedAt,
      validUntil: new Date(deadline).toISOString(),
    })
    assertCurrent()
    return answer
  }
}
