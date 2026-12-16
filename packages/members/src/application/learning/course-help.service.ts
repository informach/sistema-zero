import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  type CourseHelpReceipt,
  CourseHelpReceiptSchema,
  type CourseHelpRequest,
  CourseHelpRequestSchema,
} from '@sistemazero/core/learning/course-help'
import { deterministicSourceId } from '../../domain/gamification/source-id'
import type { LearningConversationRepository } from '../../domain/ports/learning-conversation-repository.port'
import type {
  LearningCourseAuthorization,
  LearningCourseRequest,
} from './learning-course-authorization'

/** Espaço próprio dos ids da dúvida do curso: nunca colide com os da dúvida da aula. */
const COURSE_HELP_NAMESPACE = '5f0d6c3e-7a51-4b8e-9c2a-3d4e1f6a8b90'

/**
 * A dúvida sobre o CURSO inteiro (Mesa da família, lote 4, 16/12/2026): o mesmo caminho da dúvida
 * da aula (`LearningExecutionService.help`), sem aula e sem parte. A conversa nasce `general`
 * (sem referência, como a ajuda geral roteada), com o curso e o título do curso, e chega em
 * Recados. Quem pode: a conta adulta que estuda o curso (a mesma autorização do curso que abre o
 * detalhe). A criança pede ajuda pelo "Preciso de ajuda"; a prévia da equipe não pergunta.
 *
 * Com `requestId`, o id da mensagem é determinístico: tentar de novo devolve a mesma conversa.
 * Sem ele, cada envio é uma conversa nova (o `general` não tem índice único por referência).
 */
export class CourseHelpService {
  constructor(
    private readonly deps: {
      authorization: Pick<LearningCourseAuthorization, 'course'>
      conversations: Pick<LearningConversationRepository, 'post'>
      id?: () => string
    },
  ) {}

  async ask(
    request: LearningCourseRequest,
    slug: string,
    input: CourseHelpRequest,
  ): Promise<CourseHelpReceipt> {
    const command = CourseHelpRequestSchema.parse(input)
    if (request.actor.privileged)
      throw new ForbiddenError('A prévia da equipe não envia dúvida como aluno.')
    const scope = await this.deps.authorization.course(request, { kind: 'slug', slug })
    if (scope.mode !== 'study')
      throw new ForbiddenError('A prévia da equipe não envia dúvida como aluno.')
    if (scope.context.kind !== 'adult_account')
      throw new ForbiddenError('O pedido de ajuda da criança passa pelo "Preciso de ajuda".')
    const id = command.requestId
      ? deterministicSourceId(
          COURSE_HELP_NAMESPACE,
          `${request.actor.userId}:course:${scope.course.id}:${command.requestId}`,
        )
      : (this.deps.id ?? randomUUID)()
    const result = await this.deps.conversations.post(
      scope.context,
      { audience: scope.course.audience, scopeKey: 'profile' },
      {
        id,
        target: { kind: 'context', contextType: 'general', contextRef: null },
        body: command.body,
        spoken: command.spoken === true,
        authorName: null,
        helpContext: null,
      },
      { courseId: scope.course.id, lessonId: null, title: scope.course.title.slice(0, 300) },
    )
    scope.assertCurrent()
    return CourseHelpReceiptSchema.parse({ threadId: result.conversationId })
  }
}
