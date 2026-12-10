import { ProfileAgeBandsResponseSchema } from '@sistemazero/core/age-bands'
import { kidsCommunityCohort } from '@sistemazero/core/hub-access'
import { IdentityUuidSchema, isTeamRole } from '@sistemazero/core/identity'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { saoPauloDayKey, saoPauloNextMidnight } from '@sistemazero/core/time'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { AuthGateway } from '../../domain/ports/auth-gateway.port'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { ProfileAgeBandSource } from '../../domain/ports/learner-band-sources.port'

/** Current viewer + current target facts, before any peer game/profile aggregation. */
export class KidsPeerAccessService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      ages: ProfileAgeBandSource
      identities: Pick<AuthGateway, 'getProfileIdentities'>
    },
  ) {}
  async allowed(actor: LearningDeliveryActor, input: readonly string[]): Promise<string[]> {
    return (await this.scope(actor, input)).ids
  }
  async read<T>(
    actor: LearningDeliveryActor,
    input: readonly string[],
    run: (ids: readonly string[]) => Promise<T>,
  ): Promise<T> {
    const scope = await this.scope(actor, input)
    const result = await run(scope.ids)
    scope.assertCurrent()
    return result
  }
  private async scope(actor: LearningDeliveryActor, input: readonly string[]) {
    const ids = [...new Set(input.map((id) => IdentityUuidSchema.parse(id)))]
    if (ids.length > 200) throw new LearningIdentityUnavailableError()
    const viewer = await this.deps.actors.resolve(actor)
    viewer.assertCurrent()
    let deadline = Date.parse(viewer.validUntil)
    const assertCurrent = () => {
      const at = viewer.assertCurrent()
      if (at >= deadline) throw new LearningIdentityUnavailableError()
      return at
    }
    const result = (ids: string[]) => ({ ids, assertCurrent })
    if (viewer.kind === 'adult_account') return result(isTeamRole(viewer.currentRole) ? ids : [])
    const own = viewer.identity.profileId
    const peers = ids.filter((id) => id !== own)
    if (!peers.length) return result(ids)
    // The source accepts 100 targets; include the viewer in every bounded batch.
    const allowed = new Set(ids.includes(own) ? [own] : [])
    const abort = new AbortController()
    const timer = setTimeout(
      () => abort.abort(),
      Math.max(1, Date.parse(viewer.validUntil) - viewer.assertCurrent()),
    )
    try {
      for (let offset = 0; offset < peers.length; offset += 99) {
        const batch = peers.slice(offset, offset + 99)
        const [raw, names] = await Promise.all([
          this.deps.ages.read([own, ...batch], abort.signal),
          this.deps.identities.getProfileIdentities(batch),
        ])
        const at = assertCurrent()
        const parsed = ProfileAgeBandsResponseSchema.safeParse(raw)
        if (
          !parsed.success ||
          parsed.data.today !== saoPauloDayKey(new Date(at)) ||
          parsed.data.bands.length !== batch.length + 1 ||
          parsed.data.bands.some((fact, i) => fact.profileId !== [own, ...batch][i])
        )
          throw new LearningIdentityUnavailableError()
        deadline = Math.min(deadline, saoPauloNextMidnight(new Date(at)).getTime())
        assertCurrent()
        const cohort = kidsCommunityCohort(parsed.data.bands[0]?.band ?? null)
        if (cohort !== 'minor' && cohort !== 'adult') continue
        for (const fact of parsed.data.bands.slice(1))
          if (
            kidsCommunityCohort(fact.band) === cohort &&
            names.get(fact.profileId)?.public === true
          )
            allowed.add(fact.profileId)
      }
      assertCurrent()
      return result(ids.filter((id) => allowed.has(id)))
    } finally {
      clearTimeout(timer)
    }
  }
}
