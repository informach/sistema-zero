import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, gt, isNull, or, sql } from 'drizzle-orm'
import type { z } from 'zod'
import {
  AppealNotAllowedError,
  AppealNotFoundError,
  ConcurrencyConflictError,
  InvalidModerationStateError,
  ReportNotFoundError,
  ThreadNotFoundError,
} from '../../../domain/hub-errors'
import {
  type HubActorIdentityContext,
  HubActorIdentityDeniedError,
} from '../../../domain/identity/hub-actor-identity'
import {
  HubSubjectClassificationRequiredError,
  sameHubSubject,
} from '../../../domain/identity/hub-general-context'
import {
  type GeneralModerationCommand,
  GeneralModerationCommandSchema,
  type GeneralModerationEffect,
  GeneralModerationEffectSchema,
  type GeneralModerationIntent,
  GeneralModerationIntentSchema,
  type GeneralModerationReceipt,
  type GeneralModerationResult,
  GeneralModerationResultSchema,
  type GeneralReportDecisionCommand,
  GeneralReportDecisionCommandSchema,
  GeneralReportDecisionResultSchema,
  type GeneralRestrictionCommand,
  GeneralRestrictionCommandSchema,
  type GeneralRestrictionResult,
  GeneralRestrictionResultSchema,
  generalModerationIntent,
} from '../../../domain/moderation/general-moderation-decision'
import type { GeneralModerationDecisionRepository } from '../../../domain/ports/general-moderation-decision-repository.port'
import type { HubModerationTarget } from '../../../domain/ports/hub-moderation-target-source.port'
import type { ContentStatus } from '../../../domain/thread/thread'
import { lockContentTarget } from './content-lock'
import { transitionCommentInTransaction, transitionThreadInTransaction } from './content-transition'
import type { Database } from './db'
import { assertSystemModerationSpace, systemModerationChannel } from './general-moderation-boundary'
import {
  type GeneralHubWork,
  readGeneralContentSubject,
  requireGeneralContentSubject,
  withGeneralHubOperation,
} from './general-subject-context'
import {
  appeals,
  channels,
  comments,
  generalModerationDecisions,
  generalModerationOutbox,
  moderationActions,
  mutesBans,
  reports,
  threads,
} from './schema'

/** Decisão+motivo+auditoria+recursos+eventos são uma TX; consumidor final pertence à coordenação. */
export class DrizzleGeneralModerationDecisionRepository
  implements GeneralModerationDecisionRepository
{
  constructor(private readonly db: Database) {}
  async accepted(
    operator: HubActorIdentityContext,
    input: GeneralModerationIntent,
  ): Promise<GeneralModerationResult | null> {
    const intent = GeneralModerationIntentSchema.parse(input),
      hash = sha256Hex(canonicalJson(intent))
    if (
      operator.kind !== 'adult_account' ||
      !TEAM_ADMIN_ROLES.some((role) => role === operator.currentRole)
    )
      throw new HubActorIdentityDeniedError()
    return withGeneralHubOperation(
      this.db,
      operator,
      operator.identity.accountId,
      async (scope) => {
        const [receipt] = await scope.tx
          .select()
          .from(generalModerationDecisions)
          .where(eq(generalModerationDecisions.id, intent.operationId))
          .limit(1)
        if (!receipt) return null
        if (receipt.moderatorId !== scope.subject.subjectId || receipt.commandHash !== hash)
          throw new ConcurrencyConflictError()
        return GeneralModerationResultSchema.parse(receipt.result)
      },
    )
  }
  async decide(
    operator: HubActorIdentityContext,
    target: HubModerationTarget | null,
    input: GeneralModerationCommand,
    atInput: Date,
  ): Promise<GeneralModerationResult> {
    const command = GeneralModerationCommandSchema.parse(input),
      at = new Date(atInput.getTime()),
      commandHash = sha256Hex(canonicalJson(generalModerationIntent(command)))
    if (!Number.isFinite(at.getTime())) throw new ConcurrencyConflictError()
    if (
      operator.kind !== 'adult_account' ||
      !TEAM_ADMIN_ROLES.some((role) => role === operator.currentRole)
    )
      throw new HubActorIdentityDeniedError()
    target?.assertCurrent()
    operator.assertCurrent()
    if (!target && !['hide', 'delete'].includes(command.action))
      throw new HubSubjectClassificationRequiredError()
    return withGeneralHubOperation(
      this.db,
      operator,
      operator.identity.accountId,
      async (scope) => {
        const binding = await readGeneralContentSubject(scope.tx, {
          kind: command.targetType,
          id: command.targetId,
        })
        if (target ? !binding || !sameHubSubject(binding, target.subject) : binding !== null)
          throw new HubSubjectClassificationRequiredError()
        // Mesmo nonce serializa antes da leitura do recibo, preservando autoria e comando.
        await scope.tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`hub-general-decision:${command.operationId}`},0))`,
        )
        await scope.budget()
        const [receipt] = await scope.tx
          .select()
          .from(generalModerationDecisions)
          .where(eq(generalModerationDecisions.id, command.operationId))
          .limit(1)
        if (receipt) {
          if (
            receipt.moderatorId !== operator.identity.accountId ||
            receipt.commandHash !== commandHash ||
            (receipt.subject !== null &&
              (!target || !sameHubSubject(receipt.subject, target.subject)))
          )
            throw new ConcurrencyConflictError()
          return GeneralModerationResultSchema.parse(receipt.result)
        }
        const thread = await lockContentTarget(scope.tx, command.targetType, command.targetId, {
          kind: 'channel',
          channelId: command.expectedChannelId,
        })
        if (!thread) throw new ThreadNotFoundError()
        const channel = await systemModerationChannel(scope, thread.channelId)
        const row =
          command.targetType === 'thread'
            ? thread
            : (
                await scope.tx
                  .select()
                  .from(comments)
                  .where(eq(comments.id, command.targetId))
                  .limit(1)
              )[0]
        if (!row) throw new ThreadNotFoundError()
        if (row.version !== command.expectedVersion) throw new ConcurrencyConflictError()
        if (
          command.targetType === 'comment' &&
          ['pin', 'unpin', 'lock', 'unlock'].includes(command.action)
        )
          throw new InvalidModerationStateError()
        const approving = command.action === 'approve' || command.action === 'appeal_accept'
        if (approving && !target?.active) throw new HubActorIdentityDeniedError()
        if (
          command.action === 'appeal_accept' &&
          command.targetType === 'thread' &&
          thread.isShowcase &&
          row.status === 'rejected'
        )
          throw new AppealNotAllowedError()
        if (command.action.startsWith('appeal_')) {
          if (!command.appealId) throw new AppealNotFoundError()
          const [appeal] = await scope.tx
            .select()
            .from(appeals)
            .where(eq(appeals.id, command.appealId))
            .for('update')
            .limit(1)
          if (
            appeal?.status !== 'open' ||
            appeal.targetType !== command.targetType ||
            appeal.targetId !== command.targetId
          )
            throw new AppealNotFoundError()
          if (!target) throw new HubSubjectClassificationRequiredError()
          await requireGeneralContentSubject(
            scope.tx,
            { kind: 'appeal', id: appeal.id },
            target.subject,
          )
        } else if (command.appealId) throw new ConcurrencyConflictError()
        await scope.budget()
        let next: ContentStatus = row.status
        let allowed: readonly ContentStatus[] = []
        switch (command.action) {
          case 'approve':
            next = 'visible'
            allowed = ['pending']
            break
          case 'appeal_accept':
            next = 'visible'
            allowed = ['hidden', 'rejected']
            break
          case 'reject':
            next = 'rejected'
            allowed = ['pending', 'visible']
            break
          case 'hide':
            next = 'hidden'
            allowed = ['visible']
            break
          case 'delete':
            next = 'deleted'
            allowed = ['pending', 'visible', 'hidden', 'rejected']
            break
        }
        if (allowed.length) {
          const outcome =
            command.targetType === 'thread'
              ? await transitionThreadInTransaction(
                  scope.tx,
                  row.id,
                  next,
                  allowed,
                  at,
                  approving,
                  { kind: 'channel', channelId: command.expectedChannelId },
                )
              : await transitionCommentInTransaction(scope.tx, row.id, next, allowed, at, {
                  kind: 'channel',
                  channelId: command.expectedChannelId,
                })
          if (outcome !== 'updated') throw new InvalidModerationStateError()
        }
        const version = row.version + 1
        if (command.targetType === 'thread')
          await scope.tx
            .update(threads)
            .set({
              version,
              ...(command.action === 'pin'
                ? { isPinned: true }
                : command.action === 'unpin'
                  ? { isPinned: false }
                  : command.action === 'lock'
                    ? { isLocked: true }
                    : command.action === 'unlock'
                      ? { isLocked: false }
                      : {}),
            })
            .where(eq(threads.id, row.id))
        else await scope.tx.update(comments).set({ version }).where(eq(comments.id, row.id))
        const removed = ['reject', 'hide', 'delete'].includes(command.action)
        if (removed) {
          if (command.targetType === 'thread')
            await scope.tx
              .update(threads)
              .set({
                moderatedAt: at,
                moderationReason: command.reason,
                moderationSource: 'equipe',
              })
              .where(eq(threads.id, row.id))
          else
            await scope.tx
              .update(comments)
              .set({
                moderatedAt: at,
                moderationReason: command.reason,
                moderationSource: 'equipe',
              })
              .where(eq(comments.id, row.id))
          await scope.tx
            .update(reports)
            .set({
              status: 'resolved',
              outcome: 'removed',
              resolvedBy: operator.identity.accountId,
              resolvedAt: at,
            })
            .where(
              and(
                eq(reports.targetType, command.targetType),
                eq(reports.targetId, row.id),
                eq(reports.status, 'open'),
              ),
            )
          if (command.action === 'delete')
            await scope.tx
              .update(appeals)
              .set({
                status: 'denied',
                resolutionNote: null,
                resolvedBy: operator.identity.accountId,
                resolvedAt: at,
              })
              .where(
                and(
                  eq(appeals.targetType, command.targetType),
                  eq(appeals.targetId, row.id),
                  eq(appeals.status, 'open'),
                ),
              )
        }
        if (command.appealId)
          await scope.tx
            .update(appeals)
            .set({
              status: command.action === 'appeal_accept' ? 'accepted' : 'denied',
              resolutionNote: command.reason,
              resolvedBy: operator.identity.accountId,
              resolvedAt: at,
            })
            .where(eq(appeals.id, command.appealId))
        const result = GeneralModerationResultSchema.parse({
          legacyState: target ? 'known' : 'classification_pending',
          operationId: command.operationId,
          targetType: command.targetType,
          targetId: row.id,
          status: next,
          version,
        })
        await scope.budget()
        await scope.tx.insert(generalModerationDecisions).values({
          id: command.operationId,
          moderatorId: operator.identity.accountId,
          targetType: command.targetType,
          targetId: row.id,
          expectedVersion: command.expectedVersion,
          action: command.action,
          subject: target?.subject ?? null,
          legacyState: target ? 'known' : 'classification_pending',
          commandHash,
          result,
          createdAt: at,
        })
        const kind =
          command.action === 'appeal_accept'
            ? 'approve'
            : command.action === 'appeal_deny'
              ? 'reject'
              : command.action
        await scope.tx.insert(moderationActions).values({
          id: command.operationId,
          kind,
          spaceId: channel.spaceId,
          channelId: thread.channelId,
          targetUserId: target?.subject.subjectId ?? null,
          targetId: row.id,
          moderatorId: operator.identity.accountId,
          reason: command.reason,
          expiresAt: null,
          createdAt: at,
        })
        const effects: GeneralModerationEffect[] = []
        const common = target
          ? {
              subject: target.subject,
              contentId: row.id,
              channelId: thread.channelId,
              transitionId: command.operationId,
            }
          : null
        if (
          common &&
          approving &&
          target?.subject.subjectKind === 'learner_profile' &&
          (command.action === 'approve' || row.status === 'rejected')
        ) {
          if (command.targetType === 'comment' && thread.isShowcase)
            effects.push({ ...common, kind: 'mural_comment' })
          else if (!thread.isShowcase)
            effects.push({
              ...common,
              kind: 'community_contribution',
              contribution: command.targetType,
            })
        }
        if (
          ['hide', 'reject'].includes(command.action) &&
          command.targetType === 'thread' &&
          thread.isShowcase &&
          command.reason &&
          target?.subject.subjectKind === 'learner_profile' &&
          common
        )
          effects.push({
            ...common,
            kind: 'mural_moderation_message',
            reason: command.reason,
            title: thread.title,
            moderatorName: command.moderatorName,
          })
        for (const effect of effects) {
          const payload = GeneralModerationEffectSchema.parse(effect),
            effectId = randomUUID()
          await scope.tx.insert(generalModerationOutbox).values({
            id: effectId,
            decisionId: command.operationId,
            decisionAction: command.action,
            subject: payload.subject,
            payload,
            payloadHash: sha256Hex(canonicalJson(payload)),
            nextAttemptAt: at,
          })
        }
        scope.assertCurrent()
        target?.assertCurrent()
        return result
      },
      async (tx) => {
        const binding = await readGeneralContentSubject(tx, {
          kind: command.targetType,
          id: command.targetId,
        })
        if (target) {
          if (!binding || !sameHubSubject(binding, target.subject))
            throw new HubSubjectClassificationRequiredError()
          return [binding]
        }
        if (binding) throw new HubSubjectClassificationRequiredError()
        return []
      },
      target ?? undefined,
    )
  }
  private async acceptedState<T extends GeneralModerationReceipt>(
    operator: HubActorIdentityContext,
    command: GeneralReportDecisionCommand | GeneralRestrictionCommand,
    schema: z.ZodType<T>,
  ): Promise<T | null> {
    if (
      operator.kind !== 'adult_account' ||
      !TEAM_ADMIN_ROLES.some((role) => role === operator.currentRole)
    )
      throw new HubActorIdentityDeniedError()
    const hash = sha256Hex(canonicalJson(command))
    return withGeneralHubOperation(
      this.db,
      operator,
      operator.identity.accountId,
      async (scope) => {
        await scope.budget()
        const [receipt] = await scope.tx
          .select()
          .from(generalModerationDecisions)
          .where(eq(generalModerationDecisions.id, command.operationId))
          .limit(1)
        if (!receipt) return null
        if (receipt.moderatorId !== scope.subject.subjectId || receipt.commandHash !== hash)
          throw new ConcurrencyConflictError()
        return schema.parse(receipt.result)
      },
    )
  }
  acceptedReport(operator: HubActorIdentityContext, command: GeneralReportDecisionCommand) {
    return this.acceptedState(
      operator,
      GeneralReportDecisionCommandSchema.parse(command),
      GeneralReportDecisionResultSchema,
    )
  }
  acceptedRestriction(operator: HubActorIdentityContext, command: GeneralRestrictionCommand) {
    return this.acceptedState(
      operator,
      GeneralRestrictionCommandSchema.parse(command),
      GeneralRestrictionResultSchema,
    )
  }
  private async stateDecision<T extends GeneralModerationReceipt>(
    operator: HubActorIdentityContext,
    target: HubModerationTarget | null,
    command: GeneralReportDecisionCommand | GeneralRestrictionCommand,
    descriptor: { targetType: 'report' | 'subject'; targetId: string; action: string },
    at: Date,
    schema: z.ZodType<T>,
    work: (scope: GeneralHubWork) => Promise<T>,
  ): Promise<T> {
    if (
      operator.kind !== 'adult_account' ||
      !TEAM_ADMIN_ROLES.some((role) => role === operator.currentRole)
    )
      throw new HubActorIdentityDeniedError()
    if (!Number.isFinite(at.getTime())) throw new ConcurrencyConflictError()
    const moderatorId = operator.identity.accountId,
      commandHash = sha256Hex(canonicalJson(command))
    return withGeneralHubOperation(
      this.db,
      operator,
      moderatorId,
      async (scope) => {
        await scope.tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`hub-general-decision:${command.operationId}`},0))`,
        )
        await scope.budget()
        const [receipt] = await scope.tx
          .select()
          .from(generalModerationDecisions)
          .where(eq(generalModerationDecisions.id, command.operationId))
          .limit(1)
        if (receipt) {
          if (
            receipt.moderatorId !== moderatorId ||
            receipt.commandHash !== commandHash ||
            (receipt.subject && (!target || !sameHubSubject(receipt.subject, target.subject)))
          )
            throw new ConcurrencyConflictError()
          return schema.parse(receipt.result)
        }
        const result = schema.parse(await work(scope))
        await scope.budget()
        await scope.tx.insert(generalModerationDecisions).values({
          id: command.operationId,
          moderatorId,
          ...descriptor,
          expectedVersion: null,
          subject: target?.subject ?? null,
          legacyState: target ? 'known' : 'classification_pending',
          commandHash,
          result,
          createdAt: at,
        })
        return result
      },
      target ? [target.subject] : [],
      target ?? undefined,
    )
  }
  async resolveReport(
    operator: HubActorIdentityContext,
    target: HubModerationTarget | null,
    input: GeneralReportDecisionCommand,
    atInput: Date,
  ) {
    const command = GeneralReportDecisionCommandSchema.parse(input),
      at = new Date(atInput.getTime())
    return this.stateDecision(
      operator,
      target,
      command,
      {
        targetType: 'report',
        targetId: command.reportId,
        action: command.action === 'resolve' ? 'report_resolve' : 'report_dismiss',
      },
      at,
      GeneralReportDecisionResultSchema,
      async (scope) => {
        const [report] = await scope.tx
          .select()
          .from(reports)
          .where(eq(reports.id, command.reportId))
          .for('update')
          .limit(1)
        if (!report) throw new ReportNotFoundError()
        await assertSystemModerationSpace(scope, report.spaceId)
        const binding = await readGeneralContentSubject(scope.tx, { kind: 'report', id: report.id })
        if (target ? !binding || !sameHubSubject(binding, target.subject) : binding !== null)
          throw new HubSubjectClassificationRequiredError()
        if (report.status !== 'open') throw new InvalidModerationStateError()
        const status = command.action === 'resolve' ? ('resolved' as const) : ('dismissed' as const)
        await scope.budget()
        await scope.tx
          .update(reports)
          .set({
            status,
            resolvedBy: scope.subject.subjectId,
            resolvedAt: at,
            outcome: status === 'resolved' ? 'handled' : 'kept',
          })
          .where(and(eq(reports.id, report.id), eq(reports.status, 'open')))
        return { kind: 'report', operationId: command.operationId, reportId: report.id, status }
      },
    )
  }
  async restrict(
    operator: HubActorIdentityContext,
    target: HubModerationTarget,
    input: GeneralRestrictionCommand,
    atInput: Date,
  ) {
    const command = GeneralRestrictionCommandSchema.parse(input),
      at = new Date(atInput.getTime()),
      requested =
        command.subject.kind === 'adult_account'
          ? command.subject.accountId
          : command.subject.profileId
    if (
      target.subject.subjectKind !== command.subject.kind ||
      target.subject.subjectId !== requested
    )
      throw new HubSubjectClassificationRequiredError()
    if (command.action === 'apply' && !target.active) throw new HubActorIdentityDeniedError()
    return this.stateDecision(
      operator,
      target,
      command,
      {
        targetType: 'subject',
        targetId: requested,
        action: `${command.action}_${command.restriction}`,
      },
      at,
      GeneralRestrictionResultSchema,
      async (scope) => {
        await assertSystemModerationSpace(scope, command.spaceId)
        const [channel] = command.channelId
          ? await scope.tx
              .select({ spaceId: channels.spaceId })
              .from(channels)
              .where(eq(channels.id, command.channelId))
              .limit(1)
          : [{ spaceId: command.spaceId }]
        if (!channel || channel.spaceId !== command.spaceId) throw new ThreadNotFoundError()
        const rows = await scope.tx
          .select()
          .from(mutesBans)
          .where(
            and(
              eq(mutesBans.userId, requested),
              eq(mutesBans.spaceId, command.spaceId),
              eq(mutesBans.kind, command.restriction),
              or(isNull(mutesBans.expiresAt), gt(mutesBans.expiresAt, at)),
            ),
          )
        if (rows.some((row) => row.subjectKind === null))
          throw new HubSubjectClassificationRequiredError()
        const known = rows.filter((row) => row.subjectKind === target.subject.subjectKind)
        if (
          known.some(
            (row) =>
              row.creatorAccountSnapshotId !== target.subject.creatorAccountSnapshotId ||
              row.subjectCreatedAt !== target.subject.subjectCreatedAt,
          )
        )
          throw new HubSubjectClassificationRequiredError()
        const own = and(
          eq(mutesBans.userId, requested),
          eq(mutesBans.subjectKind, target.subject.subjectKind),
          eq(mutesBans.spaceId, command.spaceId),
          eq(mutesBans.kind, command.restriction),
        )
        await scope.budget()
        let restriction: GeneralRestrictionResult['restriction'] = null
        if (command.action === 'apply') {
          await scope.tx
            .delete(mutesBans)
            .where(
              and(
                own,
                command.channelId === null
                  ? isNull(mutesBans.channelId)
                  : eq(mutesBans.channelId, command.channelId),
              ),
            )
          const [row] = await scope.tx
            .insert(mutesBans)
            .values({
              id: command.operationId,
              userId: requested,
              spaceId: command.spaceId,
              channelId: command.channelId,
              kind: command.restriction,
              expiresAt: command.expiresAt ? new Date(command.expiresAt) : null,
              reason: command.reason,
              createdBy: scope.subject.subjectId,
              createdAt: at,
              subjectKind: target.subject.subjectKind,
              creatorAccountSnapshotId: target.subject.creatorAccountSnapshotId,
              subjectCreatedAt: target.subject.subjectCreatedAt,
            })
            .returning()
          if (!row) throw new ConcurrencyConflictError()
          restriction = {
            subject: command.subject,
            id: row.id,
            userId: row.userId,
            spaceId: row.spaceId,
            channelId: row.channelId,
            kind: row.kind,
            expiresAt: row.expiresAt?.toISOString() ?? null,
            reason: row.reason,
            createdBy: row.createdBy,
            createdAt: row.createdAt.toISOString(),
          }
        } else await scope.tx.delete(mutesBans).where(own)
        await scope.tx.insert(moderationActions).values({
          id: command.operationId,
          kind:
            command.action === 'apply'
              ? command.restriction
              : command.restriction === 'mute'
                ? 'unmute'
                : 'unban',
          spaceId: command.spaceId,
          channelId: command.channelId,
          targetUserId: requested,
          targetId: null,
          moderatorId: scope.subject.subjectId,
          reason: command.reason,
          expiresAt: command.expiresAt ? new Date(command.expiresAt) : null,
          createdAt: at,
        })
        return {
          kind: 'restriction',
          operationId: command.operationId,
          status: command.action === 'apply' ? 'applied' : 'removed',
          restriction,
        }
      },
    )
  }
}
