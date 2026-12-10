import {
  type CancelAdultRemovalCaseRequest,
  CancelAdultRemovalCaseRequestSchema,
  type CaptureAdultRemovalCaseRequest,
  CaptureAdultRemovalCaseRequestSchema,
  type ReadAdultRemovalCaseRequest,
  ReadAdultRemovalCaseRequestSchema,
} from '@sistemazero/core/account-removal/case'
import type {
  AdultRemovalCaseRepository,
  AdultRemovalSoleGuardianCheck,
} from '../../domain/ports/adult-removal-case.port'

export class AdultRemovalCaseService {
  constructor(
    private readonly repository: AdultRemovalCaseRepository,
    /** Sem ela (dublês antigos), a regra do responsável único não é conferida aqui. */
    private readonly soleGuardian?: AdultRemovalSoleGuardianCheck,
  ) {}
  async capture(request: CaptureAdultRemovalCaseRequest) {
    const parsed = CaptureAdultRemovalCaseRequestSchema.parse(request)
    await this.soleGuardian?.assertNotSoleGuardian(parsed.command.target.accountId)
    return this.repository.capture(parsed)
  }
  cancel(request: CancelAdultRemovalCaseRequest) {
    return this.repository.cancel(CancelAdultRemovalCaseRequestSchema.parse(request))
  }
  read(request: ReadAdultRemovalCaseRequest) {
    return this.repository.read(ReadAdultRemovalCaseRequestSchema.parse(request))
  }
}
