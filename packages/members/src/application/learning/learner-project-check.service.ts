import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { SectionProjectLiveContext } from '@sistemazero/core/learning'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { AwardResult } from '../../domain/ports/gamification-repository.port'
import type { LearningActivityRepository } from '../../domain/ports/learning-activity-repository.port'
import type { LearningCertificateRepository } from '../../domain/ports/learning-certificate-repository.port'
import type { LearningCourseProgressReader } from '../../domain/ports/learning-course-progress-reader.port'
import type { LearningLessonDraftReader } from '../../domain/ports/learning-lesson-draft-reader.port'
import type { LearningLiveProjectReader } from '../../domain/ports/learning-live-project-reader.port'
import type { LearningQuizAttemptRepository } from '../../domain/ports/learning-quiz-attempt-repository.port'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type { LearningSectionFactsReader } from '../../domain/ports/learning-section-facts-reader.port'
import type { LearningSectionProgressRepository } from '../../domain/ports/learning-section-progress-repository.port'
import type { LearningStudioBindingRepository } from '../../domain/ports/learning-studio-binding-repository.port'
import type { LearningSubmissionRepository } from '../../domain/ports/learning-submission-repository.port'
import { toGamificationDeltaView } from '../mappers/views'
import type { AuthorizedLearningLesson } from './learning-lesson-authorization'
import type { SectionProgressionService } from './section-progression.service'

/** Shared evaluator, native storage, and fresh authorization after external execution. */
export class LearnerProjectCheckService {
  constructor(
    private readonly deps: {
      evaluator: Pick<SectionProgressionService, 'forStorage'>
      content: Pick<LearningRepository, 'getStructure'>
      facts: LearningSectionFactsReader
      activities: LearningActivityRepository
      sections: LearningSectionProgressRepository
      progress: LearningCourseProgressReader
      quizzes: Pick<LearningQuizAttemptRepository, 'summarize'>
      submissions: Pick<LearningSubmissionRepository, 'summarize'>
      certificates: Pick<LearningCertificateRepository, 'find'>
      drafts: LearningLessonDraftReader
      bindings: Pick<LearningStudioBindingRepository, 'prepare'>
      live: LearningLiveProjectReader
    },
  ) {}

  async check(
    authorize: () => Promise<AuthorizedLearningLesson>,
    sectionInput: string,
    revision: string,
    projectInput: unknown,
    options: { signal?: AbortSignal; liveContext?: SectionProjectLiveContext } = {},
  ) {
    const project = copyStudioProjectJson(projectInput),
      sectionId = IdentityUuidSchema.parse(sectionInput),
      capturedOptions = {
        signal: options.signal,
        liveContext: options.liveContext ? structuredClone(options.liveContext) : undefined,
      }
    let current = await authorize()
    const original = current,
      identityKey = (context: LearningStorageContext) =>
        JSON.stringify(
          context.kind === 'adult_account'
            ? { kind: context.kind, accountId: context.accountId }
            : {
                identity: context.scope.identity,
                actor: context.scope.actor,
                version: context.scope.authorizationVersion,
                familyId: context.scope.verifiedActor.familyId,
              },
        ),
      key = identityKey(current.context),
      owner =
        current.context.kind === 'adult_account'
          ? {
              userId: current.context.accountId,
              accountId: current.context.accountId,
              subjectKind: 'adult_account' as const,
            }
          : {
              userId: current.context.scope.identity.profileId,
              accountId: current.context.scope.identity.creatorAccountSnapshotId,
              subjectKind: 'learner_profile' as const,
            }
    const assertOwner = (selected: { userId: string; accountId?: string }) => {
      if (
        selected.userId !== owner.userId ||
        (selected.accountId !== undefined && selected.accountId !== owner.accountId)
      )
        throw new LearningIdentityUnavailableError()
      current.assertCurrent()
    }
    // Preview uses the same content evaluator but never reads or writes learner state.
    const initialFacts = current.privileged
      ? null
      : await this.deps.facts.read(current.context, current.lesson)
    let storedAward: AwardResult | null = null
    const evaluator = this.deps.evaluator.forStorage({
      repository: {
        getStructure: (lessonId) => this.deps.content.getStructure(lessonId),
        getSectionProgress: (selected, lessonId) => {
          assertOwner(selected)
          return this.deps.sections.read(current.context, lessonId)
        },
        getProgress: (selected, lessonId) => {
          assertOwner(selected)
          return this.deps.activities.read(current.context, lessonId)
        },
        saveSectionProgress: async (
          selected,
          lessonId,
          structureRevision,
          records,
          blockRevisions,
          evidence,
        ) => {
          assertOwner(selected)
          if (!initialFacts || current.privileged)
            throw new ForbiddenError('A prévia não grava progresso.')
          storedAward = await this.deps.sections.save(
            current.context,
            {
              lessonId,
              structureRevision,
              records,
              blockRevisions,
              ...(evidence ? { evidence } : {}),
            },
            initialFacts.publication,
          )
        },
      },
      progress: {
        listCompletedLessonIds: async (userId, courseId) => {
          assertOwner({ userId })
          return (await this.deps.progress.read(current.context, courseId)).completedLessonIds
        },
      },
      quizzes: {
        summarizeByBlockIds: (userId) => {
          assertOwner({ userId })
          return this.deps.quizzes.summarize(current.context, original.lesson.id)
        },
      },
      submissions: {
        summarizeByBlockIds: (userId) => {
          assertOwner({ userId })
          return this.deps.submissions.summarize(current.context, original.lesson.id)
        },
      },
      certificates: {
        findByUserAndCourse: (userId, courseId) => {
          assertOwner({ userId })
          return this.deps.certificates.find(current.context, courseId)
        },
      },
      drafts: {
        getDraftStates: (userId, tool, ids) => {
          assertOwner({ userId })
          if (tool !== 'lesson-studio' && tool !== 'lesson-pinta' && tool !== 'lesson-molda')
            throw new LearningIdentityUnavailableError()
          return this.deps.drafts.read(current.context, original.lesson.id, tool, ids)
        },
      },
      bindings: {
        find: async (selected, blockId) => {
          assertOwner(selected)
          if (!initialFacts || current.privileged) return null
          const baseline = await this.deps.bindings.prepare(
            current.context,
            { lessonId: original.lesson.id, blockId },
            initialFacts.publication,
          )
          return baseline.bound ? { baseline, workspaceId: null } : null
        },
      },
      rewards: {
        awardSectionObjectives: async () =>
          storedAward ? toGamificationDeltaView(storedAward) : null,
      },
    })
    const result = await evaluator.checkProject(
      owner,
      original.lesson,
      sectionId,
      revision,
      project,
      {
        ...capturedOptions,
        audience: original.course.audience,
        learner: original.course.learner,
        privileged: original.privileged,
        authorizeLesson: async (signal) => {
          signal.throwIfAborted()
          const fresh = await authorize()
          if (
            identityKey(fresh.context) !== key ||
            fresh.privileged !== original.privileged ||
            fresh.course.id !== original.course.id ||
            fresh.lesson.id !== original.lesson.id
          )
            throw new LearningIdentityUnavailableError()
          current = fresh
          return fresh.lesson
        },
        authorizeLiveProject: async (signal, live, subject) => {
          signal.throwIfAborted()
          if (current.privileged)
            throw new ForbiddenError('A prévia da equipe não adota autoria infantil.')
          const proof = await this.deps.live.read(current.context, {
              lessonId: original.lesson.id,
              live,
              subject,
            }),
            source = current,
            deadline = Date.parse(proof.validUntil)
          current = {
            ...source,
            context: LearningStorageContextSchema.parse({
              ...source.context,
              executionWindow: {
                checkedAt: proof.checkedAt,
                validUntil: proof.validUntil,
              },
            }),
            assertCurrent: () => {
              const at = source.assertCurrent()
              if (at >= deadline) throw new LearningIdentityUnavailableError()
              return at
            },
          }
          current.assertCurrent()
          signal.throwIfAborted()
          return { baselineId: proof.baselineId, curation: proof.curation }
        },
      },
    )
    current.assertCurrent()
    return result
  }
}
