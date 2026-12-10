import { SchoolOriginCreationSourceRequiredError } from '../../domain/creations/creation.errors'
import {
  type AuthorizedLessonCreationContext,
  LessonCreationAccessRequestSchema,
} from '../../domain/creations/lesson-creation-context'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { LessonCreationAccess } from '../../domain/ports/lesson-creation-access.port'
import type { SchoolOriginAdmissionReader } from '../../domain/ports/school-origin-admission.port'

/**
 * C3b (Sistema Zero Escola): a autorização dos rascunhos da aula em casa para o perfil que a
 * família assumiu da escola. Envolve o `LessonCreationAccessService` de sempre (a fonte atual do
 * Auth para a sessão do perfil, a aula, o bloco e a parte) e, antes de devolver o contexto a
 * qualquer gravador ou leitor:
 *
 * - só aceita a sessão do perfil (`learner_profile`), nunca conta, responsável ou crachá;
 * - decide pela proveniência guardada que o Auth atesta: só o perfil de origem institucional
 *   (conta criadora nula) passa. O perfil criado pela família recusa com
 *   `CREATION_PROFILE_NOT_SCHOOL_ORIGIN` e segue no gravador V1 (um gravador por perfil);
 * - confere que o perfil já foi admitido no Members (C3), sem admitir nem materializar nada.
 */
export class SchoolOriginLessonCreationAccess implements LessonCreationAccess {
  constructor(
    private readonly deps: {
      inner: LessonCreationAccess
      admission: Pick<SchoolOriginAdmissionReader, 'assertAdmitted'>
    },
  ) {}

  async authorize(input: unknown): Promise<AuthorizedLessonCreationContext> {
    const request = LessonCreationAccessRequestSchema.parse(input),
      actor = request.actor
    if (actor.kind !== 'learner_profile' || request.selection.lessonId === undefined)
      throw new LearningIdentityUnavailableError()
    const profileId = actor.actor.profileId
    const context = await this.deps.inner.authorize(request)
    const identity = context.identity
    if (identity.kind !== 'learner_profile' || identity.profileId !== profileId)
      throw new LearningIdentityUnavailableError()
    if (identity.creatorAccountSnapshotId !== null)
      throw new SchoolOriginCreationSourceRequiredError()
    const creation = context.creationContext(context.selection.operation)
    // Revisão do C3b: o gravador confere a admissão de novo na própria transação, sob as travas
    // dele, e nunca cria a âncora da geração por este caminho (casa nunca admite).
    creation.requirePriorAdmission()
    await this.deps.admission.assertAdmitted(creation)
    context.assertCurrent()
    return context
  }
}
