import { randomUUID } from 'node:crypto'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import {
  AppealNotFoundError,
  ReportNotFoundError,
  ThreadNotFoundError,
} from '../../domain/hub-errors'
import type { HubActorIdentityContext } from '../../domain/identity/hub-actor-identity'
import {
  HubSubjectClassificationRequiredError,
  type HubSubjectSnapshot,
  requireHubGeneralModerator,
  requireHubGeneralStaff,
  sameHubSubject,
} from '../../domain/identity/hub-general-context'
import {
  type GeneralModerationCommand,
  GeneralModerationCommandSchema,
  GeneralModerationIntentSchema,
  GeneralReportDecisionCommandSchema,
  GeneralRestrictionCommandSchema,
} from '../../domain/moderation/general-moderation-decision'
import type { MuteBanKind } from '../../domain/moderation/mute-ban'
import type { GeneralModerationDecisionRepository } from '../../domain/ports/general-moderation-decision-repository.port'
import type { HubModerationTargetSource } from '../../domain/ports/hub-moderation-target-source.port'
import type { ModerationRepository } from '../../domain/ports/moderation-repository.port'
import type { ThreadRepository } from '../../domain/ports/thread-repository.port'
import type { Actor } from '../access/access-resolution.service'
import { requireHubGeneralActor } from '../access/general-actor'
import type { ModerationService } from './moderation.service'

type ReadFacade = Pick<
  ModerationService,
  'listPending' | 'listReports' | 'listAppeals' | 'listMutesBans'
>
export interface GeneralMuteBanCommand {
  subject: LearningSubject
  spaceId: string
  channelId?: string | null
  expiresAt?: string | null
  reason?: string | null
  operationId?: string
}
const subjectRef = (snapshot: HubSubjectSnapshot): LearningSubject =>
  snapshot.subjectKind === 'adult_account'
    ? { kind: 'adult_account', accountId: snapshot.subjectId }
    : { kind: 'learner_profile', profileId: snapshot.subjectId }

/** Todas as ações gerais usam operador atual. Não despacha recompensa/recado fora do ledger. */
export class GeneralModerationService {
  constructor(
    private readonly deps: {
      threads: ThreadRepository
      moderation: ModerationRepository
      decisions: GeneralModerationDecisionRepository
      targets: HubModerationTargetSource
      reads: (context: HubActorIdentityContext) => ReadFacade
      clock: () => Date
      id?: () => string
    },
  ) {}
  private staff(actor: Actor) {
    return requireHubGeneralStaff(requireHubGeneralActor(actor))
  }
  private moderator(actor: Actor) {
    return requireHubGeneralModerator(requireHubGeneralActor(actor))
  }
  private async target(
    context: HubActorIdentityContext,
    snapshot: HubSubjectSnapshot | null | undefined,
    operationId: string,
  ) {
    if (!snapshot) return null
    const target = await this.deps.targets.read(context, subjectRef(snapshot), operationId)
    if (!sameHubSubject(target.subject, snapshot)) throw new HubSubjectClassificationRequiredError()
    return target
  }
  private async content(
    actor: Actor,
    id: string,
    type: 'thread' | 'comment',
    action: GeneralModerationCommand['action'],
    reason?: string | null,
    moderatorName?: string | null,
    operationId?: string,
    appealId: string | null = null,
  ) {
    const context = this.moderator(actor),
      operation = operationId ?? (this.deps.id ?? randomUUID)(),
      intent = GeneralModerationIntentSchema.parse({
        operationId: operation,
        targetType: type,
        targetId: id,
        action,
        reason: reason?.trim() || null,
        appealId,
      })
    const accepted = await this.deps.decisions.accepted(context, intent)
    if (accepted) return { ok: true as const }
    const row =
      type === 'thread'
        ? await this.deps.threads.findThreadById(id, context)
        : await this.deps.threads.findCommentById(id, context)
    context.assertCurrent()
    if (!row) throw new ThreadNotFoundError()
    const thread =
      'threadId' in row ? await this.deps.threads.findThreadById(row.threadId, context) : row
    if (!thread) throw new ThreadNotFoundError()
    const target = await this.target(context, row.authorSubject, operation)
    if (!target && !['hide', 'delete'].includes(action))
      throw new HubSubjectClassificationRequiredError()
    const command = GeneralModerationCommandSchema.parse({
      operationId: operation,
      targetType: type,
      targetId: row.id,
      expectedVersion: row.version,
      action,
      reason: reason?.trim() || null,
      moderatorName: moderatorName ?? null,
      appealId,
      expectedChannelId: thread.channelId,
    })
    await this.deps.decisions.decide(context, target, command, this.deps.clock())
    context.assertCurrent()
    return { ok: true as const }
  }
  async approveThread(actor: Actor, id: string, operationId?: string) {
    return this.content(actor, id, 'thread', 'approve', null, null, operationId)
  }
  async approveComment(actor: Actor, id: string, operationId?: string) {
    return this.content(actor, id, 'comment', 'approve', null, null, operationId)
  }
  async rejectThread(
    actor: Actor,
    id: string,
    reason?: string | null,
    name?: string | null,
    operationId?: string,
  ) {
    return this.content(actor, id, 'thread', 'reject', reason, name, operationId)
  }
  async rejectComment(actor: Actor, id: string, reason?: string | null, operationId?: string) {
    return this.content(actor, id, 'comment', 'reject', reason, null, operationId)
  }
  async hideThread(
    actor: Actor,
    id: string,
    reason?: string | null,
    name?: string | null,
    operationId?: string,
  ) {
    return this.content(actor, id, 'thread', 'hide', reason, name, operationId)
  }
  async hideComment(actor: Actor, id: string, reason?: string | null, operationId?: string) {
    return this.content(actor, id, 'comment', 'hide', reason, null, operationId)
  }
  async deleteThread(actor: Actor, id: string, reason?: string | null, operationId?: string) {
    return this.content(actor, id, 'thread', 'delete', reason, null, operationId)
  }
  async deleteComment(actor: Actor, id: string, reason?: string | null, operationId?: string) {
    return this.content(actor, id, 'comment', 'delete', reason, null, operationId)
  }
  async setPinned(actor: Actor, id: string, pinned: boolean, operationId?: string) {
    return this.content(actor, id, 'thread', pinned ? 'pin' : 'unpin', null, null, operationId)
  }
  async setLocked(actor: Actor, id: string, locked: boolean, operationId?: string) {
    return this.content(actor, id, 'thread', locked ? 'lock' : 'unlock', null, null, operationId)
  }
  async resolveAppeal(
    actor: Actor,
    id: string,
    action: 'accept' | 'deny',
    note?: string | null,
    operationId?: string,
  ) {
    const context = this.moderator(actor),
      appeal = await this.deps.moderation.findAppealById(id, context)
    if (!appeal) throw new AppealNotFoundError()
    return this.content(
      actor,
      appeal.targetId,
      appeal.targetType,
      action === 'accept' ? 'appeal_accept' : 'appeal_deny',
      note,
      null,
      operationId,
      id,
    )
  }
  private async read<T>(actor: Actor, work: (reader: ReadFacade) => Promise<T>) {
    const context = this.staff(actor),
      result = await work(this.deps.reads(context))
    context.assertCurrent()
    return result
  }
  listPending(actor: Actor, options: Parameters<ReadFacade['listPending']>[0]) {
    return this.read(actor, (reader) => reader.listPending(options))
  }
  listReports(actor: Actor, options: Parameters<ReadFacade['listReports']>[0]) {
    return this.read(actor, (reader) => reader.listReports(options))
  }
  listAppeals(actor: Actor, options: Parameters<ReadFacade['listAppeals']>[0]) {
    return this.read(actor, (reader) => reader.listAppeals(options))
  }
  listMutesBans(actor: Actor, spaceId: string) {
    return this.read(actor, (reader) => reader.listMutesBans(spaceId))
  }
  async resolveReport(
    actor: Actor,
    id: string,
    action: 'resolve' | 'dismiss',
    operationId?: string,
  ) {
    const context = this.moderator(actor),
      operation = operationId ?? (this.deps.id ?? randomUUID)(),
      command = GeneralReportDecisionCommandSchema.parse({
        operationId: operation,
        reportId: id,
        action,
      })
    if (await this.deps.decisions.acceptedReport(context, command)) return { ok: true as const }
    const report = await this.deps.moderation.findReportById(id, context)
    if (!report) throw new ReportNotFoundError()
    const target = await this.target(context, report.reporterSubject, operation)
    await this.deps.decisions.resolveReport(context, target, command, this.deps.clock())
    context.assertCurrent()
    return { ok: true as const }
  }
  async createMuteBan(actor: Actor, kind: MuteBanKind, input: GeneralMuteBanCommand) {
    const context = this.moderator(actor),
      operation = input.operationId ?? (this.deps.id ?? randomUUID)(),
      command = GeneralRestrictionCommandSchema.parse({
        operationId: operation,
        action: 'apply',
        restriction: kind,
        subject: input.subject,
        spaceId: input.spaceId,
        channelId: input.channelId ?? null,
        expiresAt: input.expiresAt ?? null,
        reason: input.reason?.trim() || null,
      })
    const accepted = await this.deps.decisions.acceptedRestriction(context, command)
    if (accepted?.restriction) return accepted.restriction
    const target = await this.deps.targets.read(context, command.subject, operation)
    const result = await this.deps.decisions.restrict(context, target, command, this.deps.clock())
    context.assertCurrent()
    if (!result.restriction) throw new HubSubjectClassificationRequiredError()
    return result.restriction
  }
  async removeMuteBan(
    actor: Actor,
    kind: MuteBanKind,
    input: Pick<GeneralMuteBanCommand, 'subject' | 'spaceId' | 'operationId'>,
  ) {
    const context = this.moderator(actor),
      operation = input.operationId ?? (this.deps.id ?? randomUUID)(),
      command = GeneralRestrictionCommandSchema.parse({
        operationId: operation,
        action: 'remove',
        restriction: kind,
        subject: input.subject,
        spaceId: input.spaceId,
        channelId: null,
        expiresAt: null,
        reason: null,
      })
    if (await this.deps.decisions.acceptedRestriction(context, command))
      return { ok: true as const }
    const target = await this.deps.targets.read(context, command.subject, operation)
    await this.deps.decisions.restrict(context, target, command, this.deps.clock())
    context.assertCurrent()
    return { ok: true as const }
  }
}
