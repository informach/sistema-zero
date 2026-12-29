import {
  type DetachAdultAuthRequest,
  DetachAdultAuthRequestSchema,
} from '@sistemazero/core/account-removal/auth-detachment'
import type { AdultAuthDetachmentRepository } from '../../domain/ports/adult-auth-detachment.port'

/**
 * Passo local do worker da remoção V2: encerra os vínculos adultos no Auth para uma operação já
 * confirmada. Sem rota HTTP de propósito: só o orquestrador no próprio processo chama este passo.
 */
export class AdultAuthDetachmentService {
  constructor(private readonly repository: AdultAuthDetachmentRepository) {}
  detach(request: DetachAdultAuthRequest) {
    return this.repository.detach(DetachAdultAuthRequestSchema.parse(request))
  }
}
