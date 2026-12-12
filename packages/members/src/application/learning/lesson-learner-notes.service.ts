import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  isLessonLearnerDrawingKey,
  LessonLearnerDrawingCommitSchema,
  LessonLearnerDrawingKindSchema,
  LessonLearnerDrawingReadSchema,
  LessonLearnerDrawingSavedSchema,
  type LessonLearnerDrawingStored,
  type LessonLearnerNote,
  LessonLearnerNoteInputSchema,
  LessonLearnerNoteSavedSchema,
  LessonLearnerNotesSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import { LessonLearnerNotesUnavailableError } from '../../domain/learning/lesson-learner-note.errors'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type {
  LessonLearnerDrawingRepository,
  LessonLearnerNoteRepository,
  StoredLessonLearnerDrawing,
  StoredLessonLearnerNote,
} from '../../domain/ports/lesson-learner-note-repository.port'
import {
  isSchoolLearningExecutionRequest,
  type LearningLessonExecutionAuthorization,
  type NativeLearningExecutionRequest,
} from './learning-execution-request'
import type { AuthorizedLearningLesson } from './learning-lesson-authorization'

function view(note: StoredLessonLearnerNote): LessonLearnerNote {
  return {
    kind: note.kind,
    sectionId: note.sectionId,
    text: note.text,
    spoken: note.spoken,
    updatedAt: note.updatedAt.toISOString(),
  }
}

function drawingView(drawing: StoredLessonLearnerDrawing): LessonLearnerDrawingStored {
  return {
    kind: drawing.kind,
    key: drawing.objectKey,
    width: drawing.width,
    height: drawing.height,
    bytes: drawing.bytes,
    updatedAt: drawing.updatedAt.toISOString(),
  }
}

/**
 * O que a criança escreve ou fala na aula, guardado na conta (11/12/2026): a reflexão do fim da
 * aula do Explorador, a previsão de cada parte do Construtor e o "aprendi" do fim da aula do
 * Construtor. A aula passa pela mesma autorização do player (matrícula, público, perfil e trava);
 * o dono é sempre o perfil da sessão, nunca um id vindo do navegador. Só o perfil da criança em
 * casa grava: o adulto, a prévia da equipe e o tablet da escola não têm onde guardar.
 */
export class LessonLearnerNotesService {
  constructor(
    private readonly deps: {
      lessons: LearningLessonExecutionAuthorization
      content: Pick<LearningRepository, 'getStructure'>
      notes: Pick<LessonLearnerNoteRepository, 'listForLesson' | 'upsert'>
      /** O desenho como resposta (Explorador); sem a porta, ler e gravar o desenho dão 503. */
      drawings?: Pick<LessonLearnerDrawingRepository, 'findForLesson' | 'upsert'>
      clock: () => Date
    },
  ) {}

  /** Os registros do perfil na aula; a prévia da equipe e o adulto leem a lista vazia. */
  async list(request: NativeLearningExecutionRequest, lessonId: string) {
    const scope = await this.authorize(request, lessonId, 'read')
    const profileId = learnerProfileOf(scope)
    const notes = profileId ? await this.deps.notes.listForLesson(profileId, scope.lesson.id) : []
    scope.assertCurrent()
    return LessonLearnerNotesSchema.parse({ lessonId: scope.lesson.id, notes: notes.map(view) })
  }

  /** Grava (ou troca) um registro; a parte tem de ser da aula publicada. */
  async write(request: NativeLearningExecutionRequest, lessonId: string, input: unknown) {
    const parsed = LessonLearnerNoteInputSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('O registro da aula é inválido.')
    const command = parsed.data
    const scope = await this.authorize(request, lessonId, 'continue')
    const profileId = learnerProfileOf(scope)
    if (!profileId) throw new ForbiddenError('Só o perfil da criança guarda o que contou na aula.')
    if (command.sectionId) {
      const structure = await this.deps.content.getStructure(scope.lesson.id)
      if (!structure?.sections.some((section) => section.id === command.sectionId))
        throw new LessonNotFoundError('Seção não encontrada')
    }
    scope.assertCurrent()
    const note = await this.deps.notes.upsert({
      profileId,
      lessonId: scope.lesson.id,
      sectionId: command.sectionId,
      kind: command.kind,
      text: command.text,
      spoken: command.spoken,
      now: this.deps.clock(),
    })
    return LessonLearnerNoteSavedSchema.parse({ note: view(note) })
  }

  /** O desenho da reflexão do perfil na aula; a prévia da equipe e o adulto leem `null`. */
  async drawing(request: NativeLearningExecutionRequest, lessonId: string, kind: unknown) {
    const parsedKind = LessonLearnerDrawingKindSchema.safeParse(kind)
    if (!parsedKind.success) throw new ValidationError('O tipo do desenho é inválido.')
    const drawings = this.deps.drawings
    if (!drawings) throw new LessonLearnerNotesUnavailableError()
    const scope = await this.authorize(request, lessonId, 'read')
    const profileId = learnerProfileOf(scope)
    const found = profileId
      ? await drawings.findForLesson(profileId, scope.lesson.id, parsedKind.data)
      : null
    scope.assertCurrent()
    return LessonLearnerDrawingReadSchema.parse({
      lessonId: scope.lesson.id,
      drawing: found ? drawingView(found) : null,
    })
  }

  /**
   * Guarda (ou troca) o desenho que o BFF acabou de pôr no bucket. A chave tem de ser da pasta do
   * perfil DA SESSÃO, nesta aula: uma chave de outro perfil ou de outra aula é recusada. Devolve a
   * chave do desenho anterior para o BFF apagar o arquivo.
   */
  async saveDrawing(request: NativeLearningExecutionRequest, lessonId: string, input: unknown) {
    const parsed = LessonLearnerDrawingCommitSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('O desenho da aula é inválido.')
    const drawings = this.deps.drawings
    if (!drawings) throw new LessonLearnerNotesUnavailableError()
    const command = parsed.data
    const scope = await this.authorize(request, lessonId, 'continue')
    const profileId = learnerProfileOf(scope)
    if (!profileId) throw new ForbiddenError('Só o perfil da criança guarda o desenho da aula.')
    if (!isLessonLearnerDrawingKey(command.key, profileId, scope.lesson.id))
      throw new ValidationError('O desenho não é deste perfil nesta aula.')
    scope.assertCurrent()
    const saved = await drawings.upsert({
      profileId,
      lessonId: scope.lesson.id,
      kind: command.kind,
      objectKey: command.key,
      width: command.width,
      height: command.height,
      bytes: command.bytes,
      now: this.deps.clock(),
    })
    return LessonLearnerDrawingSavedSchema.parse({
      drawing: drawingView(saved.drawing),
      replacedKey: saved.replacedKey,
    })
  }

  private authorize(
    request: NativeLearningExecutionRequest,
    lessonId: string,
    action: 'read' | 'continue',
  ) {
    // O tablet da escola grava só depois da admissão do crachá; ele não tem esta tela.
    if (isSchoolLearningExecutionRequest(request))
      throw new ForbiddenError('O tablet da escola não guarda o que a criança contou na aula.')
    return this.deps.lessons.authorizeLesson(request, lessonId, action)
  }
}

/** O perfil da criança da sessão; `null` para o adulto e a prévia da equipe. */
function learnerProfileOf(scope: AuthorizedLearningLesson): string | null {
  if (scope.privileged || scope.context.kind !== 'learner_profile') return null
  return scope.context.scope.identity.profileId
}
