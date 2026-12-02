import type { PlatformActionResult } from '@sistemazero/core/learning'
import { playbackLessonStructure } from '@sistemazero/core/learning'
import type {
  LearnerStorageScopeRequest,
  LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import { ResolvedLearnerStorageScopeSchema } from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../../src/domain/course/course'
import type { CreationDraftState } from '../../src/domain/creations/creation'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { sectionDraftWorkspaces } from '../../src/domain/learning/section-progress-calculation'
import type { AvatarRepository } from '../../src/domain/ports/avatar-repository.port'
import type { CertificateRepository } from '../../src/domain/ports/certificate-repository.port'
import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type { CreationsRepository } from '../../src/domain/ports/creations-repository.port'
import type { LearningAppearanceReader } from '../../src/domain/ports/learning-appearance-reader.port'
import type {
  LearningPlatformActionReceipt,
  LearningPlatformActionRepository,
  LearningPlatformActionRequest,
  SaveLearningPlatformAction,
} from '../../src/domain/ports/learning-platform-action-repository.port'
import type { LearningOwner } from '../../src/domain/ports/learning-repository.port'
import type { LearningSectionFactsReader } from '../../src/domain/ports/learning-section-facts-reader.port'
import type {
  LearningSectionProgressRepository,
  SaveLearningSectionProgress,
} from '../../src/domain/ports/learning-section-progress-repository.port'
import type { ProgressRepository } from '../../src/domain/ports/progress-repository.port'
import type { QuizAttemptRepository } from '../../src/domain/ports/quiz-attempt-repository.port'
import type { RoomRepository } from '../../src/domain/ports/room-repository.port'
import type { StudioSubmissionRepository } from '../../src/domain/ports/studio-submission-repository.port'
import type { VideoPositionRepository } from '../../src/domain/ports/video-position-repository.port'
import type { InMemoryLearningRepository } from './learning-in-memory'

/**
 * Fakes das portas NATIVAS de aprendizagem para os testes HTTP (em memória). Guardam os fatos nos
 * mesmos fakes legados, nas coordenadas físicas do sujeito (perfil/conta + criador histórico),
 * para as fixtures de sempre continuarem valendo. A semântica de binding, proveniência, janela e
 * público do sujeito é provada no SQL real (`tests/db/learning-storage-context.test.ts`): estes
 * fakes NÃO a reproduzem e não servem de prova dela.
 */
export function nativeCoordinates(context: LearningStorageContext): LearningOwner {
  return context.kind === 'adult_account'
    ? { userId: context.accountId, accountId: context.accountId }
    : {
        userId: context.scope.identity.profileId,
        accountId: context.scope.identity.creatorAccountSnapshotId,
      }
}
const audienceOf = (context: LearningStorageContext) =>
  context.kind === 'learner_profile' ? ('kids' as const) : ('adult' as const)

/** Autoridade de estudo dublê: resolve o aluno com janela de 2 s no relógio do teste. */
export function grantingLearnerStorageAuthority(clock: () => Date) {
  return {
    async read(actor: LearnerStorageScopeRequest) {
      const now = clock().getTime()
      return ResolvedLearnerStorageScopeSchema.parse({
        state: 'resolved',
        actor,
        verifiedActor: {
          kind: 'learner',
          actorId: actor.userId,
          sessionId: actor.sessionId,
          effectiveProfileId: actor.profileId,
          familyId: '00000000-0000-4000-8000-00000000fa01',
          supportCaseId: null,
          authorizationVersion: 1,
        },
        identity: {
          kind: 'learner_profile',
          profileId: actor.profileId,
          creatorAccountSnapshotId: actor.userId,
        },
        authorizationVersion: 1,
        checkedAt: new Date(now).toISOString(),
        validUntil: new Date(now + 2_000).toISOString(),
      })
    },
  }
}

export class InMemoryLearningSectionFactsReader implements LearningSectionFactsReader {
  constructor(
    private readonly deps: {
      learning: InMemoryLearningRepository
      courses: CourseRepository
      progress: ProgressRepository
      quizzes: QuizAttemptRepository
      submissions: StudioSubmissionRepository
      certificates: CertificateRepository
      positions: VideoPositionRepository
      drafts?: Pick<CreationsRepository, 'getDraftStates'>
    },
  ) {}

  async read(context: LearningStorageContext, lessonInput: LessonWithContent) {
    const lesson = structuredClone(lessonInput)
    const owner = nativeCoordinates(context)
    const course = await this.deps.courses.findCourseById(lesson.courseId)
    if (!course) throw new LearningConflictError()
    const stored = await this.deps.learning.getStructure(lesson.id)
    const structure = playbackLessonStructure(lesson, stored)
    const [completed, records, learning, quizzes, submissions, positionSeconds, certificate] =
      await Promise.all([
        this.deps.progress.listCompletedLessonIds(owner.userId, lesson.courseId),
        this.deps.learning.getSectionProgress(owner, lesson.id),
        this.deps.learning.getProgress(owner, lesson.id),
        this.deps.quizzes.summarizeByBlockIds(
          owner.userId,
          lesson.blocks.filter((b) => b.kind === 'quiz').map((b) => b.id),
        ),
        this.deps.submissions.summarizeByBlockIds(
          owner.userId,
          lesson.blocks
            .filter((b) => b.kind === 'studio' || b.kind === 'pinta' || b.kind === 'molda')
            .map((b) => b.id),
        ),
        this.deps.positions.findPosition(owner.userId, lesson.id),
        lesson.blocks.some((block) => block.kind === 'certificate')
          ? this.deps.certificates.findByUserAndCourse(owner.userId, lesson.courseId)
          : Promise.resolve(null),
      ])
    const lessonCompleted = completed.includes(lesson.id)
    const drafts = new Map<string, CreationDraftState>()
    if (!lessonCompleted && this.deps.drafts) {
      const workspaces = [...sectionDraftWorkspaces(structure, lesson, records).values()]
      for (const [kind, tool] of [
        ['studio', 'lesson-studio'],
        ['pinta', 'lesson-pinta'],
        ['molda', 'lesson-molda'],
      ] as const) {
        const ids = workspaces.filter((w) => w.kind === kind).map((w) => w.blockId)
        if (!ids.length) continue
        for (const state of await this.deps.drafts.getDraftStates(
          owner.userId,
          tool,
          ids,
          audienceOf(context),
        ))
          drafts.set(state.itemId, state)
      }
    }
    return {
      publication: {
        courseId: course.id,
        modality: course.modality,
        structureRevision: stored?.revision ?? null,
        blocks: lesson.blocks.map((block) => ({
          id: block.id,
          revision: block.contentRevision ?? '',
          kind: block.kind,
          sortOrder: block.sortOrder,
        })),
      },
      structure,
      lessonCompleted,
      lessonState: { completedAt: lessonCompleted ? new Date(0) : null, positionSeconds },
      records,
      learning,
      quizzes,
      submissions,
      certificateIssued: certificate !== null,
      drafts,
      freeOrder: course.modality === 'live',
    }
  }
}

export class InMemoryLearningSectionProgressRepository
  implements LearningSectionProgressRepository
{
  readonly saves: { context: LearningStorageContext; input: SaveLearningSectionProgress }[] = []
  constructor(private readonly learning: InMemoryLearningRepository) {}
  read(context: LearningStorageContext, lessonId: string) {
    return this.learning.getSectionProgress(nativeCoordinates(context), lessonId)
  }
  async save(context: LearningStorageContext, input: SaveLearningSectionProgress) {
    this.saves.push({ context: structuredClone(context), input: structuredClone(input) })
    await this.learning.saveSectionProgress(
      nativeCoordinates(context),
      input.lessonId,
      input.structureRevision,
      input.records,
      input.blockRevisions,
      input.evidence,
    )
  }
}

export class InMemoryLearningPlatformActionRepository implements LearningPlatformActionRepository {
  private readonly receipts = new Map<
    string,
    { request: LearningPlatformActionRequest; receipt: LearningPlatformActionReceipt }
  >()
  constructor(
    private readonly learning: InMemoryLearningRepository,
    private readonly clock: () => Date,
  ) {}
  private key(context: LearningStorageContext, id: string) {
    const owner = nativeCoordinates(context)
    return `${context.kind}:${owner.userId}:${id}`
  }
  async find(context: LearningStorageContext, request: LearningPlatformActionRequest) {
    const found = this.receipts.get(this.key(context, request.id))
    if (!found) return null
    if (
      found.request.lessonId !== request.lessonId ||
      found.request.sectionId !== request.sectionId ||
      found.request.structureRevision !== request.structureRevision
    )
      throw new LearningConflictError()
    return { ...structuredClone(found.receipt), state: 'replayed' as const }
  }
  async save(context: LearningStorageContext, command: SaveLearningPlatformAction) {
    const existing = await this.find(context, command)
    if (existing) return existing
    const createdAt = this.clock().toISOString()
    await this.learning.saveSectionProgress(
      nativeCoordinates(context),
      command.lessonId,
      command.structureRevision,
      [
        {
          sectionId: command.sectionId,
          revision: command.sectionRevision,
          completedAt: command.result.passed ? createdAt : null,
          projectPassed: false,
        },
      ],
      command.blockRevisions,
      {
        id: command.id,
        kind: 'platform_action',
        blockId: null,
        sectionId: command.sectionId,
        revision: command.sectionRevision,
        createdAt,
        payload: { ...command.result, structureRevision: command.structureRevision },
      },
    )
    const receipt = {
      state: 'recorded' as const,
      result: structuredClone(command.result) as PlatformActionResult,
      createdAt,
    }
    this.receipts.set(this.key(context, command.id), {
      request: {
        id: command.id,
        lessonId: command.lessonId,
        sectionId: command.sectionId,
        structureRevision: command.structureRevision,
      },
      receipt,
    })
    return receipt
  }
}

export class InMemoryLearningAppearanceReader implements LearningAppearanceReader {
  constructor(
    private readonly avatars: Pick<AvatarRepository, 'getConfig'>,
    private readonly rooms: Pick<RoomRepository, 'getState' | 'listInventory'>,
  ) {}
  avatar(context: LearningStorageContext) {
    return this.avatars.getConfig(nativeCoordinates(context).userId, audienceOf(context))
  }
  async room(context: LearningStorageContext) {
    const userId = nativeCoordinates(context).userId,
      audience = audienceOf(context)
    const [state, inventory] = await Promise.all([
      this.rooms.getState(userId, audience),
      this.rooms.listInventory(userId, audience),
    ])
    return { state, inventory }
  }
}
