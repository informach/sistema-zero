import {
  type Info,
  readyActivities,
  type ToolCommand,
  type ToolState,
  topicSchema,
} from '@sistemazero/core/course-tools'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { CourseNotFoundError } from '../../domain/course/course.errors'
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
// A transação entrega um retrato privado e exclusivo. A operação nunca aceita um estado inteiro do cliente.
export function changeState(state: ToolState, cmd: ToolCommand, at: string): ToolState {
  if (cmd.action === 'add') {
    if (state.children.length >= 30) invalid()
    const id = crypto.randomUUID()
    const source = { origin: 'tool' as const, at }
    const child = {
      id,
      answers: { ...cmd.data, ...(state.legacy ? { assunto: state.legacy } : {}) },
      source: {
        nome: source,
        idade: source,
        ...(state.legacy ? { assunto: { at, origin: 'activity' as const } } : {}),
      },
      games: [],
    }
    return { active: id, children: [...state.children, child] }
  }
  const child = state.children.find((x) => x.id === cmd.child)
  if (!child) invalid()
  if (cmd.action === 'remove') {
    state.children = state.children.filter((x) => x !== child)
    if (child.id === state.active) state.active = state.children[0]?.id
  } else if (cmd.action === 'select') state.active = child.id
  else if (cmd.action === 'save') {
    const id = cmd.replace ?? crypto.randomUUID()
    if (cmd.replace && !child.games.some((x) => x.id === id)) invalid()
    if (!cmd.replace && child.games.length >= 300) invalid()
    child.games = [{ id, at, game: cmd.game }, ...child.games.filter((x) => x.id !== id)]
  } else if (cmd.action === 'drop') child.games = child.games.filter((x) => x.id !== cmd.id)
  else {
    for (const key of Object.keys(cmd.data) as Info[]) {
      if (cmd.action === 'first' && child.answers[key] !== undefined) continue
      Object.assign(child.answers, { [key]: Reflect.get(cmd.data, key) })
      child.source[key] =
        cmd.action === 'activity'
          ? { origin: 'activity', at, lessonId: cmd.lessonId, blockId: cmd.blockId }
          : { origin: 'tool', at }
    }
  }
  return state
}
export interface ToolStore {
  access(context: LearningStorageContext, courseId: string, cmd?: ToolCommand): Promise<ToolState>
}
export class CourseToolService {
  constructor(
    private auth: Pick<LearningCourseAuthorization, 'course'>,
    private courses: Pick<CourseRepository, 'findLessonWithContent'>,
    private store: ToolStore,
  ) {}
  async access(request: LearningCourseRequest, slug: string, cmd?: ToolCommand) {
    if (
      request.actor.contentPreview ||
      request.actor.privileged ||
      request.actor.userId !== request.actor.accountId
    )
      throw new ForbiddenError('Entre com a sua conta no Família.')
    const access = await this.auth.course(request, { kind: 'slug', slug })
    if (
      access.mode !== 'study' ||
      access.context.kind !== 'adult_account' ||
      access.context.accountId !== request.actor.accountId
    )
      throw new ForbiddenError('Entre com a sua conta no Família.')
    const { course, context } = access
    if (cmd?.action === 'activity') {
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
        !keys?.length ||
        Object.keys(cmd.data).some((x) => !keys.includes(x as Info))
      )
        invalid()
    } else if (!course.courseTools?.enabled.includes('jogo')) throw new CourseNotFoundError()
    access.assertCurrent()
    const state = await this.store.access(context, course.id, cmd)
    access.assertCurrent()
    return state
  }
}
