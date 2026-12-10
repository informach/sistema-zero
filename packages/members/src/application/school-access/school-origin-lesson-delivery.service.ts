import type {
  PintaLessonDeliveryInput,
  SchoolLessonGalleryDeliveryInput,
} from '@sistemazero/core/learning'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import {
  SchoolOriginCreationSourceRequiredError,
  SchoolOriginProfileNotAdmittedError,
} from '../../domain/creations/creation.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { isSchoolOriginLearningStorageContext } from '../../domain/learning/school-origin-learning-storage-context'
import type { SchoolOriginAdmissionReader } from '../../domain/ports/school-origin-admission.port'
import type { NativeLearningExecutionRequest } from '../learning/learning-execution-request'
import {
  type CanonicalPintaDeliveryDeps,
  type CanonicalPintaDeliveryPrincipal,
  CanonicalPintaLessonDelivery,
  type SchoolPintaDeliveryPlan,
} from './school-lesson-delivery.service'
import {
  type CanonicalGalleryDeliveryPrincipal,
  CanonicalGalleryLessonDelivery,
  type SchoolGalleryDeliveryPlan,
} from './school-lesson-gallery-delivery.service'
import type { SchoolOriginLessonCreationsService } from './school-origin-lesson-creations.service'

/** The lesson block that the profile session at home delivers. The browser never chooses it. */
export const SchoolOriginLessonDeliveryTargetSchema = z
  .strictObject({
    actor: LearningDeliveryActorSchema.refine(
      (actor) => actor.kind === 'learner_profile',
      'Somente a sessão do perfil.',
    ),
    lessonId: z.uuid(),
    blockId: z.uuid(),
  })
  .readonly()
export type SchoolOriginLessonDeliveryTarget = z.infer<
  typeof SchoolOriginLessonDeliveryTargetSchema
>

/**
 * Revisão do C3b (Sistema Zero Escola): em casa, o perfil que a família assumiu da escola entrega o
 * desenho do bloco do Pinta da aula, pelo padrão do C2b aplicado à sessão do perfil.
 *
 * - A fonte é só o objeto canônico confirmado da aula do mesmo bloco (os rascunhos do C3b,
 *   `SchoolOriginLessonCreationsService.download`, a chave rederivada), nunca a nuvem V1.
 * - Ordem: autorização sem gravar (a aula, a licença, a trava e a parte final), o objeto canônico,
 *   a admissão que já existe (nunca admite: sem ela, `CREATION_PROFILE_NOT_ADMITTED`), a reserva da
 *   cópia e o gravador canônico (`LearningExecutionService.submit`). No SQL,
 *   `assertLearningSubmissionSource` escolhe o objeto canônico pelo contexto desta sessão
 *   (`isSchoolOriginLearningStorageContext`).
 * - Só a sessão do perfil de origem institucional: o perfil criado pela família recusa com
 *   `CREATION_PROFILE_NOT_SCHOOL_ORIGIN` e segue na entrega V1 de sempre.
 */
export class SchoolOriginLessonDeliveryService {
  private readonly delivery: CanonicalPintaLessonDelivery
  private readonly gallery: CanonicalGalleryLessonDelivery
  constructor(
    private readonly deps: CanonicalPintaDeliveryDeps & {
      admission: Pick<SchoolOriginAdmissionReader, 'admitted'>
      drafts: Pick<SchoolOriginLessonCreationsService, 'download'>
      /** The canonical writer's request for the profile session; each effect resolves Auth again. */
      resolveRequest: (actor: LearningDeliveryActor) => Promise<NativeLearningExecutionRequest>
    },
  ) {
    this.delivery = new CanonicalPintaLessonDelivery(deps)
    this.gallery = new CanonicalGalleryLessonDelivery(deps)
  }

  /**
   * D3: em casa, o perfil que veio da escola escolhe entre os trabalhos DESTA aula (os rascunhos do
   * C3b dos editores da ferramenta da galeria). A mesma régua do Pinta: só a origem da escola, já
   * admitida, nunca admite.
   */
  private galleryPrincipal(
    target: SchoolOriginLessonDeliveryTarget,
  ): CanonicalGalleryDeliveryPrincipal {
    const pinta = this.principal(target),
      actor = target.actor
    if (actor.kind !== 'learner_profile') throw new LearningIdentityUnavailableError()
    return {
      profileId: pinta.profileId,
      request: pinta.request,
      ...(pinta.assertScope ? { assertScope: pinta.assertScope } : {}),
      admit: pinta.admit,
      download: (tool, lessonId, blockId) =>
        this.deps.drafts.download({ actor, tool, blockId, lessonId }),
    }
  }

  prepareGallery(
    targetInput: SchoolOriginLessonDeliveryTarget,
    commandInput: SchoolLessonGalleryDeliveryInput,
    options: { signal?: AbortSignal; copyGeneration?: string } = {},
  ): Promise<SchoolGalleryDeliveryPlan> {
    const target = SchoolOriginLessonDeliveryTargetSchema.parse(targetInput)
    return this.gallery.prepareGallery(this.galleryPrincipal(target), target, commandInput, options)
  }

  /** Private transport only: the BFF has copied this generation and checked the copied bytes. */
  commitGallery(
    targetInput: SchoolOriginLessonDeliveryTarget,
    commandInput: SchoolLessonGalleryDeliveryInput,
    verified: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ) {
    const target = SchoolOriginLessonDeliveryTargetSchema.parse(targetInput)
    return this.gallery.commitGallery(
      this.galleryPrincipal(target),
      target,
      commandInput,
      verified,
      options,
    )
  }

  private principal(target: SchoolOriginLessonDeliveryTarget): CanonicalPintaDeliveryPrincipal {
    const actor = target.actor
    if (actor.kind !== 'learner_profile') throw new LearningIdentityUnavailableError()
    const profileId = actor.actor.profileId
    return {
      profileId,
      request: () => this.deps.resolveRequest(actor),
      assertScope: (scope) => {
        // Quem entrega é a sessão do próprio perfil de origem da escola; o da família segue no V1.
        if (!isSchoolOriginLearningStorageContext(scope.context))
          throw new SchoolOriginCreationSourceRequiredError()
        if (scope.context.scope.identity.profileId !== profileId)
          throw new LearningIdentityUnavailableError()
      },
      download: (lessonId, blockId) =>
        this.deps.drafts.download({ actor, tool: 'lesson-pinta', blockId, lessonId }),
      // A casa nunca admite: a admissão (C3 ou crachá) tem de existir antes da reserva da cópia.
      admit: async (_request, scope) => {
        if (
          !isSchoolOriginLearningStorageContext(scope.context) ||
          !(await this.deps.admission.admitted(scope.context))
        )
          throw new SchoolOriginProfileNotAdmittedError()
      },
    }
  }

  preparePinta(
    targetInput: SchoolOriginLessonDeliveryTarget,
    commandInput: PintaLessonDeliveryInput,
    options: { signal?: AbortSignal; copyGeneration?: string } = {},
  ): Promise<SchoolPintaDeliveryPlan> {
    const target = SchoolOriginLessonDeliveryTargetSchema.parse(targetInput)
    return this.delivery.preparePinta(this.principal(target), target, commandInput, options)
  }

  /** Private transport only: the BFF has copied this exact generation from the derived source. */
  commitPinta(
    targetInput: SchoolOriginLessonDeliveryTarget,
    commandInput: PintaLessonDeliveryInput,
    location: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ) {
    const target = SchoolOriginLessonDeliveryTargetSchema.parse(targetInput)
    return this.delivery.commitPinta(
      this.principal(target),
      target,
      commandInput,
      location,
      options,
    )
  }
}
