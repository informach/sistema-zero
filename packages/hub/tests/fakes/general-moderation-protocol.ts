/** Dublê de protocolo HTTP. Atomicidade, locks e outbox são provados no PostgreSQL, não por este adapter. */
import { canonicalJson } from '@sistemazero/core/creations'
import type { ModerationService } from '../../src/application/moderation/moderation.service'
import { ConcurrencyConflictError, ThreadNotFoundError } from '../../src/domain/hub-errors'
import { HubSubjectSnapshotSchema } from '../../src/domain/identity/hub-general-context'
import {
  type GeneralModerationIntent,
  type GeneralModerationResult,
  GeneralModerationResultSchema,
  GeneralReportDecisionResultSchema,
  GeneralRestrictionResultSchema,
  generalModerationIntent,
} from '../../src/domain/moderation/general-moderation-decision'
import type { GeneralModerationDecisionRepository } from '../../src/domain/ports/general-moderation-decision-repository.port'
import type { HubModerationTargetSource } from '../../src/domain/ports/hub-moderation-target-source.port'
import type { FakeMembersGateway, InMemoryThreadRepository } from './in-memory'

export function protocolModerationTargets(
  members: FakeMembersGateway,
  _clock: () => Date,
): HubModerationTargetSource {
  return {
    async read(operator, subject) {
      operator.assertCurrent()
      const subjectId = subject.kind === 'adult_account' ? subject.accountId : subject.profileId,
        snapshot = HubSubjectSnapshotSchema.parse({
          subjectKind: subject.kind,
          subjectId,
          creatorAccountSnapshotId:
            subject.kind === 'adult_account'
              ? subject.accountId
              : (members.learnerCreatorsByProfile.get(subject.profileId) ??
                members.fixtureCreatorAccountId),
          subjectCreatedAt: subject.kind === 'adult_account' ? null : '2020-01-01T00:00:00.123456Z',
        })
      return {
        subject: snapshot,
        active: true,
        checkedAt: operator.observedAt,
        validUntil: operator.validUntil,
        assertCurrent: () => operator.assertCurrent(),
      }
    },
  }
}
export function protocolModerationDecisions(
  legacy: ModerationService,
  threads: InMemoryThreadRepository,
): GeneralModerationDecisionRepository {
  const receipts = new Map<
    string,
    { actor: string; intent: GeneralModerationIntent; result: GeneralModerationResult }
  >()
  return {
    async acceptedReport() {
      return null
    },
    async acceptedRestriction() {
      return null
    },
    async accepted(operator, intent) {
      operator.assertCurrent()
      const prior = receipts.get(intent.operationId)
      if (!prior) return null
      if (
        prior.actor !== operator.authorizerAccountId ||
        canonicalJson(prior.intent) !== canonicalJson(intent)
      )
        throw new ConcurrencyConflictError()
      return prior.result
    },
    async decide(operator, target, command) {
      const intent = generalModerationIntent(command),
        prior = await this.accepted(operator, intent)
      if (prior) return prior
      const id = operator.authorizerAccountId,
        content = command.targetId,
        reason = command.reason
      if (command.action === 'appeal_accept' || command.action === 'appeal_deny') {
        if (!command.appealId) throw new ConcurrencyConflictError()
        await legacy.resolveAppeal(
          id,
          command.appealId,
          command.action === 'appeal_accept' ? 'accept' : 'deny',
          reason,
        )
      } else if (command.targetType === 'thread') {
        switch (command.action) {
          case 'approve':
            await legacy.approveThread(id, content)
            break
          case 'reject':
            await legacy.rejectThread(id, content, reason, command.moderatorName)
            break
          case 'hide':
            await legacy.hideThread(id, content, reason, command.moderatorName)
            break
          case 'delete':
            await legacy.deleteThread(id, content, reason)
            break
          case 'pin':
          case 'unpin':
            await legacy.setPinned(id, content, command.action === 'pin')
            break
          case 'lock':
          case 'unlock':
            await legacy.setLocked(id, content, command.action === 'lock')
            break
        }
      } else {
        switch (command.action) {
          case 'approve':
            await legacy.approveComment(id, content)
            break
          case 'reject':
            await legacy.rejectComment(id, content, reason)
            break
          case 'hide':
            await legacy.hideComment(id, content, reason)
            break
          case 'delete':
            await legacy.deleteComment(id, content, reason)
            break
          default:
            throw new ConcurrencyConflictError()
        }
      }
      const row =
        command.targetType === 'thread'
          ? await threads.findThreadById(content)
          : await threads.findCommentById(content)
      if (!row) throw new ThreadNotFoundError()
      const result = GeneralModerationResultSchema.parse({
        legacyState: target ? 'known' : 'classification_pending',
        operationId: command.operationId,
        targetType: command.targetType,
        targetId: content,
        status: row.status,
        version: row.version,
      })
      receipts.set(command.operationId, { actor: id, intent, result })
      return result
    },
    async resolveReport(operator, _target, command) {
      await legacy.resolveReport(operator.authorizerAccountId, command.reportId, command.action)
      return GeneralReportDecisionResultSchema.parse({
        kind: 'report',
        operationId: command.operationId,
        reportId: command.reportId,
        status: command.action === 'resolve' ? 'resolved' : 'dismissed',
      })
    },
    async restrict(operator, _target, command) {
      const userId =
        command.subject.kind === 'adult_account'
          ? command.subject.accountId
          : command.subject.profileId
      const restriction =
        command.action === 'apply'
          ? await legacy.createMuteBan(operator.authorizerAccountId, command.restriction, {
              userId,
              spaceId: command.spaceId,
              channelId: command.channelId,
              expiresAt: command.expiresAt,
              reason: command.reason,
            })
          : null
      if (command.action === 'remove')
        await legacy.removeMuteBan(
          operator.authorizerAccountId,
          command.restriction,
          userId,
          command.spaceId,
        )
      return GeneralRestrictionResultSchema.parse({
        kind: 'restriction',
        operationId: command.operationId,
        status: command.action === 'apply' ? 'applied' : 'removed',
        restriction: restriction ? { ...restriction, subject: command.subject } : null,
      })
    },
  }
}
