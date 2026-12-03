import {
  type OwnParentSessionRequest,
  OwnParentSessionRequestSchema,
} from '@sistemazero/core/account-session'
import type { OwnParentSessionRepository } from '../../domain/ports/own-parent-session.port'
export class ReadOwnParentSessionService {
  constructor(private readonly repository: OwnParentSessionRepository) {}
  execute(input: OwnParentSessionRequest) {
    return this.repository.read(OwnParentSessionRequestSchema.parse(input))
  }
}
