import { canonicalCreationSourceRefusal } from '../../domain/creations/canonical-creation-source'
import {
  type AuthorizedLessonCreationContext,
  LessonCreationAccessRequestSchema,
} from '../../domain/creations/lesson-creation-context'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CreationSourceModeReader } from '../../domain/ports/creation-source-mode.port'
import type { LessonCreationAccess } from '../../domain/ports/lesson-creation-access.port'
import type { SchoolOriginAdmissionReader } from '../../domain/ports/school-origin-admission.port'

/**
 * Virada, lote V5: a autorização dos rascunhos da aula no armazenamento canônico para todo sujeito
 * de uma sessão de conta (o perfil do Kids e o adulto; o crachá tem o caminho dele). Generaliza a
 * `SchoolOriginLessonCreationAccess` (C3b), que segue como está no transporte da escola:
 *
 * - perfil de origem institucional (conta criadora nula): a mesma regra do C3b, em qualquer modo da
 *   fonte. O contexto nunca admite (`requirePriorAdmission`) e a admissão é conferida antes;
 * - perfil da família (com conta criadora) e adulto: o contexto ganha a marca
 *   `requireCanonicalSource`, então leitor e gravador canônicos só atendem com a fonte global em
 *   `canonical` (conferido de novo sob a trava, na transação). Aqui a recusa vem adiantada, antes de
 *   qualquer trabalho: `legacy` é 409 `CREATION_REOPEN_REQUIRED` (o V1 serve) e `frozen` é 503
 *   `CREATION_SOURCE_MIGRATING`.
 */
export class CanonicalLessonCreationAccess implements LessonCreationAccess {
  constructor(
    private readonly deps: {
      inner: LessonCreationAccess
      admission: Pick<SchoolOriginAdmissionReader, 'assertAdmitted'>
      source: CreationSourceModeReader
    },
  ) {}

  async authorize(input: unknown): Promise<AuthorizedLessonCreationContext> {
    const request = LessonCreationAccessRequestSchema.parse(input),
      actor = request.actor
    if (actor.kind === 'school_student' || request.selection.lessonId === undefined)
      throw new LearningIdentityUnavailableError()
    const context = await this.deps.inner.authorize(request)
    const identity = context.identity
    if (
      identity.kind !== (actor.kind === 'learner_profile' ? 'learner_profile' : 'adult_account') ||
      (identity.kind === 'learner_profile' &&
        actor.kind === 'learner_profile' &&
        identity.profileId !== actor.actor.profileId) ||
      (identity.kind === 'adult_account' &&
        actor.kind === 'adult_account' &&
        identity.accountId !== actor.accountId)
    )
      throw new LearningIdentityUnavailableError()
    const creation = context.creationContext(context.selection.operation)
    if (identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null) {
      // O canário (C3b): a casa do perfil assumido da escola nunca admite.
      creation.requirePriorAdmission()
      await this.deps.admission.assertAdmitted(creation)
      context.assertCurrent()
      return context
    }
    creation.requireCanonicalSource()
    const refusal = canonicalCreationSourceRefusal(await this.deps.source.mode())
    if (refusal) throw refusal
    context.assertCurrent()
    return context
  }
}
