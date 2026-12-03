import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { ConversationDeliveryLifecycleRequestSchema } from '@sistemazero/core/learning-identity'
import {
  type StaffConversationAuthorization,
  StaffConversationAuthorizationSchema,
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import type { BroadcastEligibilityReader } from '../../domain/conversations/broadcast-eligibility'
import { captureBroadcastEligibility } from '../../domain/conversations/broadcast-eligibility'
import { captureConversationDeliveryLifecycle } from '../../domain/conversations/conversation-delivery-lifecycle'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import { captureStaffRecipientDirectory } from '../../domain/conversations/staff-recipient-directory'
import {
  AppendSystemTeamBroadcastRecipientsSchema,
  ConfirmSystemTeamBroadcastSchema,
  type PrepareSystemTeamBroadcast,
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
import { canonicalJson } from '../../domain/shared/stable-json'

/** Platform broadcast orchestration: sealed audience, current authority and native per-profile coverage. */
export class SystemTeamBroadcastService {
  constructor(
    private readonly authority: StaffConversationAuthority,
    private readonly directory: StaffRecipientDirectorySource,
    private readonly lifecycle: ConversationDeliveryLifecycleSource,
    private readonly repo: SystemTeamBroadcastRepository,
    private readonly clock: () => Date,
    private readonly eligibility: BroadcastEligibilityReader,
  ) {}
  private async own(
    actor: StaffConversationRequest['actor'],
    action: StaffConversationRequest['action'],
  ) {
    const request = StaffConversationRequestSchema.parse({ actor, action })
    let proof: StaffConversationAuthorization
    try {
      proof = StaffConversationAuthorizationSchema.parse(await this.authority.read(request))
    } catch {
      throw new StaffConversationAuthorityUnavailableError()
    }
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state === 'unavailable') throw new StaffConversationAuthorityUnavailableError()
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
    const manage = await this.own(actor, 'manage'),
      prepared = await this.repo.prepared(manage.authorization, command.broadcastId)
    if (!prepared) throw new ValidationError('Prévia inexistente.')
    const requestLicense = {
        broadcastId: command.broadcastId,
        audience: prepared.audience,
        profileIds: command.profileIds,
      },
      license = await this.eligibility.read(requestLicense, {
        kind: 'selection',
        actor,
        directory: current.directory,
      }),
      window = captureBroadcastEligibility(license, requestLicense, this.clock)
    if (window.facts.records.some((row) => row.state !== 'eligible'))
      throw new ValidationError('O público mudou. Prepare uma nova prévia.')
    await this.repo.append(current.directory, command, license, manage.authorization)
    window.assertCurrent()
    manage.assertCurrent()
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
  async prepareAudience(
    actor: StaffConversationRequest['actor'],
    input: unknown,
    authorName: string | null,
  ) {
    const publicCommand = PrepareSystemTeamBroadcastSchema.omit({
        selection: true,
        authorName: true,
      }).parse(input),
      current = await this.own(actor, 'manage'),
      existing = await this.repo.prepared(current.authorization, publicCommand.id)
    current.assertCurrent()
    let command: PrepareSystemTeamBroadcast
    if (existing) {
      if (
        existing.title !== publicCommand.title ||
        existing.body !== publicCommand.body ||
        canonicalJson(existing.audience) !== canonicalJson(publicCommand.audience) ||
        !existing.selection
      )
        throw new ValidationError('Este envio já possui outra prévia. Prepare um novo recado.')
      const detail = await this.detail(actor, existing.id)
      if (detail.state === 'cancelled')
        throw new ValidationError('Este envio foi cancelado. Prepare um novo recado.')
      if (detail.state === 'confirmed') return detail
      command = existing
    } else {
      const selected = new Set<string>(),
        audience = publicCommand.audience
      let after: string | null = null
      const seen = new Set<string>()
      for (;;) {
        const query =
            audience.kind === 'student'
              ? { kind: 'select' as const, profileIds: [audience.profileId] }
              : { kind: 'search' as const, q: '', after, limit: 50 },
          request = { actor, query },
          directory = captureStaffRecipientDirectory(
            await this.directory.read(request),
            request,
            this.clock,
          ),
          ids = directory.directory.records.map((row) => row.profileId)
        if (ids.length) {
          const expected = { broadcastId: publicCommand.id, audience, profileIds: ids },
            license = captureBroadcastEligibility(
              await this.eligibility.read(expected, {
                kind: 'selection',
                actor,
                directory: directory.directory,
              }),
              expected,
              this.clock,
            )
          for (const row of license.facts.records)
            if (row.state === 'eligible') selected.add(row.profileId)
          license.assertCurrent()
        }
        directory.assertCurrent()
        const next = directory.directory.page.nextCursor
        if (audience.kind === 'student' || next === null) break
        if (seen.has(next)) throw new StaffConversationAuthorityUnavailableError()
        seen.add(next)
        after = next
      }
      if (!selected.size) throw new ValidationError('Nenhum aluno ativo com acesso a este público.')
      command = PrepareSystemTeamBroadcastSchema.parse({
        ...publicCommand,
        authorName,
        selection: { profileIds: [...selected].sort() },
      })
      await this.prepare(actor, command)
    }
    if (!command.selection) throw new StaffConversationAuthorityUnavailableError()
    for (let start = 0; start < command.selection.profileIds.length; start += 50)
      await this.appendSelected(actor, {
        broadcastId: command.id,
        profileIds: command.selection.profileIds.slice(start, start + 50),
      })
    return this.detail(actor, command.id)
  }
  async confirmAudience(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = ConfirmSystemTeamBroadcastSchema.parse(input),
      current = await this.own(actor, 'manage'),
      original = await this.repo.prepared(current.authorization, command.broadcastId)
    current.assertCurrent()
    if (!original?.selection)
      throw new ValidationError('Prepare uma prévia completa antes de confirmar.')
    await this.confirm(actor, command)
    return this.detail(actor, command.broadcastId)
  }
  async retryAudience(actor: StaffConversationRequest['actor'], id: string) {
    const current = await this.own(actor, 'manage'),
      original = await this.repo.prepared(current.authorization, id)
    current.assertCurrent()
    if (!original) throw new ValidationError('Envio não encontrado.')
    const detail = await this.detail(actor, id)
    if (detail.state !== 'confirmed')
      throw new ValidationError('Somente entregas confirmadas podem ser retomadas.')
    await this.deliverNext(id)
    return this.detail(actor, id)
  }
  private async deliverLicensed(
    facts: Parameters<SystemTeamBroadcastRepository['deliver']>[0],
    request: Parameters<SystemTeamBroadcastRepository['deliver']>[1],
    assertLifecycle: () => unknown,
  ) {
    const audience = await this.repo.deliveryAudience(request)
    const expected = { broadcastId: request.operationId, audience, profileIds: request.profileIds },
      license = await this.eligibility.read(expected, { kind: 'delivery', lifecycle: facts }),
      current = captureBroadcastEligibility(license, expected, this.clock)
    const result = await this.repo.deliver(facts, request, license)
    assertLifecycle()
    current.assertCurrent()
    return result
  }
  /** At most one bounded batch. Errors propagate; a failed facts read never acknowledges a delivery. */
  async deliverNext(id?: string) {
    const pending = await this.repo.pending(id)
    if (!pending) return []
    const request = ConversationDeliveryLifecycleRequestSchema.parse(pending),
      current = captureConversationDeliveryLifecycle(
        await this.lifecycle.read(request),
        request,
        this.clock,
      ),
      result = await this.deliverLicensed(current.facts, request, current.assertCurrent)
    current.assertCurrent()
    return result
  }
}
