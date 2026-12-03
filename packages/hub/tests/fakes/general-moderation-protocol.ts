/** Dublê de protocolo HTTP. Atomicidade, locks e outbox são provados no PostgreSQL, não por este adapter. */
import { canonicalJson } from '@sistemazero/core/creations'
import type { ModerationService } from '../../src/application/moderation/moderation.service'
import { ConcurrencyConflictError, ThreadNotFoundError } from '../../src/domain/hub-errors'
import {
  HubInstitutionAuthorityUnavailableError,
  HubSubjectSnapshotSchema,
} from '../../src/domain/identity/hub-general-context'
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
import type { ModerationRepository } from '../../src/domain/ports/moderation-repository.port'
import type { FakeMembersGateway, InMemoryThreadRepository } from './in-memory'

/**
 * Espelho da fronteira `general-moderation-boundary.ts` nas LEITURAS da equipe
 * (`DrizzleGeneralModerationRepository.staffRead`): a equipe do Sistema Zero só lê filas, pedidos e
 * restrições de espaços SEM instituição, filtrando antes do limite e da contagem. O predicado SQL
 * real é provado em `tests/db/general-subjects.test.ts`; este dublê só reproduz o contrato HTTP.
 */
export function systemModerationReads<T extends ModerationRepository>(
  repository: T,
  institutionalSpace: (spaceId: string) => boolean,
): T {
  const everything = { limit: Number.MAX_SAFE_INTEGER, offset: 0 }
  const page = <Row extends { spaceId: string }>(
    rows: Row[],
    opts: { limit: number; offset: number },
  ) => {
    const kept = rows.filter((row) => !institutionalSpace(row.spaceId))
    return { items: kept.slice(opts.offset, opts.offset + opts.limit), total: kept.length }
  }
  const boundary: Pick<
    ModerationRepository,
    | 'listPending'
    | 'listReports'
    | 'listAppeals'
    | 'findReportById'
    | 'findAppealById'
    | 'listMutesBans'
  > = {
    listPending: async (opts) =>
      page((await repository.listPending({ ...opts, ...everything })).items, opts),
    listReports: async (opts) =>
      page((await repository.listReports({ ...opts, ...everything })).items, opts),
    listAppeals: async (opts) =>
      page((await repository.listAppeals({ ...opts, ...everything })).items, opts),
    findReportById: async (id) => {
      const report = await repository.findReportById(id)
      return report && !institutionalSpace(report.spaceId) ? report : null
    },
    findAppealById: async (id) => {
      const appeal = await repository.findAppealById(id)
      return appeal && !institutionalSpace(appeal.spaceId) ? appeal : null
    },
    listMutesBans: async (spaceId) => {
      if (institutionalSpace(spaceId)) throw new HubInstitutionAuthorityUnavailableError()
      return repository.listMutesBans(spaceId)
    },
  }
  return new Proxy(repository, {
    get(target, property) {
      if (Object.hasOwn(boundary, property)) return Reflect.get(boundary, property)
      const value: unknown = Reflect.get(target, property, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
}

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
  /** Espelho de `assertSystemModerationSpace`: decisão em espaço de instituição não é da equipe. */
  institutionalSpace: (spaceId: string) => boolean = () => false,
): GeneralModerationDecisionRepository {
  const assertSystemContent = (targetType: 'thread' | 'comment', targetId: string) => {
    const comment =
      targetType === 'comment' ? threads.comments.find((row) => row.id === targetId) : null
    const thread = threads.threads.find((row) => row.id === (comment?.threadId ?? targetId))
    const space = thread ? threads.scopeForChannel?.(thread.channelId) : undefined
    if (space && institutionalSpace(space.id)) throw new HubInstitutionAuthorityUnavailableError()
  }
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
      assertSystemContent(command.targetType, command.targetId)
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
      if (institutionalSpace(command.spaceId)) throw new HubInstitutionAuthorityUnavailableError()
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
