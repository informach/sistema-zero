import type { PlatformActionResult } from '@sistemazero/core/learning'
import { playbackLessonStructure } from '@sistemazero/core/learning'
import type {
  LearnerStorageScopeRequest,
  LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import { ResolvedLearnerStorageScopeSchema } from '@sistemazero/core/learning-identity'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import type { LessonWithContent } from '../../src/domain/course/course'
import type { CreationDraftState } from '../../src/domain/creations/creation'
import { localDateSaoPaulo } from '../../src/domain/gamification/gamification'
import {
  lessonCompletionEvents,
  quizPassedEvents,
  sectionProjectEvents,
} from '../../src/domain/gamification/learning-awards'
import { needsFamilyInterests } from '../../src/domain/learning/family-interest-map'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { sectionDraftWorkspaces } from '../../src/domain/learning/section-progress-calculation'
import type { AvatarRepository } from '../../src/domain/ports/avatar-repository.port'
import type { CertificateRepository } from '../../src/domain/ports/certificate-repository.port'
import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type { CreationsRepository } from '../../src/domain/ports/creations-repository.port'
import type {
  AwardXpEventInput,
  GamificationRepository,
} from '../../src/domain/ports/gamification-repository.port'
import type { LearningActivityRepository } from '../../src/domain/ports/learning-activity-repository.port'
import type { LearningAppearanceReader } from '../../src/domain/ports/learning-appearance-reader.port'
import type { LearningCourseProgressReader } from '../../src/domain/ports/learning-course-progress-reader.port'
import type { LearningLessonStateRepository } from '../../src/domain/ports/learning-lesson-state-repository.port'
import type {
  LearningPlatformActionReceipt,
  LearningPlatformActionRepository,
  LearningPlatformActionRequest,
  SaveLearningPlatformAction,
} from '../../src/domain/ports/learning-platform-action-repository.port'
import type { LearningQuizAttemptRepository } from '../../src/domain/ports/learning-quiz-attempt-repository.port'
import type { LearningOwner } from '../../src/domain/ports/learning-repository.port'
import type { LearningSectionFactsReader } from '../../src/domain/ports/learning-section-facts-reader.port'
import type {
  LearningSectionProgressRepository,
  SaveLearningSectionProgress,
} from '../../src/domain/ports/learning-section-progress-repository.port'
import type { LearningStudioBindingRepository } from '../../src/domain/ports/learning-studio-binding-repository.port'
import type { ProgressRepository } from '../../src/domain/ports/progress-repository.port'
import type { QuizAttemptRepository } from '../../src/domain/ports/quiz-attempt-repository.port'
import type { RoomRepository } from '../../src/domain/ports/room-repository.port'
import type { StudioLessonBindingRepository } from '../../src/domain/ports/studio-lesson-binding-repository.port'
import type { StudioSubmissionRepository } from '../../src/domain/ports/studio-submission-repository.port'
import type { VideoPositionRepository } from '../../src/domain/ports/video-position-repository.port'
import { studioLessonBaseline } from '../../src/domain/studio/lesson-baseline'
import { withPrivateLearningStorage } from '../../src/infrastructure/persistence/drizzle/private-learning-storage'
import type { InMemoryProgressRepository, InMemoryQuizAttemptRepository } from './in-memory'
import type { InMemoryLearningRepository } from './learning-in-memory'

function nativeAward(
  context: LearningStorageContext,
  gamification: GamificationRepository,
  events: AwardXpEventInput[],
  at: Date,
) {
  return events.length
    ? withPrivateLearningStorage(() =>
        gamification.awardForSubject(context, {
          ...nativeCoordinates(context),
          audience: context.kind === 'learner_profile' ? 'kids' : 'adult',
          events,
          now: at,
          today: localDateSaoPaulo(at),
          privileged: false,
        }),
      )
    : null
}

/**
 * Fakes das portas NATIVAS de aprendizagem para os testes HTTP (em memória). Guardam os fatos nos
 * mesmos fakes legados, nas coordenadas físicas do sujeito (perfil/conta + criador histórico),
 * para as fixtures de sempre continuarem valendo. A semântica de binding, proveniência, janela e
 * público do sujeito é provada no SQL real (`tests/db/learning-storage-context.test.ts`): estes
 * fakes NÃO a reproduzem e não servem de prova dela.
 */
export function nativeCoordinates(context: LearningStorageContext): LearningOwner {
  return context.kind === 'adult_account'
    ? { userId: context.accountId, accountId: context.accountId, subjectKind: 'adult_account' }
    : {
        userId: context.scope.identity.profileId,
        accountId: context.scope.identity.creatorAccountSnapshotId,
        subjectKind: 'learner_profile' as const,
      }
}
const audienceOf = (context: LearningStorageContext) =>
  context.kind === 'learner_profile' ? ('kids' as const) : ('adult' as const)

/** Transport fixture; PostgreSQL tests qualify baseline hashes, publication and provenance. */
export class InMemoryLearningStudioBindingRepository implements LearningStudioBindingRepository {
  constructor(
    private readonly courses: CourseRepository,
    private readonly bindings: StudioLessonBindingRepository,
  ) {}
  prepare: LearningStudioBindingRepository['prepare'] = async (context, selected, publication) => {
    const stored = await this.bindings.find(nativeCoordinates(context), selected.blockId)
    if (stored) {
      if (
        stored.workspaceId ||
        stored.baseline.lessonId !== selected.lessonId ||
        stored.baseline.courseId !== publication.courseId
      )
        throw new LearningConflictError()
      return { ...stored.baseline, bound: true }
    }
    const lesson = await this.courses.findLessonWithContent(selected.lessonId),
      block = lesson?.blocks.find((item) => item.id === selected.blockId)
    if (
      !lesson?.isPublished ||
      lesson.courseId !== publication.courseId ||
      block?.content.kind !== 'studio'
    )
      throw new LearningConflictError()
    return {
      ...studioLessonBaseline({
        ...selected,
        courseId: lesson.courseId,
        configuration: block.content,
      }),
      bound: false,
    }
  }
  confirm: LearningStudioBindingRepository['confirm'] = async (
    context,
    block,
    confirmation,
    publication,
  ) => {
    const prepared = await this.prepare(context, block, publication)
    if (
      prepared.id !== confirmation.baselineId ||
      studioProjectContinuityIssue(confirmation.environment, prepared.configuration.initialProject)
    )
      throw new LearningConflictError()
    const stored = await this.bindings.bindRecorded(nativeCoordinates(context), prepared)
    return { ...stored.baseline, bound: true }
  }
}

/** HTTP fixture storage only; SQL namespace/binding/publication fences are tested in PostgreSQL. */
export class InMemoryLearningActivityRepository implements LearningActivityRepository {
  constructor(private readonly store: InMemoryLearningRepository) {}
  read: LearningActivityRepository['read'] = (context, lessonId) =>
    this.store.getProgress(nativeCoordinates(context), lessonId)
  navigate: LearningActivityRepository['navigate'] = (context, lessonId, sectionId, opening) =>
    this.store.saveNavigation(nativeCoordinates(context), lessonId, sectionId, { opening })
  save: LearningActivityRepository['save'] = (context, command) =>
    this.store.saveProgress({ ...nativeCoordinates(context), ...command })
  download: LearningActivityRepository['download'] = (context, command) =>
    this.store.recordMaterialDownload({ ...nativeCoordinates(context), ...command })
  findAttempt: LearningActivityRepository['findAttempt'] = async (context, lessonId, id) =>
    (await this.store.listAttempts(nativeCoordinates(context), lessonId)).find(
      (item) => item.id === id,
    ) ?? null
  attempt: LearningActivityRepository['attempt'] = (context, lessonId, attempt) =>
    this.store.recordAttempt(nativeCoordinates(context), lessonId, attempt)
  attempts: LearningActivityRepository['attempts'] = (context, lessonId) =>
    this.store.listAttempts(nativeCoordinates(context), lessonId)
  evidence: LearningActivityRepository['evidence'] = (context, lessonId, beforeId) =>
    this.store.listEvidence(nativeCoordinates(context), lessonId, beforeId)
  findEvidence: LearningActivityRepository['findEvidence'] = (context, lessonId, id) =>
    this.store.getEvidence(nativeCoordinates(context), lessonId, id)
}

export class InMemoryLearningCourseProgressReader implements LearningCourseProgressReader {
  constructor(
    private readonly courses: CourseRepository,
    private readonly progress: InMemoryProgressRepository,
    private readonly positions: VideoPositionRepository,
  ) {}
  async read(context: LearningStorageContext, courseId: string) {
    const owner = nativeCoordinates(context),
      course = await this.courses.findCourseById(courseId)
    if (!course) throw new LearningConflictError()
    const modules = await this.courses.findOutline(courseId, { publishedOnly: true }),
      published = new Set(modules.flatMap((module) => module.lessons.map((lesson) => lesson.id))),
      rows = this.progress.completions.filter(
        (row) => row.userId === owner.userId && published.has(row.lessonId),
      ),
      completedLessonIds = rows.map((row) => row.lessonId),
      lastCompletedAt = rows.length
        ? new Date(Math.max(...rows.map((row) => row.completedAt.getTime())))
        : null,
      lastId = await this.positions.lastAccessedLessonId(owner.userId, courseId),
      lastAt = (await this.positions.lastAccessByCourse(owner.userId)).get(courseId)
    return {
      course,
      modules,
      completedLessonIds,
      totalLessons: published.size,
      completedLessons: rows.length,
      lastCompletedAt,
      lastAccess: lastId && lastAt ? { lessonId: lastId, at: lastAt } : null,
    }
  }
}

export class InMemoryLearningLessonStateRepository implements LearningLessonStateRepository {
  constructor(
    private readonly courses: CourseRepository,
    private readonly progress: InMemoryProgressRepository,
    private readonly positions: VideoPositionRepository,
    private readonly clock: () => Date,
    private readonly gamification: GamificationRepository,
  ) {}
  async read(context: LearningStorageContext, lessonId: string) {
    const owner = nativeCoordinates(context),
      row = this.progress.completions.find(
        (item) => item.userId === owner.userId && item.lessonId === lessonId,
      )
    return {
      completedAt: row?.completedAt ?? null,
      positionSeconds: await this.positions.findPosition(owner.userId, lessonId, owner.subjectKind),
    }
  }
  complete: LearningLessonStateRepository['complete'] = async (context, lessonId) => {
    const lesson = await this.courses.findLesson(lessonId)
    if (!lesson) throw new LearningConflictError()
    const firstCompletion = await this.progress.markComplete(
      nativeCoordinates(context).userId,
      lessonId,
      lesson.courseId,
      this.clock(),
    )
    try {
      const progress = await new InMemoryLearningCourseProgressReader(
          this.courses,
          this.progress,
          this.positions,
        ).read(context, lesson.courseId),
        completed = new Set(progress.completedLessonIds),
        module = progress.modules.find((item) => item.id === lesson.moduleId),
        unitCompleted = Boolean(
          module?.lessons.length && module.lessons.every((item) => completed.has(item.id)),
        ),
        award = await nativeAward(
          context,
          this.gamification,
          lessonCompletionEvents({
            lessonId,
            moduleId: lesson.moduleId,
            courseId: lesson.courseId,
            audience: progress.course.audience,
            modality: progress.course.modality,
            learner: progress.course.learner,
            unitCompleted,
            courseCompleted:
              progress.totalLessons > 0 && progress.completedLessons === progress.totalLessons,
          }),
          this.clock(),
        )
      return { firstCompletion, unitCompleted, award }
    } catch (error) {
      if (firstCompletion) {
        const index = this.progress.completions.findIndex(
          (row) => row.userId === nativeCoordinates(context).userId && row.lessonId === lessonId,
        )
        if (index >= 0) this.progress.completions.splice(index, 1)
      }
      throw error
    }
  }
  savePosition: LearningLessonStateRepository['savePosition'] = async (
    context,
    lessonId,
    seconds,
  ) => {
    const lesson = await this.courses.findLesson(lessonId),
      at = this.clock()
    if (!lesson) throw new LearningConflictError()
    await this.positions.upsert(
      nativeCoordinates(context).userId,
      lessonId,
      lesson.courseId,
      seconds,
      at,
      nativeCoordinates(context).subjectKind,
    )
    return at
  }
}

export class InMemoryLearningQuizAttemptRepository implements LearningQuizAttemptRepository {
  private readonly revisions = new Map<string, string>()
  constructor(
    private readonly courses: CourseRepository,
    private readonly attempts: InMemoryQuizAttemptRepository,
    private readonly clock: () => Date,
    private readonly gamification: GamificationRepository,
  ) {}
  save: LearningQuizAttemptRepository['save'] = async (context, command) => {
    const owner = nativeCoordinates(context),
      lesson = await this.courses.findLesson(command.lessonId)
    if (!lesson) throw new LearningConflictError()
    const prior = this.attempts.attempts.find((item) => item.id === command.id)
    if (
      prior &&
      (prior.userId !== owner.userId ||
        prior.accountId !== owner.accountId ||
        prior.lessonId !== command.lessonId ||
        prior.blockId !== command.blockId ||
        this.revisions.get(command.id) !== command.revision ||
        JSON.stringify(prior.answers) !== JSON.stringify(command.answers) ||
        prior.score !== command.score ||
        prior.passed !== command.passed)
    )
      throw new LearningConflictError()
    const saved = prior
        ? true
        : await this.attempts.save(
            {
              ...owner,
              id: command.id,
              lessonId: command.lessonId,
              blockId: command.blockId,
              courseId: lesson.courseId,
              answers: command.answers,
              explanation: command.explanation ?? null,
              score: command.score,
              passed: command.passed,
              createdAt: this.clock(),
            },
            { cooldownMs: command.cooldownMs },
          ),
      summary = (await this.attempts.summarizeByBlockIds(owner.userId, [command.blockId])).get(
        command.blockId,
      )
    if (!summary) throw new LearningConflictError()
    if (!prior && saved) this.revisions.set(command.id, command.revision)
    try {
      const course = await this.courses.findCourseById(lesson.courseId),
        award =
          saved && command.passed && course?.learner !== 'parents'
            ? await nativeAward(
                context,
                this.gamification,
                quizPassedEvents({ blockId: command.blockId, score: command.score }),
                this.clock(),
              )
            : null
      return {
        state: prior
          ? ('replayed' as const)
          : saved
            ? ('recorded' as const)
            : ('cooldown' as const),
        summary,
        award,
      }
    } catch (error) {
      if (!prior && saved) {
        const index = this.attempts.attempts.findIndex((row) => row.id === command.id)
        if (index >= 0) this.attempts.attempts.splice(index, 1)
        this.revisions.delete(command.id)
      }
      throw error
    }
  }
  async summarize(context: LearningStorageContext, lessonId: string) {
    const lesson = await this.courses.findLessonWithContent(lessonId)
    return this.attempts.summarizeByBlockIds(
      nativeCoordinates(context).userId,
      lesson?.blocks.filter((block) => block.kind === 'quiz').map((block) => block.id) ?? [],
    )
  }
}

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
            .filter(
              (b) =>
                b.kind === 'studio' ||
                b.kind === 'pinta' ||
                b.kind === 'molda' ||
                b.kind === 'pensa',
            )
            .map((b) => b.id),
        ),
        this.deps.positions.findPosition(owner.userId, lesson.id, owner.subjectKind),
        lesson.blocks.some((block) => block.kind === 'certificate')
          ? this.deps.certificates.findByUserAndCourse(owner.userId, lesson.courseId)
          : Promise.resolve(null),
      ])
    const familyInterests = needsFamilyInterests(owner, lesson)
      ? await this.deps.learning.getFamilyInterests(owner, lesson.courseId)
      : undefined
    const conhecaFeitos = lesson.blocks.some((block) => block.kind === 'conheca')
      ? await this.deps.learning.listConhecaTemasFeitos(owner)
      : []
    const lessonCompleted = completed.includes(lesson.id)
    const drafts = new Map<string, CreationDraftState>()
    if (!lessonCompleted && this.deps.drafts) {
      const workspaces = [...sectionDraftWorkspaces(structure, lesson, records).values()]
      for (const [kind, tool] of [
        ['studio', 'lesson-studio'],
        ['pinta', 'lesson-pinta'],
        ['molda', 'lesson-molda'],
        ['pensa', 'lesson-pensa'],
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
      ...(conhecaFeitos.length ? { conhecaFeitos } : {}),
      ...(familyInterests ? { familyInterests } : {}),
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
  constructor(
    private readonly learning: InMemoryLearningRepository,
    private readonly courses: CourseRepository,
    private readonly gamification: GamificationRepository,
    private readonly clock: () => Date,
  ) {}
  read(context: LearningStorageContext, lessonId: string) {
    return this.learning.getSectionProgress(nativeCoordinates(context), lessonId)
  }
  async save(context: LearningStorageContext, input: SaveLearningSectionProgress) {
    this.saves.push({ context: structuredClone(context), input: structuredClone(input) })
    // Como no repositório SQL, fato e prêmio são UM efeito: se o prêmio falha, a parte e a
    // evidência não ficam gravadas (a transação real desfaz tudo e a rota responde 503).
    const before = {
      progress: structuredClone([...this.learning.sectionProgress]),
      evidence: structuredClone([...this.learning.evidence]),
    }
    try {
      await this.learning.saveSectionProgress(
        nativeCoordinates(context),
        input.lessonId,
        input.structureRevision,
        input.records,
        input.blockRevisions,
        input.evidence,
      )
      const lesson = await this.courses.findLesson(input.lessonId),
        course = lesson && (await this.courses.findCourseById(lesson.courseId))
      return await nativeAward(
        context,
        this.gamification,
        course?.learner === 'parents' ? [] : sectionProjectEvents(input.lessonId, input.evidence),
        this.clock(),
      )
    } catch (error) {
      this.learning.sectionProgress.clear()
      for (const [key, value] of before.progress) this.learning.sectionProgress.set(key, value)
      this.learning.evidence.clear()
      for (const [key, value] of before.evidence) this.learning.evidence.set(key, value)
      throw error
    }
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
