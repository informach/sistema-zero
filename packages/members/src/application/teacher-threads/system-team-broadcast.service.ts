import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { ConversationDeliveryLifecycleRequestSchema } from '@sistemazero/core/learning-identity'
import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import { captureConversationDeliveryLifecycle } from '../../domain/conversations/conversation-delivery-lifecycle'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import { captureStaffRecipientDirectory } from '../../domain/conversations/staff-recipient-directory'
import {
  AppendSystemTeamBroadcastRecipientsSchema,
  ConfirmSystemTeamBroadcastSchema,
  PrepareSystemTeamBroadcastSchema,
} from '../../domain/conversations/system-team-broadcast'
import {
  SystemTeamBroadcastListQuerySchema,
  SystemTeamBroadcastRecipientsQuerySchema,
} from '../../domain/conversations/system-team-broadcast-query'
import type { ConversationDeliveryLifecycleSource } from '../../domain/ports/conversation-delivery-lifecycle.port'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'
import type { StaffRecipientDirectorySource } from '../../domain/ports/staff-recipient-directory.port'
import type { SystemTeamBroadcastRepository } from '../../domain/ports/system-team-broadcast-repository.port'

/** Internal ledger orchestration. Audience/license/routing qualification is required before public composition. */
export class SystemTeamBroadcastService {
  constructor(
    private readonly authority: StaffConversationAuthority,
    private readonly directory: StaffRecipientDirectorySource,
    private readonly lifecycle: ConversationDeliveryLifecycleSource,
    private readonly repo: SystemTeamBroadcastRepository,
    private readonly clock: () => Date,
  ) {}
  private async own(
    actor: StaffConversationRequest['actor'],
    action: StaffConversationRequest['action'],
  ) {
    const request = StaffConversationRequestSchema.parse({ actor, action }),
      proof = await this.authority.read(request)
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state !== 'resolved')
      throw new ForbiddenError('Este envio exige autorização atual da equipe.')
    return captureStaffConversationWindow(proof, action, this.clock)
  }
  async list(actor: StaffConversationRequest['actor'], input: unknown = {}) {
    const query = SystemTeamBroadcastListQuerySchema.parse(input),
      current = await this.own(actor, 'read'),
      result = await this.repo.list(current.authorization, query)
    current.assertCurrent()
    return result
  }
  async detail(actor: StaffConversationRequest['actor'], idInput: unknown, input: unknown = {}) {
    const id = IdentityUuidSchema.parse(idInput),
      query = SystemTeamBroadcastRecipientsQuerySchema.parse(input),
      current = await this.own(actor, 'read'),
      result = await this.repo.detail(current.authorization, id, query)
    current.assertCurrent()
    return result
  }
  async prepare(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = PrepareSystemTeamBroadcastSchema.parse(input),
      current = await this.own(actor, 'manage')
    await this.repo.prepare(current.authorization, command)
    current.assertCurrent()
  }
  async appendSelected(actorInput: StaffConversationRequest['actor'], input: unknown) {
    const command = AppendSystemTeamBroadcastRecipientsSchema.parse(input),
      actor = StaffConversationRequestSchema.parse({ actor: actorInput, action: 'read' }).actor,
      request = { actor, query: { kind: 'select' as const, profileIds: command.profileIds } },
      current = captureStaffRecipientDirectory(
        await this.directory.read(request),
        request,
        this.clock,
      )
    await this.repo.append(current.directory, command)
    current.assertCurrent()
  }
  async preview(actor: StaffConversationRequest['actor'], input: unknown) {
    const id = IdentityUuidSchema.parse(input),
      current = await this.own(actor, 'read'),
      result = await this.repo.preview(current.authorization, id)
    current.assertCurrent()
    return result
  }
  async confirm(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = ConfirmSystemTeamBroadcastSchema.parse(input),
      current = await this.own(actor, 'manage')
    await this.repo.confirm(current.authorization, command)
    current.assertCurrent()
  }
  async cancel(actor: StaffConversationRequest['actor'], input: unknown) {
    const id = IdentityUuidSchema.parse(input),
      current = await this.own(actor, 'manage')
    await this.repo.cancel(current.authorization, id)
    current.assertCurrent()
  }
  /** At most one bounded batch. Errors propagate; a failed facts read never acknowledges a delivery. */
  async deliverNext() {
    const pending = await this.repo.pending()
    if (!pending) return []
    const request = ConversationDeliveryLifecycleRequestSchema.parse(pending),
      current = captureConversationDeliveryLifecycle(
        await this.lifecycle.read(request),
        request,
        this.clock,
      ),
      result = await this.repo.deliver(current.facts, request)
    current.assertCurrent()
    return result
  }
}
