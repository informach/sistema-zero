import {
  LESSON_QUESTION_WINDOW_DAYS,
  type LessonQuestionDetail,
  type LessonQuestionErrorCode,
  type LessonQuestionGroupView,
  type LessonQuestionLesson,
  lessonQuestionDecisionInputSchema,
  lessonQuestionGroupInputSchema,
  lessonQuestionGroupPatchSchema,
  lessonQuestionPageQuerySchema,
  videoTimeLabel,
} from '@sistemazero/core/lesson-questions'
import { type Logger, serializeError } from '@sistemazero/core/logging'
import { deterministicSourceId } from '../../domain/gamification/source-id'
import type { LessonQuestionRepository } from '../../domain/ports/lesson-question-repository.port'
import { DomainError } from '../../domain/shared/errors'
import type { EditorialActor, EditorialService } from './editorial.service'

export class LessonQuestionError extends DomainError {
  constructor(
    readonly code: LessonQuestionErrorCode,
    message: string,
  ) {
    super(message)
  }
}

interface SafeParser<T> {
  safeParse(
    value: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: { message: string }[] } }
}

function parse<T>(schema: SafeParser<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  throw new LessonQuestionError(
    'LESSON_QUESTION_INPUT_INVALID',
    result.error.issues[0]?.message ?? 'Confira os campos.',
  )
}

/** Espaço de nomes fixo do id do item da Publicação que nasce de um grupo de dúvidas. */
const LESSON_QUESTION_ITEM_NAMESPACE = '3c8f6a0e-6a37-4d39-9f3e-2b8e1f0c5d71'

const groupNotFound = () =>
  new LessonQuestionError('LESSON_QUESTION_GROUP_NOT_FOUND', 'Não encontramos este grupo.')
const lessonNotFound = () =>
  new LessonQuestionError('LESSON_QUESTION_LESSON_NOT_FOUND', 'Não encontramos esta aula.')
const conflict = (message: string) => new LessonQuestionError('LESSON_QUESTION_CONFLICT', message)

/**
 * A triagem das dúvidas das aulas (melhoria do admin, Lote 10): a equipe junta as perguntas
 * parecidas de uma aula, escreve o assunto e decide. Explicação coletiva e correção viram item na
 * Publicação; se o item não sair na hora, a decisão fica gravada e a tela oferece criar de novo.
 */
export class LessonQuestionService {
  private readonly clock: () => Date
  private readonly logger?: Pick<Logger, 'warn'>

  constructor(
    private readonly repository: LessonQuestionRepository,
    private readonly editorial: Pick<EditorialService, 'create'>,
    options: { clock?: () => Date; logger?: Pick<Logger, 'warn'> } = {},
  ) {
    this.clock = options.clock ?? (() => new Date())
    this.logger = options.logger
  }

  private since(): Date {
    return new Date(this.clock().getTime() - LESSON_QUESTION_WINDOW_DAYS * 86_400_000)
  }

  /** `courseIds`: só as aulas destes cursos (o professor, Lote 16); `null` = todas. */
  async lessons(
    audience: 'kids' | 'adult' | null,
    courseIds: readonly string[] | null = null,
  ): Promise<{ lessons: LessonQuestionLesson[] }> {
    return {
      lessons: await this.repository.lessons({ since: this.since(), audience, courseIds }),
    }
  }

  /** O curso da aula (`null` se a aula não existe), para o alcance do professor. */
  async courseOfLesson(lessonId: string): Promise<string | null> {
    return (await this.repository.lesson(lessonId, this.since()))?.courseId ?? null
  }

  /** O curso do grupo (`null` se o grupo não existe). */
  async courseOfGroup(id: string): Promise<string | null> {
    return (await this.repository.group(id))?.courseId ?? null
  }

  async detail(lessonId: string, query: unknown = {}): Promise<LessonQuestionDetail> {
    const page = parse(lessonQuestionPageQuerySchema, query)
    if (page.after && page.after.lessonId !== lessonId)
      throw new LessonQuestionError(
        'LESSON_QUESTION_INPUT_INVALID',
        'O cursor não corresponde a esta aula.',
      )
    const lesson = await this.repository.lesson(lessonId, this.since())
    if (!lesson) throw lessonNotFound()
    const [questions, groups] = await Promise.all([
      this.repository.questions(lessonId, this.since(), page),
      this.repository.groups(lessonId),
    ])
    return { lesson, questions: questions.items, nextCursor: questions.nextCursor, groups }
  }

  private async view(id: string): Promise<LessonQuestionGroupView> {
    const group = await this.repository.group(id)
    if (!group) throw groupNotFound()
    return group
  }

  async create(actor: EditorialActor, body: unknown): Promise<LessonQuestionGroupView> {
    const input = parse(lessonQuestionGroupInputSchema, body)
    const lesson = await this.repository.lesson(input.lessonId, this.since())
    if (!lesson) throw lessonNotFound()
    const id = await this.repository.createGroup(
      {
        lessonId: input.lessonId,
        courseId: lesson.courseId,
        subject: input.subject,
        messageIds: input.messageIds,
      },
      { userId: actor.userId, name: actor.name },
      this.clock(),
    )
    if (!id)
      throw conflict('Alguma pergunta já está em outro grupo ou não é desta aula. Abra de novo.')
    return this.view(id)
  }

  async update(actor: EditorialActor, id: string, body: unknown): Promise<LessonQuestionGroupView> {
    void actor
    const patch = parse(lessonQuestionGroupPatchSchema, body)
    const group = await this.view(id)
    if (group.decision !== null) throw conflict('Este grupo já tem uma decisão e fica como estava.')
    const result = await this.repository.updateGroup(id, patch, this.clock())
    if (result === 'decided') throw conflict('Este grupo já tem uma decisão e fica como estava.')
    if (result === 'empty')
      throw new LessonQuestionError(
        'LESSON_QUESTION_INPUT_INVALID',
        'O grupo precisa de pelo menos uma pergunta.',
      )
    if (result === 'conflict')
      throw conflict(
        'O grupo mudou enquanto você editava, ou uma pergunta já está em outro grupo. Abra de novo.',
      )
    return this.view(id)
  }

  async decide(actor: EditorialActor, id: string, body: unknown): Promise<LessonQuestionGroupView> {
    const input = parse(lessonQuestionDecisionInputSchema, body)
    const group = await this.view(id)
    if (group.decision) throw conflict('Este grupo já tem uma decisão.')
    const decided = await this.repository.decide(
      id,
      input.version,
      input.decision,
      { userId: actor.userId, name: actor.name },
      this.clock(),
    )
    if (!decided) throw conflict('O grupo mudou enquanto você decidia. Abra de novo.')
    if (input.decision === 'sem_mudanca') return this.view(id)
    try {
      return await this.ensureItem(actor, id)
    } catch (error) {
      // A decisão já ficou gravada; a tela mostra "Criar o item na Publicação" para tentar de novo.
      this.logger?.warn('lesson_question.item_failed', {
        groupId: id,
        error: serializeError(error),
      })
      return this.view(id)
    }
  }

  /** Cria o item da Publicação de uma decisão de explicação ou correção, se ainda não existe. */
  async ensureItem(actor: EditorialActor, id: string): Promise<LessonQuestionGroupView> {
    const group = await this.view(id)
    if (group.decision !== 'explicacao' && group.decision !== 'correcao')
      throw new LessonQuestionError(
        'LESSON_QUESTION_INPUT_INVALID',
        'Só explicação coletiva e correção viram item na Publicação.',
      )
    if (group.editorialItemId) return group
    const lesson = await this.repository.lesson(group.lessonId, this.since())
    if (!lesson) throw lessonNotFound()
    const window =
      group.startSecond !== null && group.endSecond !== null
        ? group.startSecond === group.endSecond
          ? `, em ${videoTimeLabel(group.startSecond)}`
          : `, de ${videoTimeLabel(group.startSecond)} a ${videoTimeLabel(group.endSecond)}`
        : ''
    const count = group.questionCount === 1 ? '1 pergunta' : `${group.questionCount} perguntas`
    // O id do item sai do id do grupo: duas tentativas ao mesmo tempo (ou uma nova tentativa
    // depois de uma falha no meio) chegam ao MESMO item, nunca a dois.
    const item = await this.editorial.create(
      actor,
      {
        kind: group.decision,
        title: group.subject,
        audience: lesson.audience,
        target: { kind: 'lesson', id: lesson.lessonId, parentId: lesson.courseId },
        origin: `Dúvidas da aula "${lesson.lessonTitle}"${window} (${count})`.slice(0, 200),
      },
      { id: deterministicSourceId(LESSON_QUESTION_ITEM_NAMESPACE, id) },
    )
    if (!(await this.repository.linkItem(id, item.id, this.clock())))
      this.logger?.warn('lesson_question.item_mismatch', { groupId: id, itemId: item.id })
    return this.view(id)
  }
}
