import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  LESSON_INVESTIGATIONS_PER_PROFILE_MAX,
  LESSON_INVESTIGATIONS_RECENT_LIMIT,
  type LessonInvestigation,
  LessonInvestigationInputSchema,
  LessonInvestigationSavedSchema,
  LessonInvestigationsSchema,
  RecentLessonInvestigationsSchema,
} from '@sistemazero/core/learning/lesson-learner-investigations'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import { LessonInvestigationTakenError } from '../../domain/learning/lesson-learner-note.errors'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type {
  LessonInvestigationRepository,
  StoredLessonInvestigation,
} from '../../domain/ports/lesson-learner-investigation-repository.port'
import {
  isSchoolLearningExecutionRequest,
  type LearningLessonExecutionAuthorization,
  type NativeLearningExecutionRequest,
} from './learning-execution-request'
import type { AuthorizedLearningLesson } from './learning-lesson-authorization'

/** O perfil da criança da sessão (sem aula) e a janela da identidade até o efeito. */
export type InvestigationLearner = (
  request: NativeLearningExecutionRequest,
) => Promise<{ profileId: string | null; assertCurrent(): unknown }>

const title = (value: string) => value.trim().slice(0, 300)

function view(investigation: StoredLessonInvestigation): LessonInvestigation {
  return {
    id: investigation.id,
    lessonId: investigation.lessonId,
    sectionId: investigation.sectionId,
    caso: investigation.caso,
    esperava: investigation.esperava,
    hipotese: investigation.hipotese,
    rotulo: investigation.rotulo,
    mudanca: investigation.mudanca,
    resultado: investigation.resultado,
    estado: investigation.estado,
    spoken: investigation.spoken,
    createdAt: investigation.createdAt.toISOString(),
    updatedAt: investigation.updatedAt.toISOString(),
  }
}

/**
 * O perfil da criança pela identidade da sessão de conta (o tablet da escola já foi recusado): o
 * adulto e a prévia da equipe não têm diário (`null`).
 */
export function sessionInvestigationLearner(clock: () => Date): InvestigationLearner {
  return async (request) => {
    if (isSchoolLearningExecutionRequest(request))
      throw new ForbiddenError('O tablet da escola não guarda o diário de testes.')
    const window = captureLearningStorageWindow(await request.storage.resolve(), clock)
    return {
      profileId:
        window.context.kind === 'learner_profile' ? window.context.scope.identity.profileId : null,
      assertCurrent: window.assertCurrent,
    }
  }
}

/**
 * O diário de testes do Inventor na conta (proposta visual de 11/12/2026, pranchas P5 a P7 e P13):
 * cada teste da investigação da aula, gravado pelo id que a tela criou. A aula passa pela mesma
 * autorização do player e dos registros da aula (matrícula, público, perfil e trava); o dono é
 * sempre o perfil da sessão. Só o perfil da criança em casa grava: o adulto, a prévia da equipe e o
 * tablet da escola não têm onde guardar. A parte que não está mais na aula publicada vira `null`
 * (a subida do aparelho pode citar uma parte que saiu), e a data de início vem do aparelho, nunca
 * no futuro.
 */
export class LessonInvestigationsService {
  private readonly learner: InvestigationLearner

  constructor(
    private readonly deps: {
      lessons: LearningLessonExecutionAuthorization
      content: Pick<LearningRepository, 'getStructure'>
      investigations: LessonInvestigationRepository
      clock: () => Date
      /** Quem é a criança da sessão na leitura do perfil todo; o padrão lê a identidade da sessão. */
      learner?: InvestigationLearner
    },
  ) {
    this.learner = deps.learner ?? sessionInvestigationLearner(deps.clock)
  }

  /** Os testes do perfil na aula; a prévia da equipe e o adulto leem a lista vazia. */
  async list(request: NativeLearningExecutionRequest, lessonId: string) {
    const scope = await this.authorize(request, lessonId, 'read')
    const profileId = learnerProfileOf(scope)
    const rows = profileId
      ? await this.deps.investigations.listForLesson(profileId, scope.lesson.id)
      : []
    scope.assertCurrent()
    return LessonInvestigationsSchema.parse({
      lessonId: scope.lesson.id,
      investigations: rows.slice(0, LESSON_INVESTIGATIONS_PER_PROFILE_MAX).map(view),
    })
  }

  /** Grava (ou troca) o teste `investigationId` do perfil na aula. */
  async write(
    request: NativeLearningExecutionRequest,
    lessonId: string,
    investigationId: string,
    input: unknown,
  ) {
    const id = IdentityUuidSchema.safeParse(investigationId)
    const parsed = LessonInvestigationInputSchema.safeParse(input)
    if (!id.success || !parsed.success) throw new ValidationError('O teste do diário é inválido.')
    const command = parsed.data
    const scope = await this.authorize(request, lessonId, 'continue')
    const profileId = learnerProfileOf(scope)
    if (!profileId) throw new ForbiddenError('Só o perfil da criança guarda o diário de testes.')
    let sectionId = command.sectionId
    if (sectionId) {
      const structure = await this.deps.content.getStructure(scope.lesson.id)
      if (!structure?.sections.some((section) => section.id === sectionId)) sectionId = null
    }
    const now = this.deps.clock()
    const started = command.createdAt ? new Date(command.createdAt) : now
    const createdAt = started.getTime() > now.getTime() ? now : started
    scope.assertCurrent()
    const saved = await this.deps.investigations.upsert(profileId, scope.lesson.id, id.data, {
      sectionId,
      caso: command.caso,
      esperava: command.esperava,
      hipotese: command.hipotese,
      rotulo: command.rotulo,
      mudanca: command.mudanca,
      resultado: command.resultado,
      estado: command.estado,
      spoken: command.spoken,
      createdAt,
      now,
      maxPerProfile: LESSON_INVESTIGATIONS_PER_PROFILE_MAX,
    })
    if (!saved) throw new LessonInvestigationTakenError()
    return LessonInvestigationSavedSchema.parse({ investigation: view(saved) })
  }

  /** Os testes recentes do perfil todo (Início e Meu espaço) e os números do diário. */
  async recent(request: NativeLearningExecutionRequest) {
    const learner = await this.learner(request)
    const [rows, totals] = learner.profileId
      ? await Promise.all([
          this.deps.investigations.recentForProfile(
            learner.profileId,
            LESSON_INVESTIGATIONS_RECENT_LIMIT,
          ),
          this.deps.investigations.totals(learner.profileId),
        ])
      : [[], { testes: 0, confirmadas: 0 }]
    learner.assertCurrent()
    return RecentLessonInvestigationsSchema.parse({
      investigations: rows.slice(0, LESSON_INVESTIGATIONS_RECENT_LIMIT).map((row) => ({
        ...view(row),
        lessonTitle: title(row.lessonTitle),
        courseSlug: row.courseSlug?.trim() || null,
      })),
      totals,
    })
  }

  private authorize(
    request: NativeLearningExecutionRequest,
    lessonId: string,
    action: 'read' | 'continue',
  ) {
    // O tablet da escola grava só depois da admissão do crachá; ele não tem esta tela.
    if (isSchoolLearningExecutionRequest(request))
      throw new ForbiddenError('O tablet da escola não guarda o diário de testes.')
    return this.deps.lessons.authorizeLesson(request, lessonId, action)
  }
}

/** O perfil da criança da sessão; `null` para o adulto e a prévia da equipe. */
function learnerProfileOf(scope: AuthorizedLearningLesson): string | null {
  if (scope.privileged || scope.context.kind !== 'learner_profile') return null
  return scope.context.scope.identity.profileId
}
