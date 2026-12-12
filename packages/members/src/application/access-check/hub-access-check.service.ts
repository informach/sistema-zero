import { type AgeBand, ProfileAgeBandsResponseSchema } from '@sistemazero/core/age-bands'
import {
  HubAccessCheckRequestSchema,
  HubAccessCheckScopeSchema,
  type HubAccessFacts,
} from '@sistemazero/core/hub-access'
import { isTeamRole } from '@sistemazero/core/identity'
import { saoPauloDayKey, saoPauloNextMidnight } from '@sistemazero/core/time'
import { currentActorFamilyDependency } from '../../domain/access-rights/current-actor-family-dependency'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { ProfileAgeBandSource } from '../../domain/ports/learner-band-sources.port'
import { EMPTY_ACCOUNT_HUB_ACCESS, readAccountHubAccess } from './account-hub-access'
import type { HubAccessReadPort } from './hub-access-read.port'
import { readProfileHubAccess } from './profile-hub-access'

/** Identity and billing are resolved here; the Hub cannot nominate a payer or a profile. */
export class HubAccessCheckService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      reader: HubAccessReadPort
      ages?: ProfileAgeBandSource
    },
  ) {}

  async execute(input: unknown) {
    const request = HubAccessCheckRequestSchema.parse(input)
    const needsLicenseProjection =
      request.courseRefs.length > 0 ||
      request.communityTargets?.some(
        (target) => target.readRefs.length > 0 || target.publishRefs.length > 0,
      ) === true
    const context = await this.deps.actors.resolve(
      request.actor,
      undefined,
      request.actor.kind !== 'learner_profile' && needsLicenseProjection
        ? { includeFamilyMembership: true }
        : undefined,
    )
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
    if (context.kind === 'owned_learner_profile' && !needsLicenseProjection) {
      access = EMPTY_ACCOUNT_HUB_ACCESS
    } else if (context.kind === 'adult_account' && isTeamRole(context.currentRole)) {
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
      const dependency = currentActorFamilyDependency(context, {
        get validUntil() {
          return new Date(deadline).toISOString()
        },
        assertCurrent,
        restrictUntil: (until) => {
          deadline = Math.min(deadline, Date.parse(until))
          assertCurrent()
        },
      })
      access = await this.deps.reader.read(
        { validUntil: new Date(deadline).toISOString(), assertCurrent, dependency },
        async (session) => {
          const { access: accessReader, controls: controlReader } = session
          const account =
            context.kind !== 'learner_profile' &&
            (context.kind === 'owned_learner_profile' ||
              context.familyMembership?.memberships.length)
              ? await readAccountHubAccess(context, request, session, {
                  validUntil: new Date(deadline).toISOString(),
                  assertCurrent,
                })
              : null
          if (account) {
            deadline = Math.min(deadline, account.validUntil)
            assertCurrent()
          }
          if (context.kind === 'owned_learner_profile') {
            if (!account) throw new LearningIdentityUnavailableError()
            return account.access
          }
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
            return result.access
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
              granted: [...new Set([...facts.grants, ...(account?.access.granted ?? [])])].sort(),
              ...(account ? { profileSpaces: account.access.profileSpaces } : {}),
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
    const answer = HubAccessCheckScopeSchema.parse({
      state: 'resolved',
      request,
      identity: context.identity,
      generationCreatedAt: context.generationCreatedAt,
      authorizerAccountId: context.authorizerAccountId,
      currentRole: context.currentRole,
      authorizationVersion: context.authorizationVersion,
      currentUserVersion: context.currentUserVersion,
      ...(context.kind === 'owned_learner_profile'
        ? { profileAgeVersion: context.profileAgeVersion }
        : {}),
      financialOrigin: context.financialOrigin,
      access: { ...access, personalBand },
      checkedAt: context.checkedAt,
      validUntil: new Date(deadline).toISOString(),
    })
    assertCurrent()
    return answer
  }
}
