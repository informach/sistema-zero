import type { AccessAction, ResourceRef } from '@sistemazero/core/access-rights'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { SchoolSeatAuthority } from '../../domain/ports/school-student-lessons.port'

/** O aluno no tablet da escola, pelos cabeçalhos que só a borda injeta (`resolveSchoolStudent`). */
export interface SchoolStudent {
  profileId: string
  institutionId: string
}

/**
 * E6: a vaga da escola pelas fontes positivas. Lê as concessões do perfil para o recurso (a mesma
 * leitura da decisão de acesso) e fica só com as `institution_contract` da escola da sessão,
 * alocadas ao perfil. A régua é a `licenseCoverage` de sempre (vigência, revisão, revogação).
 */
export class SchoolSeatAccess implements SchoolSeatAuthority {
  constructor(
    private readonly deps: {
      grants: Pick<AccessRightsRepository, 'evidence'>
      clock: () => Date
    },
  ) {}

  async covers(input: {
    profileId: string
    institutionId: string
    resource: ResourceRef
    action: AccessAction
  }) {
    const selection = { profileId: input.profileId, resource: input.resource, action: input.action }
    const evidence = (await this.deps.grants.evidence(selection)).filter(
      (item) =>
        item.grant.source.kind === 'institution_contract' &&
        item.grant.beneficiary.kind === 'institution' &&
        item.grant.beneficiary.institutionId === input.institutionId &&
        item.allocation?.owner.kind === 'institution' &&
        item.allocation.owner.institutionId === input.institutionId,
    )
    const coverage = licenseCoverage(selection, evidence, this.deps.clock())
    if (coverage.state !== 'covered') return null
    return {
      grantIds: coverage.sourceGrantIds,
      validUntil: coverage.validUntil === null ? null : new Date(coverage.validUntil),
    }
  }
}
