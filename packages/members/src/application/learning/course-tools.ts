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
// Projeção só para leitura. Preserva a primeira escolha na ficha se o mapa for esvaziado.
export function withMap(state: ToolState, topics: number[] = []): ToolState {
  const owner = state.mapOwner === undefined ? state.children[0]?.id : state.mapOwner
  if (!owner) return state.mapOwner === null ? state : { ...state, ...initialState(topics) }
  const map = initialState(topics).legacy
  if (!map) return state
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
    return {
      mapOwner: state.mapOwner === undefined ? (state.children[0]?.id ?? id) : state.mapOwner,
      active: id,
      children: [...state.children, child],
    }
  }
  const child = state.children.find((x) => x.id === cmd.child)
  if (!child) invalid()
  if (cmd.action === 'remove') {
    if ((state.mapOwner === undefined ? state.children[0]?.id : state.mapOwner) === child.id)
      state.mapOwner = null
    state.children = state.children.filter((x) => x !== child)
    if (child.id === state.active) state.active = state.children[0]?.id
  } else if (cmd.action === 'select') state.active = child.id
  else if (cmd.action === 'save') {
    // Uma nova tentativa após perder a conexão não deve duplicar o mesmo jogo.
    const game = cmd.game
    const existing =
      !cmd.replace &&
      child.games.find(
        ({ game: g }) =>
          g.seed === game.seed &&
          g.version === game.version &&
          g.game === game.game &&
          g.topic === game.topic &&
          g.age === game.age &&
          g.answer === game.answer &&
          g.custom?.join(',') === game.custom?.join(','),
      )
    const id = cmd.replace ?? (existing ? existing.id : crypto.randomUUID())
    if (cmd.replace && !child.games.some((x) => x.id === id)) invalid()
    if (!cmd.replace && !existing && child.games.length >= 300) invalid()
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
    } else if (
      !course.courseTools?.enabled.length ||
      ((cmd?.action === 'save' || cmd?.action === 'drop') &&
        !course.courseTools.enabled.includes('jogo'))
    )
      throw new CourseNotFoundError()
    access.assertCurrent()
    const state = await this.store.access(context, course.id, cmd)
    access.assertCurrent()
    return state
  }
}
