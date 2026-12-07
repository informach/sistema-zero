import {
  type ConfirmAdultRemovalRequest,
  ConfirmAdultRemovalRequestSchema,
  type ReadAdultRemovalOperationRequest,
  ReadAdultRemovalOperationRequestSchema,
} from '@sistemazero/core/account-removal/confirmation'
import type { AdultRemovalSoleGuardianCheck } from '../../domain/ports/adult-removal-case.port'
import type { AdultRemovalOperationRepository } from '../../domain/ports/adult-removal-operation.port'

/**
 * Confirmação da remoção adulta V2 pelo próprio superadmin regular atual. O repositório revalida
 * sessão, papel, caso e escopo na mesma transação; nada aqui confia em aprovação do navegador.
 */
export class AdultRemovalOperationService {
  constructor(
    private readonly repository: AdultRemovalOperationRepository,
    /** Sem ela (dublês antigos), a regra do responsável único não é conferida aqui. */
    private readonly soleGuardian?: AdultRemovalSoleGuardianCheck,
  ) {}
  async confirm(request: ConfirmAdultRemovalRequest) {
    const parsed = ConfirmAdultRemovalRequestSchema.parse(request)
    // Ninguém fica sem responsável: a criança só com este adulto barra a remoção (07/12/2026).
    await this.soleGuardian?.assertNotSoleGuardian(parsed.command.target.accountId)
    return this.repository.confirm(parsed)
  }
  read(request: ReadAdultRemovalOperationRequest) {
    return this.repository.read(ReadAdultRemovalOperationRequestSchema.parse(request))
  }
}
