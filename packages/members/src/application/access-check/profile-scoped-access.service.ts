import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ProfileCommercialOrigin } from '@sistemazero/core/profile-admission'
import { ProfileCommercialOriginSchema } from '@sistemazero/core/profile-admission'
import { isPurchasedFamilyTool, licenseCoverage } from '../../domain/access-rights/access-decision'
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

  async read(profileInput: string, refs: readonly string[], includeFamilyTools = false) {
    const { profileId, origin, deadline, current } = await this.scope(profileInput)
    const supplemental = origin.model === 'legacy_account'
    if (supplemental && (!includeFamilyTools || !refs.some((ref) => legacyToolOf(ref)))) return null
    const access: AccessCheckResult = {
      grants: [],
      communities: [],
      hasMaster: false,
      hasMasterKids: false,
      fullPlan: false,
    }
    /** Fim da cobertura de cada ref concedida (a união das licenças; `null` = sem fim). */
    const coverage: Record<string, Date | null> = {}
    if (origin.model === 'unavailable_profile')
      return { access, nextChangeAt: new Date(deadline), coverage }
    const inventory = await this.deps.inventory.profileEvidence(profileId)
    const evidence = supplemental
      ? inventory.filter((item) => isPurchasedFamilyTool(item))
      : inventory
    current()
    let until = deadline
    for (const ref of new Set(refs)) {
      const tool = legacyToolOf(ref)
      if (supplemental && !tool) continue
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
        coverage[ref] = chainedEnd(
          { profileId, resource, action: tool ? 'start' : 'read' },
          evidence,
          unionEnd(covered.grants),
        )
        if (tool) access.communities.push(ref)
        else access.grants.push(ref)
        break
      }
    }
    current()
    if (current().getTime() >= until) throw new LearningIdentityUnavailableError()
    return { access, nextChangeAt: new Date(until), coverage, supplemental }
  }
}

/** Teto de elos na corrente de licenças (renovações seguidas); passar dele não estende mais. */
const MAX_COVERAGE_LINKS = 64

/**
 * O fim da cobertura seguindo as licenças que começam no fim da atual (renovação antecipada:
 * a licença nova começa onde a antiga termina). Em cada fim, pergunta de novo à mesma regra
 * (`licenseCoverage`) quem cobre naquele instante; sem ninguém, o fim é aquele.
 */
function chainedEnd(
  selection: Parameters<typeof licenseCoverage>[0],
  evidence: readonly GrantEvidence[],
  end: Date | null,
): Date | null {
  let current = end
  for (let link = 0; current !== null && link < MAX_COVERAGE_LINKS; link++) {
    const next = licenseCoverage(selection, evidence, current)
    if (next.state !== 'covered') return current
    const later = unionEnd(next.grants)
    if (later === null) return null
    if (later.getTime() <= current.getTime()) return current
    current = later
  }
  return current
}

/**
 * Até quando as licenças que cobrem AGORA seguem cobrindo, juntas: todas valem neste instante, então
 * a união é contínua até o fim mais tardio; uma sem fim deixa a união sem fim. É o fim do direito,
 * diferente do `validUntil` da decisão (o primeiro fim, para a leitura não sobreviver a nenhuma).
 */
function unionEnd(
  grants: readonly {
    grant: { endsAt: string | null }
    allocation?: { endsAt?: string | null } | null
  }[],
): Date | null {
  // Cobertura sem licença não existe: nunca vira "sem fim".
  if (grants.length === 0) throw new Error('Cobertura sem licença.')
  let latest = Number.NEGATIVE_INFINITY
  for (const { grant, allocation } of grants) {
    const ends = [grant.endsAt, allocation?.endsAt ?? null]
      .filter((value): value is string => value !== null)
      .map((value) => Date.parse(value))
    if (ends.length === 0) return null
    latest = Math.max(latest, Math.min(...ends))
  }
  return Number.isFinite(latest) ? new Date(latest) : null
}
