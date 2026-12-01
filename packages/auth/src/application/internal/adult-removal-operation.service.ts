import {
  type ConfirmAdultRemovalRequest,
  ConfirmAdultRemovalRequestSchema,
  type ReadAdultRemovalOperationRequest,
  ReadAdultRemovalOperationRequestSchema,
} from '@sistemazero/core/account-removal/confirmation'
import type { AdultRemovalOperationRepository } from '../../domain/ports/adult-removal-operation.port'

/**
 * Confirmação da remoção adulta V2 pelo próprio superadmin regular atual. O repositório revalida
 * sessão, papel, caso e escopo na mesma transação; nada aqui confia em aprovação do navegador.
 */
export class AdultRemovalOperationService {
  constructor(private readonly repository: AdultRemovalOperationRepository) {}
  confirm(request: ConfirmAdultRemovalRequest) {
    return this.repository.confirm(ConfirmAdultRemovalRequestSchema.parse(request))
  }
  read(request: ReadAdultRemovalOperationRequest) {
    return this.repository.read(ReadAdultRemovalOperationRequestSchema.parse(request))
  }
}
