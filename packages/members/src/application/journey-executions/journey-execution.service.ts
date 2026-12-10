import {
  type JourneyExecutionView,
  JourneyExecutionViewSchema,
} from '@sistemazero/core/activity-attempts'
import { ValidationError } from '@sistemazero/core/errors'
import { ResolveJourneyExecutionCommandSchema } from '@sistemazero/core/learning-context'
import {
  attemptErrors,
  coursePublicationRevisionIdFor,
  journeyExecutionIdFor,
  sha256Hex,
  stableJson,
} from '../../domain/activity-attempts/attempt'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type {
  DrizzleActivityAttemptRepository,
  JourneyExecutionRecord,
} from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type {
  ActivityAttemptService,
  ActivityLearnerInput,
} from '../activity-attempts/activity-attempt.service'
import type { JourneyCourseAuthority } from './journey-course-authority'

const MAX_MANIFEST_LESSONS = 500

/**
 * Execução canônica de um curso (P1-11). Na F1 só existe estudo próprio, que é o adaptador do
 * contexto antigo: o progresso, a conclusão e o XP continuam nas tabelas e no ledger atuais
 * (`xp_events` único por perfil e aula/curso), então repetir ou reabrir nunca premia de novo.
 * O acesso é o MESMO da aula (`CheckAccessService`); a P1-11 não liga direitos positivos aos
 * cursos. A atribuição institucional (F2) responde indisponível, sem destinatário fictício.
 */
export class JourneyExecutionService {
  constructor(
    private readonly deps: {
      repository: Pick<DrizzleActivityAttemptRepository, 'resolveJourney' | 'findJourney'>
      courses: Pick<CourseRepository, 'findOutline'>
      structures: Pick<LearningRepository, 'getStructure'>
      authority: JourneyCourseAuthority
      attempts: Pick<ActivityAttemptService, 'learner'>
      clock: () => Date
    },
  ) {}

  async resolve(input: ActivityLearnerInput, raw: unknown): Promise<JourneyExecutionView> {
    const parsed = ResolveJourneyExecutionCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Pedido inválido para este curso.')
    const command = parsed.data
    if (command.selection.kind !== 'self_directed' || command.importProposalId)
      throw attemptErrors.originUnavailable()
    const learner = await this.deps.attempts.learner(input)
    const authority = await this.deps.authority.authorize(input, command.courseId, 'create')
    const outline = await this.deps.courses.findOutline(command.courseId, { publishedOnly: true })
    const lessonIds = outline
      .flatMap((module) => module.lessons.map((lesson) => lesson.id))
      .slice(0, MAX_MANIFEST_LESSONS)
    const manifest = []
    for (const lessonId of lessonIds)
      manifest.push({
        lessonId,
        structureRevision: (await this.deps.structures.getStructure(lessonId))?.revision ?? null,
      })
    const origin = { kind: 'self_directed', profileId: learner.profileId }
    authority.assertCurrent()
    const execution = await this.deps.repository.resolveJourney(
      {
        id: journeyExecutionIdFor(learner.profileId, command.courseId, 'self_directed'),
        profileId: learner.profileId,
        courseId: command.courseId,
        originKind: 'self_directed',
        origin,
        coursePublicationRevisionId: coursePublicationRevisionIdFor(
          command.courseId,
          sha256Hex(stableJson(manifest)),
        ),
        manifest,
        version: 1,
        createdAt: this.deps.clock(),
      },
      authority,
    )
    authority.assertCurrent()
    return toView(execution)
  }

  /** Revalida a origem e o acesso atual a cada leitura; outra criança recebe 404. */
  async get(input: ActivityLearnerInput, executionId: string): Promise<JourneyExecutionView> {
    const learner = await this.deps.attempts.learner(input)
    const execution = await this.deps.repository.findJourney(executionId)
    if (!execution || execution.profileId !== learner.profileId)
      throw attemptErrors.journeyNotFound()
    const authority = await this.deps.authority.authorize(input, execution.courseId)
    authority.assertCurrent()
    return toView(execution)
  }
}

function toView(execution: JourneyExecutionRecord): JourneyExecutionView {
  return JourneyExecutionViewSchema.parse({
    execution: {
      id: execution.id,
      profileId: execution.profileId,
      courseId: execution.courseId,
      coursePublicationRevisionId: execution.coursePublicationRevisionId,
      origin: execution.origin,
      version: execution.version,
      createdAt: execution.createdAt.toISOString(),
    },
    manifest: execution.manifest,
  })
}
