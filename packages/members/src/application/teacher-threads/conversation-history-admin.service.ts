import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import { CaptureConversationHistorySchema } from '../../domain/conversations/conversation-history'
import { ActivateConversationSourceSchema } from '../../domain/conversations/conversation-source-control'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import type { ConversationHistoryAdminIndexReader } from '../../domain/ports/conversation-history-admin-index.port'
import { ConversationHistoryAdminIndexQuerySchema } from '../../domain/ports/conversation-history-admin-index.port'
import type { ConversationHistoryPlanRepository } from '../../domain/ports/conversation-history-plan-repository.port'
import type { ConversationSourceActivationRepository } from '../../domain/ports/conversation-source-control-repository.port'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'
import type { BackupConversationHistoryService } from './backup-conversation-history.service'
import type { ClassifyConversationHistoryService } from './classify-conversation-history.service'
import type { FreezeConversationSourceService } from './freeze-conversation-source.service'
import type { GetConversationHistoryCaseService } from './get-conversation-history-case.service'
import type { ImportConversationHistoryService } from './import-conversation-history.service'
import type { ReconcileConversationHistoryService } from './reconcile-conversation-history.service'

type Actor = StaffConversationRequest['actor']
/** Public administrative integration; every authority comes afresh from Auth, never from a body. */
export class ConversationHistoryAdminService {
  constructor(
    private readonly deps: {
      authority: StaffConversationAuthority
      index: ConversationHistoryAdminIndexReader
      plans: ConversationHistoryPlanRepository
      activation: ConversationSourceActivationRepository
      cases: Pick<GetConversationHistoryCaseService, 'execute'>
      classifier: Pick<ClassifyConversationHistoryService, 'execute'>
      backups: Pick<BackupConversationHistoryService, 'execute'>
      imports: Pick<ImportConversationHistoryService, 'execute'>
      freeze: Pick<FreezeConversationSourceService, 'execute'>
      reconciliation: Pick<ReconcileConversationHistoryService, 'execute'>
      clock: () => Date
    },
  ) {}

  private async manage(actor: Actor) {
    const request = StaffConversationRequestSchema.parse({ actor, action: 'manage' })
    let proof: Awaited<ReturnType<StaffConversationAuthority['read']>>
    try {
      proof = await this.deps.authority.read(request)
    } catch {
      throw new StaffConversationAuthorityUnavailableError()
    }
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== request.action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state !== 'resolved')
      throw new ForbiddenError('Esta operação exige autorização administrativa atual.')
    if (!TEAM_ADMIN_ROLES.some((role) => role === proof.role))
      throw new ForbiddenError('Esta operação exige uma conta administrativa atual.')
    return captureStaffConversationWindow(proof, 'manage', this.deps.clock)
  }

  async index(actor: Actor, input: unknown) {
    const query = ConversationHistoryAdminIndexQuerySchema.parse(input),
      current = await this.manage(actor)
    const result = await this.deps.index.read(current.authorization, query)
    current.assertCurrent()
    return result
  }
  async capture(actor: Actor, input: unknown) {
    const command = CaptureConversationHistorySchema.parse(input),
      current = await this.manage(actor)
    const result = await this.deps.plans.capture(current.authorization, command)
    current.assertCurrent()
    return result
  }
  async plan(actor: Actor, input: unknown) {
    const id = IdentityUuidSchema.parse(input),
      current = await this.manage(actor)
    const result = await this.deps.plans.read(current.authorization, id)
    current.assertCurrent()
    return result
  }
  async activate(actor: Actor, input: unknown) {
    const command = ActivateConversationSourceSchema.parse(input),
      current = await this.manage(actor)
    const result = await this.deps.activation.activate(current.authorization, command)
    current.assertCurrent()
    return result
  }
  inspect(actor: Actor, input: unknown) {
    return this.deps.cases.execute(actor, input)
  }
  classify(actor: Actor, input: unknown) {
    return this.deps.classifier.execute(actor, input)
  }
  backup(actor: Actor, input: unknown) {
    return this.deps.backups.execute(actor, input)
  }
  import(actor: Actor, input: unknown) {
    return this.deps.imports.execute(actor, input)
  }
  freeze(actor: Actor, input: unknown) {
    return this.deps.freeze.execute(actor, input)
  }
  reconcile(actor: Actor, input: unknown) {
    return this.deps.reconciliation.execute(actor, input)
  }
}
