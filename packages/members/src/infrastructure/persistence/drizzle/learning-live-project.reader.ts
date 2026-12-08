import { cohortCourseSource } from '@sistemazero/core/course/modality'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { SectionProjectLiveContextSchema } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { occurrenceIsOpen } from '@sistemazero/core/live'
import { StudioProjectCurationSchema } from '@sistemazero/core/studio/project-capabilities'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import { StudioRuntimeSubjectSchema } from '@sistemazero/core/studio/runtime-subject'
import { and, eq, gt, isNull, lte, sql } from 'drizzle-orm'
import { z } from 'zod'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../../domain/learning/learning-storage-window'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import {
  LiveAccessError,
  LiveConflictError,
  LiveNotFoundError,
} from '../../../domain/live/live.errors'
import type { LearningLiveProjectReader } from '../../../domain/ports/learning-live-project-reader.port'
import type { Database } from './db'
import { withLearningLessonRead } from './learning-lesson-context'
import { assertLearningStudioBaseline } from './learning-studio-binding.repository'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  courses,
  learningLessonSubjects,
  liveAccessGrants,
  liveCohorts,
  liveEnrollments,
  liveOccurrences,
  liveSessions,
  liveWorkspaces,
  studioLessonBaselines,
  studioLessonBindings,
} from './schema'
import { studioEnvironmentProjection } from './studio-runtime-projection'

const Input = z.strictObject({
  lessonId: IdentityUuidSchema,
  live: SectionProjectLiveContextSchema,
  subject: StudioRuntimeSubjectSchema,
})

/** Leitura do projeto atual por sujeito Auth; não renova autoria, cria vínculo nem usa login do criador. */
export class DrizzleLearningLiveProjectReader implements LearningLiveProjectReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(context: LearningStorageContext, input: Parameters<LearningLiveProjectReader['read']>[1]) {
    const query = Input.parse(input),
      window = captureLearningStorageWindow(context, this.clock)
    return withPrivateLearningStorage(() =>
      withLearningLessonRead(
        this.db,
        context,
        query.lessonId,
        this.clock,
        async (tx, owner, { identity, course }) => {
          if (identity.kind !== 'learner_profile') throw new LiveAccessError()
          // Curso de turma: ao vivo, ou gravado marcado "pode ser usado em turma ao vivo".
          const [marking] = await tx
            .select({ metadata: courses.metadata })
            .from(courses)
            .where(eq(courses.id, course.id))
          if (
            cohortCourseSource({ modality: course.modality, metadata: marking?.metadata }) === null
          )
            throw new LiveAccessError()
          const selected = query.live.context
          if (!selected.sessionId || !selected.blockId) throw new LiveAccessError()
          const [workspace] = await tx
            .select({
              id: liveWorkspaces.id,
              sessionId: liveWorkspaces.sessionId,
              learnerId: liveWorkspaces.learnerId,
              accountId: liveWorkspaces.accountId,
              revision: liveWorkspaces.revision,
              writerEpoch: liveWorkspaces.writerEpoch,
              writerId: liveWorkspaces.writerId,
              writerDeviceId: liveWorkspaces.writerDeviceId,
              leaseExpiresAt: liveWorkspaces.leaseExpiresAt,
              lessonIds: liveWorkspaces.lessonIds,
              environment: studioEnvironmentProjection(sql`${liveWorkspaces.project}`),
            })
            .from(liveWorkspaces)
            .where(eq(liveWorkspaces.id, selected.workspaceId))
          if (
            !workspace ||
            workspace.learnerId !== owner.userId ||
            workspace.accountId !== owner.accountId ||
            !workspace.lessonIds.includes(query.lessonId)
          )
            throw new LiveNotFoundError()
          const at = window.assertCurrent()
          if (
            workspace.writerId !== owner.userId ||
            workspace.writerDeviceId !== selected.deviceId ||
            workspace.writerEpoch !== selected.writerEpoch ||
            workspace.revision !== query.live.expectedWorkspaceRevision ||
            !workspace.leaseExpiresAt ||
            workspace.leaseExpiresAt.getTime() <= at
          )
            throw new LiveConflictError('A autoria mudou. Aguarde a sincronização do projeto.')
          const [grant] = await tx
            .select({
              endsAt: liveAccessGrants.endsAt,
              session: liveSessions.document,
              cohortId: liveSessions.cohortId,
            })
            .from(liveAccessGrants)
            .innerJoin(liveEnrollments, eq(liveEnrollments.id, liveAccessGrants.enrollmentId))
            .innerJoin(liveSessions, eq(liveSessions.id, liveAccessGrants.sessionId))
            .innerJoin(liveCohorts, eq(liveCohorts.id, liveSessions.cohortId))
            .where(
              and(
                eq(liveSessions.id, selected.sessionId),
                eq(liveEnrollments.learnerId, owner.userId),
                eq(liveEnrollments.cohortId, liveSessions.cohortId),
                eq(liveEnrollments.status, 'active'),
                isNull(liveAccessGrants.revokedAt),
                lte(liveAccessGrants.startsAt, new Date(at)),
                gt(liveAccessGrants.endsAt, new Date(at)),
                eq(liveCohorts.courseId, course.id),
                sql`${liveCohorts.document}->>'courseId' = ${course.id}`,
                sql`${liveCohorts.document}->>'status' in ('open','closed')`,
              ),
            )
          if (
            !grant ||
            grant.session.lessonId !== query.lessonId ||
            grant.session.id !== selected.sessionId ||
            grant.session.cohortId !== grant.cohortId
          )
            throw new LiveAccessError()
          const [originSession] = await tx
            .select({ cohortId: liveSessions.cohortId })
            .from(liveSessions)
            .where(eq(liveSessions.id, workspace.sessionId))
          if (originSession?.cohortId !== grant.cohortId) throw new LiveAccessError()
          const [binding] = await tx
            .select({
              baseline: studioLessonBaselines,
              workspaceId: studioLessonBindings.workspaceId,
              accountId: studioLessonBindings.accountId,
            })
            .from(studioLessonBindings)
            .innerJoin(
              studioLessonBaselines,
              eq(studioLessonBaselines.id, studioLessonBindings.baselineId),
            )
            .where(
              and(
                eq(studioLessonBindings.subjectKind, owner.subjectKind),
                eq(studioLessonBindings.userId, owner.userId),
                eq(studioLessonBindings.blockId, selected.blockId),
              ),
            )
          if (
            !binding ||
            binding.workspaceId !== workspace.id ||
            binding.accountId !== owner.accountId
          )
            throw new LiveAccessError()
          const baseline = assertLearningStudioBaseline(
            binding.baseline,
            { lessonId: query.lessonId, blockId: selected.blockId },
            course.id,
          )
          // Um workspace compartilhado por vínculos não classificados ou de outro namespace não é adotado.
          const references = await tx
            .select({
              userId: studioLessonBindings.userId,
              kind: learningLessonSubjects.subjectKind,
              creator: learningLessonSubjects.creatorAccountSnapshotId,
            })
            .from(studioLessonBindings)
            .innerJoin(
              studioLessonBaselines,
              eq(studioLessonBaselines.id, studioLessonBindings.baselineId),
            )
            .leftJoin(
              learningLessonSubjects,
              and(
                eq(learningLessonSubjects.subjectId, studioLessonBindings.userId),
                eq(learningLessonSubjects.lessonId, studioLessonBaselines.lessonId),
              ),
            )
            .where(eq(studioLessonBindings.workspaceId, workspace.id))
          if (
            references.some(
              (row) =>
                row.userId !== owner.userId ||
                row.kind !== identity.kind ||
                row.creator !== owner.accountId,
            )
          )
            throw new LearningSubjectClassificationRequiredError()
          const [occurrence] = await tx
            .select()
            .from(liveOccurrences)
            .where(
              and(
                eq(liveOccurrences.id, grant.session.occurrenceId),
                eq(liveOccurrences.sessionId, selected.sessionId),
              ),
            )
          if (
            !occurrence ||
            occurrence.cohortId !== grant.cohortId ||
            occurrence.document.id !== occurrence.id ||
            occurrence.document.sessionId !== selected.sessionId ||
            occurrence.document.state === 'cancelled'
          )
            throw new LiveNotFoundError()
          const participant = occurrence.document.participants.find(
            (row) => row.learnerId === owner.userId,
          )
          if (
            occurrenceIsOpen(occurrence.document, new Date(at)) &&
            participant &&
            (participant.deviceId !== selected.deviceId || participant.admission === 'removed')
          )
            throw new LiveAccessError(
              'Este projeto está aberto em outro aparelho. Use Continuar aqui.',
            )
          if (
            query.subject.id !== workspace.id ||
            studioProjectContinuityIssue(query.subject, baseline.configuration.initialProject) ||
            studioProjectContinuityIssue(
              workspace.environment,
              baseline.configuration.initialProject,
            )
          )
            throw new LiveConflictError('A execução precisa manter o ambiente do projeto salvo.')
          const deadline = Math.min(
            window.deadline,
            grant.endsAt.getTime(),
            workspace.leaseExpiresAt.getTime(),
          )
          if (window.assertCurrent() >= deadline) throw new LearningIdentityUnavailableError()
          const {
            level,
            pythonLevel,
            allowBlocks,
            allowCategories,
            allowedModes,
            allowLevelReveal,
          } = baseline.configuration
          const result = {
            baselineId: baseline.id,
            curation: StudioProjectCurationSchema.parse({
              level,
              pythonLevel,
              allowBlocks,
              allowCategories,
              allowedModes,
              allowLevelReveal,
            }),
            checkedAt: window.started.toISOString(),
            validUntil: new Date(deadline).toISOString(),
          }
          if (window.assertCurrent() >= deadline) throw new LearningIdentityUnavailableError()
          return result
        },
      ),
    )
  }
}
