import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import {
  familyCourseSupplements,
  type GrantEvidence,
} from '../../domain/access-rights/access-facts'
import type { PublishedBandTrack } from '../../domain/band-tracks/band-tracks'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'

export interface JourneyAccess {
  entitlements: Pick<EntitlementRepository, 'listActiveByUser'>
  inventory: { profileEvidence(profileId: string): Promise<readonly GrantEvidence[]> }
}

/** A origem financeira vem da sessão conferida. O perfil, o titular e a pessoa que
 * autorizou a sessão podem ter ids diferentes. O plano geral não abre o arquivo. */
export async function visibleJourney(
  source: CurrentLearningActorContext,
  deps: JourneyAccess,
  tracks: readonly PublishedBandTrack[],
) {
  if (!tracks.length) return []
  const origin = source.financialOrigin
  const child = source.kind === 'learner_profile' ? source : null
  const allocation = child?.financialOrigin.allocationRequired
  const profileId = child?.identity.profileId
  const accountId = allocation ? null : origin.accountId
  const [active, inventory] = await Promise.all([
    accountId
      ? deps.entitlements.listActiveByUser(accountId, new Date(source.assertCurrent()))
      : [],
    profileId && (allocation || origin.familyId) ? deps.inventory.profileEvidence(profileId) : [],
  ])
  const now = new Date(source.assertCurrent())
  const refs = new Set(
    active.flatMap((e) => {
      const state = e.toSnapshot()
      return state.userId === accountId &&
        e.accessType === 'course' &&
        e.courseRef &&
        e.isActiveAt(now) &&
        !state.revokedAt &&
        state.grantedAt <= now
        ? [e.courseRef]
        : []
    }),
  )
  const evidence =
    profileId && !allocation
      ? familyCourseSupplements(inventory, profileId, origin.familyId)
      : inventory
  return tracks.flatMap((track) => {
    const items = track.items.filter((item) => {
      if (item.kind !== 'course' || !item.slug) return false
      if (refs.has(item.slug)) return true
      if (!profileId || !evidence.length) return false
      const covered = licenseCoverage(
        { profileId, resource: { kind: 'course', courseId: item.id }, action: 'read' },
        evidence,
        now,
      )
      return (
        covered.state === 'covered' &&
        covered.grants.some(({ grant }) => grant.resource.kind === 'course')
      )
    })
    return items.length ? [{ ...track, items }] : []
  })
}
