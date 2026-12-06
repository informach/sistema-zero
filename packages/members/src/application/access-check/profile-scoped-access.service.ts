import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ProfileCommercialOrigin } from '@sistemazero/core/profile-admission'
import { ProfileCommercialOriginSchema } from '@sistemazero/core/profile-admission'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import type { GrantEvidence } from '../../domain/access-rights/access-facts'
import { legacyToolOf } from '../../domain/access-rights/legacy-coverage'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { AccessCheckResult } from './access-check.service'

/** A classificação não autoriza ator. Os chamadores preservam as guardas atuais de identidade. */
export class ProfileScopedAccessService {
  constructor(
    private readonly deps: {
      origin: { read(profileId: string): Promise<ProfileCommercialOrigin> }
      inventory: { profileEvidence(profileId: string): Promise<readonly GrantEvidence[]> }
      courses: Pick<CourseRepository, 'findCourseBySlug'>
      clock: () => Date
    },
  ) {}
  /** A classificação atual do Auth e a janela curta dela; toda leitura seguinte confere `current`. */
  private async scope(profileInput: string) {
    const profileId = IdentityUuidSchema.parse(profileInput),
      started = this.deps.clock().getTime()
    const origin = ProfileCommercialOriginSchema.parse(await this.deps.origin.read(profileId))
    const deadline = Math.min(started + 2000, Date.parse(origin.validUntil))
    let last = started
    const current = () => {
      const now = this.deps.clock().getTime()
      if (
        ![started, now].every(Number.isFinite) ||
        origin.profileId !== profileId ||
        Date.parse(origin.checkedAt) > now ||
        now < last ||
        now >= deadline
      )
        throw new LearningIdentityUnavailableError()
      last = now
      return new Date(now)
    }
    current()
    return { profileId, origin, deadline, current }
  }

  /**
   * Revisão do C3 (Maestrias Kids): a Jornada Kids coberta para o PRÓPRIO perfil, a mesma régua do
   * curso da Jornada (`licenseCoverage` sobre `profileEvidence`: vaga da família alocada, bolsa
   * alocada, compra do perfil ou vaga da escola). Nunca a chave-mestra da conta. `null` = perfil
   * legado (quem chama segue a regra da conta). Sem a classificação, `LearningIdentityUnavailableError`.
   */
  async kidsJourney(
    profileInput: string,
  ): Promise<{ covered: boolean; nextChangeAt: Date } | null> {
    const { profileId, origin, deadline, current } = await this.scope(profileInput)
    if (origin.model === 'legacy_account') return null
    if (origin.model === 'unavailable_profile')
      return { covered: false, nextChangeAt: new Date(deadline) }
    const evidence = await this.deps.inventory.profileEvidence(profileId)
    const covered = licenseCoverage(
      { profileId, resource: { kind: 'journey', audience: 'kids' }, action: 'read' },
      evidence,
      current(),
    )
    if (covered.state === 'unavailable') throw new LearningIdentityUnavailableError()
    const until =
      covered.state === 'covered' && covered.validUntil !== null
        ? Math.min(deadline, covered.validUntil)
        : deadline
    if (current().getTime() >= until) throw new LearningIdentityUnavailableError()
    return { covered: covered.state === 'covered', nextChangeAt: new Date(until) }
  }

  async read(profileInput: string, refs: readonly string[]) {
    const { profileId, origin, deadline, current } = await this.scope(profileInput)
    if (origin.model === 'legacy_account') return null
    const access: AccessCheckResult = {
      grants: [],
      communities: [],
      hasMaster: false,
      hasMasterKids: false,
      fullPlan: false,
    }
    if (origin.model === 'unavailable_profile') return { access, nextChangeAt: new Date(deadline) }
    const evidence = await this.deps.inventory.profileEvidence(profileId)
    current()
    let until = deadline
    for (const ref of new Set(refs)) {
      const tool = legacyToolOf(ref)
      const course = tool ? null : await this.deps.courses.findCourseBySlug(ref)
      current()
      const resources = tool
        ? [{ kind: 'free_tool' as const, tool }]
        : course?.audience === 'kids' &&
            course.learner !== 'parents' &&
            course.modality === 'recorded'
          ? [
              { kind: 'course' as const, courseId: course.id },
              ...(course.origin === 'shared_journey'
                ? [{ kind: 'journey' as const, audience: 'kids' as const }]
                : []),
            ]
          : []
      for (const resource of resources) {
        const covered = licenseCoverage(
          { profileId, resource, action: tool ? 'start' : 'read' },
          evidence,
          current(),
        )
        if (covered.state === 'unavailable') throw new LearningIdentityUnavailableError()
        if (covered.state !== 'covered') continue
        if (covered.validUntil !== null) until = Math.min(until, covered.validUntil)
        if (tool) access.communities.push(ref)
        else access.grants.push(ref)
        break
      }
    }
    current()
    if (current().getTime() >= until) throw new LearningIdentityUnavailableError()
    return { access, nextChangeAt: new Date(until) }
  }
}
