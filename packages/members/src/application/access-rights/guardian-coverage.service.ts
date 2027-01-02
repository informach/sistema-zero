import {
  type GuardianCoverageRequest,
  GuardianCoverageRequestSchema,
  type GuardianCoverageResponse,
  type ProfileCoverage,
} from '@sistemazero/core/access-rights'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { AccessRightsOperations } from '../../domain/ports/access-rights-operations.port'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'
import { libraryPageLookup } from './library-page-lookup'

/**
 * Cobertura de licença por perfil, lida pelo responsável com `read_progress` atual (Auth). Não
 * é a decisão de uso da criança: identidade, admissão e controles são conferidos em cada
 * operação dela. Uma autorização para um perfil nunca vale para outro.
 */
export class GuardianCoverageService {
  constructor(
    private readonly deps: {
      guardian: GuardianAuthorizationAuthority | undefined
      rights: Pick<AccessRightsRepository, 'evidence'>
      operations?: Pick<AccessRightsOperations, 'profileState'>
      clock: () => Date
      logger: Logger
      communityOffer?: (
        accountId: string,
        now: Date,
      ) => Promise<{ id: string; expiresAt: Date | null } | null>
    },
  ) {}

  /** Só o read_progress simultâneo do mesmo perfil e sessão. Cada biblioteca
   * ainda valida a resposta, a licença e os dois vencimentos por conta própria. */
  forLibraryPage(): Pick<GuardianCoverageService, 'coverage'> {
    const { guardian } = this.deps
    if (!guardian) return this
    return new GuardianCoverageService({
      ...this.deps,
      guardian: { authorize: libraryPageLookup((request) => guardian.authorize(request)) },
    })
  }

  /**
   * `detail.viaDigitalCatalog` (só em processo, Mesa da família, lote 4): o coberto diz se alguma
   * concessão que cobre é o catálogo digital da família. A rota S2S nunca pede (leitores estritos).
   */
  async coverage(
    input: GuardianCoverageRequest,
    detail: { viaDigitalCatalog?: boolean } = {},
  ): Promise<GuardianCoverageResponse> {
    const request = GuardianCoverageRequestSchema.parse(input)
    const profiles: ProfileCoverage[] = [],
      deadlines = new Map<string, number>()
    for (const profileId of request.profileIds)
      profiles.push(
        await this.one(request, profileId, deadlines, detail.viaDigitalCatalog === true),
      )
    const now = this.deps.clock().getTime()
    return {
      profiles: profiles.map((profile) => {
        const until = deadlines.get(profile.profileId)
        return until !== undefined && (!Number.isFinite(now) || now >= until)
          ? { state: 'unavailable' as const, profileId: profile.profileId }
          : profile
      }),
    }
  }

  /**
   * Leitura do responsável (área dos pais): fontes, vigências, alocações e continuidade do
   * perfil que ele acompanha (`read_progress` atual). Sem motivo/autor das concessões da equipe,
   * sem decisões auditadas e sem plano mágico: só o que existe de forma positiva.
   */
  async familyAccess(actor: ParentProfileActor, profileId: string) {
    const authorized = await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    if (!this.deps.operations) throw new ParentAuthorityUnavailableError()
    const state = await this.deps.operations.profileState(authorized.profileId)
    if (Date.parse(authorized.validUntil) <= this.deps.clock().getTime())
      throw new ParentAuthorityUnavailableError()
    return {
      profileId: authorized.profileId,
      sources: state.sources.map((source) => ({
        kind: source.kind,
        id: source.id,
        state: source.state,
        ending: source.ending,
      })),
      grants: state.grants
        .filter((grant) => grant.status === 'active')
        .map((grant) => ({
          source: grant.source,
          resource: grant.resource,
          actions: grant.actions,
          startsAt: grant.startsAt,
          endsAt: grant.endsAt,
        })),
      allocations: state.allocations,
      works: state.works,
    }
  }

  /**
   * Só o fato de licença, sem ator: quais perfis têm cobertura atual para o recurso. Serve para
   * mostrar a casa de quem tem o jogo numa visita de amigo; não autoriza nenhuma ação e não
   * revela fonte, prazo ou família. Falha de leitura devolve `null` (nada aparece).
   */
  async coveredProfiles(
    profileIds: readonly string[],
    resource: GuardianCoverageRequest['resource'],
    action: GuardianCoverageRequest['action'],
  ): Promise<string[] | null> {
    const ids = GuardianCoverageRequestSchema.unwrap().shape.profileIds.parse(profileIds)
    try {
      const covered: string[] = []
      for (const profileId of ids) {
        const selection = { profileId, resource, action }
        const coverage = licenseCoverage(
          selection,
          await this.deps.rights.evidence(selection),
          this.deps.clock(),
        )
        if (coverage.state === 'covered') covered.push(profileId)
      }
      return covered
    } catch (error) {
      this.deps.logger.error('access.covered_profiles.unavailable', {
        error: error instanceof Error ? error.name : 'unknown',
      })
      return null
    }
  }

  private async one(
    request: GuardianCoverageRequest,
    profileId: string,
    deadlines: Map<string, number>,
    viaDigitalCatalog = false,
  ): Promise<ProfileCoverage> {
    let owner: string | undefined
    const activity =
      viaDigitalCatalog &&
      request.resource.kind === 'activity_library' &&
      request.resource.catalogAudience === 'family' &&
      (request.action === 'read' || request.action === 'start') &&
      !!this.deps.communityOffer
    try {
      const authorized = await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
        actor: request.actor,
        profileId,
        permission: 'read_progress',
        ...(activity ? { activityFamily: true as const } : {}),
      })
      owner = authorized.activityFamilyAccountId
      deadlines.set(profileId, Date.parse(authorized.validUntil))
    } catch (error) {
      if (error instanceof ContentNotFoundError) return { state: 'not_authorized', profileId }
      return { state: 'unavailable', profileId }
    }
    try {
      const selection = { profileId, resource: request.resource, action: request.action }
      const coverage = licenseCoverage(
        selection,
        await this.deps.rights.evidence(selection),
        this.deps.clock(),
      )
      const now = this.deps.clock().getTime(),
        until = deadlines.get(profileId)
      if (until === undefined || !Number.isFinite(now) || now >= until)
        return { state: 'unavailable', profileId }
      if (coverage.state === 'covered') {
        const validUntil = Math.min(until, coverage.validUntil ?? until)
        deadlines.set(profileId, validUntil)
        return {
          state: 'covered',
          profileId,
          sourceGrantIds: coverage.sourceGrantIds,
          validUntil: new Date(validUntil).toISOString(),
          ...(viaDigitalCatalog
            ? {
                viaDigitalCatalog: coverage.grants.some(
                  (evidence) => evidence.grant.resource.kind === 'digital_catalog',
                ),
              }
            : {}),
        }
      }
      if (coverage.state === 'not_covered' && activity && owner && this.deps.communityOffer) {
        const offer = await this.deps.communityOffer(owner, new Date(now))
        if (offer) {
          const validUntil = Math.min(until, offer.expiresAt?.getTime() ?? until)
          deadlines.set(profileId, validUntil)
          return {
            state: 'covered',
            profileId,
            validUntil: new Date(validUntil).toISOString(),
            sourceGrantIds: [offer.id],
            viaDigitalCatalog: true,
          }
        }
      }
      return coverage.state === 'unavailable'
        ? { state: 'unavailable', profileId }
        : { state: 'not_covered', profileId }
    } catch (error) {
      this.deps.logger.error('access.guardian_coverage.unavailable', {
        error: error instanceof Error ? error.name : 'unknown',
      })
      return { state: 'unavailable', profileId }
    }
  }
}
