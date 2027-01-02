import {
  applyToolCommand,
  crisisTools,
  currentChild,
  gameTool,
  type Info,
  planTool,
  readyActivities,
  type Tool,
  type ToolCommand,
  type ToolState,
  topicSchema,
} from '@sistemazero/core/course-tools'
import type { CrisisCommand, CrisisState } from '@sistemazero/core/course-tools/crises'
import type { PlanCommand, PlanView } from '@sistemazero/core/course-tools/plan-commands'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { CourseNotFoundError, LessonLockedError } from '../../domain/course/course.errors'
import { planCatalog } from '../../domain/learning/plan-catalog'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type {
  LearningCourseAuthorization,
  LearningCourseRequest,
} from './learning-course-authorization'

function invalid(): never {
  throw new ValidationError('Confira a ficha e tente de novo.')
}
export function initialState(topics: number[] = []): ToolState {
  const legacy = topics.filter((x) => topicSchema.safeParse(x).success)
  return legacy.length ? { children: [], legacy } : { children: [] }
}
// Projeção só para leitura. Preserva a primeira escolha na ficha se o mapa for esvaziado.
export function withMap(state: ToolState, topics: number[] = []): ToolState {
  const owner = state.mapOwner === undefined ? state.children[0]?.id : state.mapOwner
  if (!owner) return state.mapOwner === null ? state : { ...state, ...initialState(topics) }
  const map = initialState(topics).legacy
  if (!map || state.children.find((c) => c.id === owner)?.usos) return state
  return {
    ...state,
    children: state.children.map((ch) =>
      ch.id !== owner
        ? ch
        : {
            ...ch,
            answers: { ...ch.answers, assunto: map },
            source: {
              ...ch.source,
              assunto: {
                origin: 'activity',
                at: ch.source.assunto?.at ?? ch.source.nome?.at ?? '',
              },
            },
          },
    ),
  }
}
// A transação entrega um retrato privado e exclusivo. A operação nunca aceita um estado inteiro do cliente.
export function changeState(state: ToolState, cmd: ToolCommand, at: string) {
  return applyToolCommand(state, cmd, at, invalid)
}
export function requiredTool(cmd?: ToolCommand | PlanCommand | CrisisCommand) {
  if (cmd?.action === 'crisis') return crisisTools[cmd.tool]
  if (cmd?.action === 'plan') return planTool
  if (cmd?.action === 'save' || cmd?.action === 'drop') return gameTool
}
export function requireToolGrant(tool: Tool, grants: readonly string[]) {
  if (!grants.includes(tool.id))
    throw new LessonLockedError(`Conclua a aula que libera “${tool.title}”.`)
}
export interface ToolStore {
  crisis?(
    context: LearningStorageContext,
    courseId: string,
    cmd: CrisisCommand,
    staff: boolean,
  ): Promise<CrisisState>
  hasPublishedActivity?(courseId: string): Promise<boolean>
  plan?(
    context: LearningStorageContext,
    courseId: string,
    cmd: PlanCommand,
    staff: boolean,
  ): Promise<PlanView>
  unlocked(context: LearningStorageContext, courseId: string): Promise<string[]>
  access(
    context: LearningStorageContext,
    courseId: string,
    cmd?: ToolCommand,
    staff?: boolean,
  ): Promise<ToolState>
}
export class CourseToolService {
  constructor(
    private auth: Pick<LearningCourseAuthorization, 'course'>,
    private courses: Pick<CourseRepository, 'findLessonWithContent'>,
    private store: ToolStore,
  ) {}
  access(request: LearningCourseRequest, slug: string, cmd?: ToolCommand): Promise<ToolState>
  access(request: LearningCourseRequest, slug: string, cmd: PlanCommand): Promise<PlanView>
  access(request: LearningCourseRequest, slug: string, cmd: CrisisCommand): Promise<CrisisState>
  async access(
    request: LearningCourseRequest,
    slug: string,
    cmd?: ToolCommand | PlanCommand | CrisisCommand,
  ) {
    const tool = requiredTool(cmd)
    if (request.actor.contentPreview || request.actor.userId !== request.actor.accountId)
      throw new ForbiddenError('Entre com a sua conta no Família.')
    const access = await this.auth.course(request, { kind: 'slug', slug })
    if (
      access.mode !== 'study' ||
      access.context.kind !== 'adult_account' ||
      access.context.accountId !== request.actor.accountId
    )
      throw new ForbiddenError('Entre com a sua conta no Família.')
    const { course, context } = access
    if (cmd?.action === 'activity' || cmd?.action === 'survey' || cmd?.action === 'map') {
      const lesson = await this.courses.findLessonWithContent(cmd.lessonId)
      const block = lesson?.blocks.find((b) => b.id === cmd.blockId && b.kind === 'interactive')
      const content = block?.content as
        | { collects?: Info[]; activity?: { type?: string; readyId?: string } }
        | undefined
      const keys =
        content?.activity?.type === 'platform'
          ? readyActivities.find((a) => a.id === content.activity?.readyId)?.collects
          : content?.collects
      if (
        !lesson?.isPublished ||
        lesson.courseId !== course.id ||
        (cmd.action === 'activity'
          ? !keys?.length || Object.keys(cmd.data).some((x) => !keys.includes(x as Info))
          : content?.activity?.type !== 'platform' ||
            content.activity.readyId !==
              (cmd.action === 'map'
                ? 'mapa-de-interesses'
                : cmd.phase === 'start'
                  ? 'antes-de-comecar'
                  : 'antes-de-ir'))
      )
        invalid()
    } else if (tool) {
      if (!course.courseTools?.enabled.includes(tool.id)) throw new CourseNotFoundError()
    } else if (
      !course.courseTools?.enabled.length &&
      !(await this.store.hasPublishedActivity?.(course.id))
    ) {
      throw new CourseNotFoundError()
    }
    access.assertCurrent()
    const staff = access.accessReason === 'staff'
    if (!staff && tool) {
      requireToolGrant(tool, await this.store.unlocked(context, course.id))
      access.assertCurrent()
    }
    if (cmd?.action === 'crisis') {
      if (!this.store.crisis) invalid()
      const result = await this.store.crisis(context, course.id, cmd, staff)
      access.assertCurrent()
      return result
    }
    if (cmd?.action === 'plan') {
      if (!this.store.plan) invalid()
      const result = await this.store.plan(context, course.id, cmd, staff)
      access.assertCurrent()
      return result
    }
    if (cmd?.action === 'ideas') {
      const state = await this.store.access(context, course.id, undefined, staff)
      access.assertCurrent()
      const child = currentChild(state)
      const ids = child?.answers.assunto ?? state.legacy ?? []
      const { topics, help, alternatives, ready, trains } = planCatalog(
        ids,
        child?.answers.idade ?? 8,
        child?.answers.nome?.pronoun ?? 'ele',
      )
      return { children: [], ideas: { topics, help, alternatives, ready, trains } }
    }
    const state = await this.store.access(context, course.id, cmd, staff)
    access.assertCurrent()
    return state
  }
}
