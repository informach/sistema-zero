import {
  type OwnRegularSessionRequest,
  OwnRegularSessionRequestSchema,
} from '@sistemazero/core/account-session'
import type { OwnRegularSessionRepository } from '../../domain/ports/own-regular-session.port'
export class ReadOwnRegularSessionService {
  constructor(private readonly repository: OwnRegularSessionRepository) {}
  execute(input: OwnRegularSessionRequest) {
    return this.repository.read(OwnRegularSessionRequestSchema.parse(input))
  }
}
