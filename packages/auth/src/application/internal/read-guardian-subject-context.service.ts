import {
  type GuardianSubjectContextRequest,
  GuardianSubjectContextRequestSchema,
} from '@sistemazero/core/guardian-subject-context'
import type { GuardianSubjectContextRepository } from '../../domain/ports/guardian-subject-context.port'
export class ReadGuardianSubjectContextService {
  constructor(private readonly repository: GuardianSubjectContextRepository) {}
  execute(input: GuardianSubjectContextRequest) {
    return this.repository.read(GuardianSubjectContextRequestSchema.parse(input))
  }
}
