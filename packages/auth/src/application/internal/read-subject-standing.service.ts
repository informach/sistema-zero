import {
  type SubjectStandingRequest,
  SubjectStandingRequestSchema,
} from '@sistemazero/core/multiplayer/subject-standing'
import type { SubjectStandingRepository } from '../../domain/ports/subject-standing.port'

/** Multiplayer (5.5): o autor da sala segue ativo e, na criança, sob a guarda do responsável? */
export class ReadSubjectStandingService {
  constructor(private readonly repository: SubjectStandingRepository) {}
  execute(input: SubjectStandingRequest) {
    return this.repository.read(SubjectStandingRequestSchema.parse(input))
  }
}
