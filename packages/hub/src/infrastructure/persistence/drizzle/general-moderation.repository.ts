import { randomUUID } from 'node:crypto'
import { isInstitutionKind, type WallRemovedBy } from '@sistemazero/core/institutions'
import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import {
  AppealNotAllowedError,
  CommentNotFoundError,
  ThreadNotFoundError,
} from '../../../domain/hub-errors'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import {
  assertHubSubjectUser,
  HubLegacyOperationRetiredError,
  HubSubjectClassificationRequiredError,
  requireHubGeneralStaff,
} from '../../../domain/identity/hub-general-context'
import type { MuteBan } from '../../../domain/moderation/mute-ban'
import type {
  AppealRecord,
  AuthorModeratedRow,
  CreateAppealInput,
  CreateReportInput,
  ModerationExcerpt,
  PendingItem,
  ReporterReportRow,
} from '../../../domain/ports/moderation-repository.port'
import { lockContentTarget } from './content-lock'
import type { Database } from './db'
import { assertGeneralTargetVisible } from './general-content-visibility'
import {
  assertSystemModerationSpace,
  systemModerationSpacePredicate,
} from './general-moderation-boundary'
import { readActiveGeneralRestriction } from './general-participation'
import {
  type GeneralHubWork,
  generalSubjectPredicate,
  projectGeneralSubjects,
  readGeneralContentSubject,
  recordGeneralContentSubject,
  requireGeneralContentSubject,
  withGeneralHubOperation,
} from './general-subject-context'
import { DrizzleModerationRepository } from './moderation.repository'
import {
  appeals,
  channels,
  comments,
  generalModerationSeen,
  mutesBans,
  reports,
  spaces,
  threads,
} from './schema'

const removedByOf = (
  source: string | null | undefined,
  kind: string | null | undefined,
): WallRemovedBy => (source === 'instituicao' && isInstitutionKind(kind) ? kind : 'equipe')

/** Estado próprio qualificado; decisões de equipe usam a primitiva atômica dedicada. */
export class DrizzleGeneralModerationRepository extends DrizzleModerationRepository {
  constructor(
    private readonly generalDb: Database,
    private readonly readContext?: HubActorIdentityContext,
  ) {
    super(generalDb)
  }
  override createMuteBan(
    ..._args: Parameters<DrizzleModerationRepository['createMuteBan']>
  ): ReturnType<DrizzleModerationRepository['createMuteBan']> {
    throw new HubLegacyOperationRetiredError()
  }
  override removeMuteBan(
    ..._args: Parameters<DrizzleModerationRepository['removeMuteBan']>
  ): ReturnType<DrizzleModerationRepository['removeMuteBan']> {
    throw new HubLegacyOperationRetiredError()
  }
  override logAction(
    ..._args: Parameters<DrizzleModerationRepository['logAction']>
  ): ReturnType<DrizzleModerationRepository['logAction']> {
    throw new HubLegacyOperationRetiredError()
  }
  override resolveReport(
    ..._args: Parameters<DrizzleModerationRepository['resolveReport']>
  ): ReturnType<DrizzleModerationRepository['resolveReport']> {
    throw new HubLegacyOperationRetiredError()
  }
  override recordContentModeration(
    ..._args: Parameters<DrizzleModerationRepository['recordContentModeration']>
  ): ReturnType<DrizzleModerationRepository['recordContentModeration']> {
    throw new HubLegacyOperationRetiredError()
  }
  override resolveOpenReportsForTarget(
    ..._args: Parameters<DrizzleModerationRepository['resolveOpenReportsForTarget']>
  ): ReturnType<DrizzleModerationRepository['resolveOpenReportsForTarget']> {
    throw new HubLegacyOperationRetiredError()
  }
  override resolveAppeal(
    ..._args: Parameters<DrizzleModerationRepository['resolveAppeal']>
  ): ReturnType<DrizzleModerationRepository['resolveAppeal']> {
    throw new HubLegacyOperationRetiredError()
  }
  override closeOpenAppealForTarget(
    ..._args: Parameters<DrizzleModerationRepository['closeOpenAppealForTarget']>
  ): ReturnType<DrizzleModerationRepository['closeOpenAppealForTarget']> {
    throw new HubLegacyOperationRetiredError()
  }
  override reviseAcceptedAppeal(
    ..._args: Parameters<DrizzleModerationRepository['reviseAcceptedAppeal']>
  ): ReturnType<DrizzleModerationRepository['reviseAcceptedAppeal']> {
    throw new HubLegacyOperationRetiredError()
  }
  private staffRead<T>(
    context: HubActorIdentityContext | undefined,
    read: (reader: DrizzleModerationRepository, scope: GeneralHubWork) => Promise<T>,
  ) {
    const current = requireHubGeneralStaff(context ?? this.readContext)
    return withGeneralHubOperation(
      this.generalDb,
      current,
      current.identity.accountId,
      async (scope) => {
        await scope.budget()
        return read(
          new DrizzleModerationRepository(scope.tx, systemModerationSpacePredicate),
          scope,
        )
      },
    )
  }
  private async projectPending<T extends PendingItem>(
    scope: GeneralHubWork,
    items: T[],
  ): Promise<T[]> {
    const all = [
      ...items,
      ...items.flatMap((row) =>
        row.context.thread ? [{ ...row.context.thread, type: 'thread' as const }] : [],
      ),
      ...items.flatMap((row) =>
        row.context.replyTo ? [{ ...row.context.replyTo, type: 'comment' as const }] : [],
      ),
    ]
    const threadRows = await projectGeneralSubjects(
      scope.tx,
      'thread',
      all.filter((row) => row.type === 'thread'),
    )
    await scope.budget()
    const commentRows = await projectGeneralSubjects(
      scope.tx,
      'comment',
      all.filter((row) => row.type === 'comment'),
    )
    const known = new Map([
      ...threadRows.map((row) => [`thread:${row.id}`, row.authorSubject] as const),
      ...commentRows.map((row) => [`comment:${row.id}`, row.authorSubject] as const),
    ])
    const excerpt = (row: ModerationExcerpt | null, kind: 'thread' | 'comment') =>
      row ? { ...row, authorSubject: known.get(`${kind}:${row.id}`) ?? null } : null
    return items.map((row) => ({
      ...row,
      authorSubject: known.get(`${row.type}:${row.id}`) ?? null,
      context: {
        ...row.context,
        thread: excerpt(row.context.thread, 'thread'),
        replyTo: excerpt(row.context.replyTo, 'comment'),
      },
    }))
  }
  override listPending(
    options: Parameters<DrizzleModerationRepository['listPending']>[0],
    context?: HubActorIdentityContext,
  ) {
    return this.staffRead(context, async (reader, scope) => {
      const result = await reader.listPending(options)
      return { ...result, items: await this.projectPending(scope, result.items) }
    })
  }
  override listReports(
    options: Parameters<DrizzleModerationRepository['listReports']>[0],
    context?: HubActorIdentityContext,
  ) {
    return this.staffRead(context, async (reader, scope) => {
      const result = await reader.listReports(options),
        contents = await this.projectPending(
          scope,
          result.items.flatMap((row) => (row.content ? [row.content] : [])),
        ),
        contentMap = new Map(contents.map((row) => [`${row.type}:${row.id}`, row]))
      const reporters = await projectGeneralSubjects(
        scope.tx,
        'report',
        result.items.map((row) => ({
          id: row.id,
          authorId: row.reporterId,
          authorAccountId: row.reporterAccountId,
        })),
      )
      const reporterMap = new Map(reporters.map((row) => [row.id, row.authorSubject]))
      return {
        ...result,
        items: result.items.map((row) => ({
          ...row,
          reporterSubject: reporterMap.get(row.id) ?? null,
          content: row.content
            ? { ...row.content, ...contentMap.get(`${row.targetType}:${row.targetId}`) }
            : null,
        })),
      }
    })
  }
  override listAppeals(
    options: Parameters<DrizzleModerationRepository['listAppeals']>[0],
    context?: HubActorIdentityContext,
  ) {
    return this.staffRead(context, async (reader, scope) => {
      const result = await reader.listAppeals(options)
      return { ...result, items: await projectGeneralSubjects(scope.tx, 'appeal', result.items) }
    })
  }
  override findReportById(id: string, context?: HubActorIdentityContext) {
    return this.staffRead(context, async (reader, scope) => {
      const row = await reader.findReportById(id)
      return row
        ? {
            ...row,
            reporterSubject: await readGeneralContentSubject(scope.tx, {
              kind: 'report',
              id: row.id,
            }),
          }
        : null
    })
  }
  override findAppealById(id: string, context?: HubActorIdentityContext) {
    return this.staffRead(context, (reader) => reader.findAppealById(id))
  }
  override listMutesBans(spaceId: string, context?: HubActorIdentityContext) {
    return this.staffRead(context, async (_reader, scope) => {
      await assertSystemModerationSpace(scope, spaceId)
      const rows = await scope.tx.select().from(mutesBans).where(eq(mutesBans.spaceId, spaceId))
      return rows.map((row) => ({
        ...row,
        subject:
          row.subjectKind === 'adult_account'
            ? { kind: 'adult_account' as const, accountId: row.userId }
            : row.subjectKind === 'learner_profile'
              ? { kind: 'learner_profile' as const, profileId: row.userId }
              : null,
      }))
    })
  }
  override async createReport(input: CreateReportInput): Promise<void> {
    const current = assertHubSubjectUser(input.context, input.reporterId).context
    await withGeneralHubOperation(this.generalDb, current, input.reporterId, async (scope) => {
      if (input.reporterAccountId !== scope.subject.creatorAccountSnapshotId)
        throw new HubSubjectClassificationRequiredError()
      const thread = input.expectedChannelId
        ? await lockContentTarget(scope.tx, input.targetType, input.targetId, {
            kind: 'channel',
            channelId: input.expectedChannelId,
          })
        : null
      if (!thread) throw new ThreadNotFoundError()
      await assertGeneralTargetVisible(scope, current, thread, input.targetType, input.targetId)
      await scope.budget()
      const id = randomUUID()
      await scope.tx.insert(reports).values({
        id,
        targetType: input.targetType,
        targetId: input.targetId,
        spaceId: input.spaceId,
        spaceAudience: input.spaceAudience,
        reporterId: input.reporterId,
        reporterAccountId: scope.subject.creatorAccountSnapshotId,
        reporterDisplayName: input.reporterDisplayName,
        reason: input.reason,
        status: 'open',
        createdAt: input.now,
      })
      await recordGeneralContentSubject(scope, { kind: 'report', id }, input.now)
    })
  }
  override async createAppeal(input: CreateAppealInput): Promise<AppealRecord | null> {
    return withGeneralHubOperation(this.generalDb, input.context, input.authorId, async (scope) => {
      if (input.authorAccountId !== scope.subject.creatorAccountSnapshotId)
        throw new HubSubjectClassificationRequiredError()
      const thread = await lockContentTarget(scope.tx, input.targetType, input.targetId, {
        kind: 'space',
        spaceId: input.spaceId,
      })
      if (!thread) throw new ThreadNotFoundError()
      await requireGeneralContentSubject(
        scope.tx,
        { kind: input.targetType, id: input.targetId },
        scope.subject,
      )
      const target =
        input.targetType === 'thread'
          ? thread
          : (
              await scope.tx.select().from(comments).where(eq(comments.id, input.targetId)).limit(1)
            )[0]
      if (!target) throw new CommentNotFoundError()
      if (
        !['hidden', 'rejected'].includes(target.status) ||
        (input.targetType === 'thread' && thread.isShowcase && target.status === 'rejected')
      )
        throw new AppealNotAllowedError()
      await scope.budget()
      const id = randomUUID(),
        [row] = await scope.tx
          .insert(appeals)
          .values({
            id,
            targetType: input.targetType,
            targetId: input.targetId,
            spaceId: input.spaceId,
            spaceAudience: input.spaceAudience,
            authorId: input.authorId,
            authorAccountId: scope.subject.creatorAccountSnapshotId,
            authorDisplayName: input.authorDisplayName,
            message: input.message,
            status: 'open',
            createdAt: input.now,
          })
          .onConflictDoNothing({ target: [appeals.targetType, appeals.targetId] })
          .returning()
      if (!row) return null
      await recordGeneralContentSubject(scope, { kind: 'appeal', id }, input.now)
      return {
        ...row,
        authorSubject: scope.subject,
        content: null,
        moderationReason: target.moderationReason,
        moderatedAt: target.moderatedAt,
        removedBy: 'equipe',
      }
    })
  }
  override async listReportsByReporter(
    reporterId: string,
    limit: number,
    context?: HubActorIdentityContext,
  ): Promise<ReporterReportRow[]> {
    return withGeneralHubOperation(this.generalDb, context, reporterId, async (scope) => {
      const rows = await scope.tx
        .select({
          id: reports.id,
          targetType: reports.targetType,
          reason: reports.reason,
          status: reports.status,
          createdAt: reports.createdAt,
          resolvedAt: reports.resolvedAt,
          outcome: reports.outcome,
          threadStatus: threads.status,
          commentStatus: comments.status,
        })
        .from(reports)
        .leftJoin(threads, and(eq(reports.targetType, 'thread'), eq(threads.id, reports.targetId)))
        .leftJoin(
          comments,
          and(eq(reports.targetType, 'comment'), eq(comments.id, reports.targetId)),
        )
        .where(
          and(
            eq(reports.reporterId, reporterId),
            generalSubjectPredicate('report', sql`${reports.id}`, scope.subject),
          ),
        )
        .orderBy(desc(reports.createdAt))
        .limit(limit)
      return rows.map((row) => ({
        id: row.id,
        targetType: row.targetType,
        reason: row.reason,
        status: row.status,
        createdAt: row.createdAt,
        resolvedAt: row.resolvedAt,
        outcome: row.outcome,
        contentStatus: (row.targetType === 'thread' ? row.threadStatus : row.commentStatus) ?? null,
      }))
    })
  }

  override async listModeratedByAuthor(
    authorId: string,
    limit: number,
    context?: HubActorIdentityContext,
  ): Promise<AuthorModeratedRow[]> {
    return withGeneralHubOperation(this.generalDb, context, authorId, async (scope) => {
      const [threadRows, commentRows] = await Promise.all([
        scope.tx
          .select({
            id: threads.id,
            status: threads.status,
            title: threads.title,
            body: threads.body,
            isShowcase: threads.isShowcase,
            moderatedAt: threads.moderatedAt,
            moderationReason: threads.moderationReason,
            moderationSource: threads.moderationSource,
            institutionKind: spaces.institutionKind,
            appeal: appeals,
          })
          .from(threads)
          .leftJoin(channels, eq(channels.id, threads.channelId))
          .leftJoin(spaces, eq(spaces.id, channels.spaceId))
          .leftJoin(
            appeals,
            and(
              eq(appeals.targetType, 'thread'),
              eq(appeals.targetId, threads.id),
              generalSubjectPredicate('appeal', sql`${appeals.id}`, scope.subject),
            ),
          )
          .where(
            and(
              eq(threads.authorId, authorId),
              generalSubjectPredicate('thread', sql`${threads.id}`, scope.subject),
              sql`${threads.moderatedAt} is not null`,
            ),
          )
          .orderBy(desc(threads.moderatedAt))
          .limit(limit),
        scope.tx
          .select({
            id: comments.id,
            status: comments.status,
            body: comments.body,
            movedAt: comments.movedAt,
            moderatedAt: comments.moderatedAt,
            moderationReason: comments.moderationReason,
            moderationSource: comments.moderationSource,
            institutionKind: spaces.institutionKind,
            appeal: appeals,
          })
          .from(comments)
          .leftJoin(threads, eq(threads.id, comments.threadId))
          .leftJoin(channels, eq(channels.id, threads.channelId))
          .leftJoin(spaces, eq(spaces.id, channels.spaceId))
          .leftJoin(
            appeals,
            and(
              eq(appeals.targetType, 'comment'),
              eq(appeals.targetId, comments.id),
              generalSubjectPredicate('appeal', sql`${appeals.id}`, scope.subject),
            ),
          )
          .where(
            and(
              eq(comments.authorId, authorId),
              generalSubjectPredicate('comment', sql`${comments.id}`, scope.subject),
              sql`${comments.moderatedAt} is not null`,
              // O comentário escondido pela troca de mural (lote 17) não é moderação.
              sql`${comments.moderationSource} is distinct from 'troca'`,
            ),
          )
          .orderBy(desc(comments.moderatedAt))
          .limit(limit),
      ])
      const appealOf = (row: typeof appeals.$inferSelect | null) =>
        row
          ? {
              status: row.status,
              createdAt: row.createdAt,
              resolvedAt: row.resolvedAt,
              resolutionNote: row.resolutionNote,
            }
          : null
      return [
        ...threadRows.map((row) => ({
          hiddenByMove: false,
          targetType: 'thread' as const,
          targetId: row.id,
          status: row.status,
          title: row.title,
          body: row.body,
          isShowcase: row.isShowcase,
          moderatedAt: requireDate(row.moderatedAt),
          moderationReason: row.moderationReason,
          removedBy: removedByOf(row.moderationSource, row.institutionKind),
          appeal: appealOf(row.appeal),
        })),
        ...commentRows.map((row) => ({
          hiddenByMove: row.movedAt !== null || row.moderationSource === 'troca',
          targetType: 'comment' as const,
          targetId: row.id,
          status: row.status,
          title: null,
          body: row.body,
          isShowcase: false,
          moderatedAt: requireDate(row.moderatedAt),
          moderationReason: row.moderationReason,
          removedBy: removedByOf(row.moderationSource, row.institutionKind),
          appeal: appealOf(row.appeal),
        })),
      ]
        .sort((a, b) => b.moderatedAt.getTime() - a.moderatedAt.getTime())
        .slice(0, limit)
    })
  }

  override async getModerationSeenAt(
    userId: string,
    context?: HubActorIdentityContext,
  ): Promise<Date | null> {
    return withGeneralHubOperation(this.generalDb, context, userId, async (scope) => {
      const [row] = await scope.tx
        .select()
        .from(generalModerationSeen)
        .where(
          and(
            eq(generalModerationSeen.subjectKind, scope.subject.subjectKind),
            eq(generalModerationSeen.subjectId, userId),
          ),
        )
        .limit(1)
      if (
        row &&
        (row.creatorAccountSnapshotId !== scope.subject.creatorAccountSnapshotId ||
          row.subjectCreatedAt !== scope.subject.subjectCreatedAt)
      )
        throw new HubSubjectClassificationRequiredError()
      return row?.seenAt ?? null
    })
  }
  override async markModerationSeen(
    userId: string,
    at: Date,
    context?: HubActorIdentityContext,
  ): Promise<void> {
    await withGeneralHubOperation(this.generalDb, context, userId, async (scope) => {
      const [row] = await scope.tx
        .insert(generalModerationSeen)
        .values({ ...scope.subject, seenAt: at })
        .onConflictDoUpdate({
          target: [generalModerationSeen.subjectKind, generalModerationSeen.subjectId],
          set: { seenAt: at },
          setWhere: and(
            eq(
              generalModerationSeen.creatorAccountSnapshotId,
              scope.subject.creatorAccountSnapshotId,
            ),
            scope.subject.subjectCreatedAt === null
              ? isNull(generalModerationSeen.subjectCreatedAt)
              : eq(generalModerationSeen.subjectCreatedAt, scope.subject.subjectCreatedAt),
          ),
        })
        .returning({ id: generalModerationSeen.subjectId })
      if (!row) throw new HubSubjectClassificationRequiredError()
    })
  }
  override async findActiveForUser(
    userId: string,
    spaceId: string,
    channelId: string,
    now: Date,
    context?: HubActorIdentityContext,
  ): Promise<MuteBan | null> {
    return withGeneralHubOperation(this.generalDb, context, userId, async (scope) => {
      return readActiveGeneralRestriction(scope, spaceId, channelId, now)
    })
  }
}
function requireDate(value: Date | null) {
  if (!value) throw new HubSubjectClassificationRequiredError()
  return value
}
