import { AllocateAccessProfileSchema } from '../../domain/access-rights/source-command'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { FamilyDependencyAdmission } from '../profile-admission/family-dependency-admission'

/** A prova financeira é obtida antes da transação do comando privado; nunca vem no body. */
export class AllocateAccessProfileService {
  constructor(
    private readonly deps: {
      rights: Pick<AccessRightsRepository, 'allocate'>
      dependency: Pick<FamilyDependencyAdmission, 'prepare'>
    },
  ) {}

  async allocate(input: unknown) {
    const command = AllocateAccessProfileSchema.parse(input)
    const dependency = await this.deps.dependency.prepare(command.source, [command.profileId])
    const result = await this.deps.rights.allocate(command, dependency.assertCurrent(), dependency)
    dependency.assertCurrent()
    return result
  }
}
