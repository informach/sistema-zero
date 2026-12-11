import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import {
  type LessonCreationAccessRequest,
  LessonCreationAccessRequestSchema,
  type LessonCreationSelection,
} from '../../domain/creations/lesson-creation-context'
import type { NativeLessonCreationsService } from '../creations/native-lesson-creations.service'
import {
  projectLessonCreationDownload,
  projectLessonCreationRead,
  type SchoolLessonCreationRead,
} from './school-lesson-creations.service'

/**
 * The lesson draft that the child's profile session addresses at home. Only the Kids profile
 * session (claims checked by the BFF, revalidated in Auth); the browser never chooses the subject.
 */
export const SchoolOriginLessonCreationTargetSchema = z
  .strictObject({
    actor: LearningDeliveryActorSchema.refine(
      (actor) => actor.kind === 'learner_profile',
      'Somente a sessão do perfil.',
    ),
    tool: z.enum(['lesson-studio', 'lesson-pinta', 'lesson-molda', 'lesson-pensa']),
    blockId: z.uuid(),
    lessonId: z.uuid(),
  })
  .readonly()
export type SchoolOriginLessonCreationTarget = z.infer<
  typeof SchoolOriginLessonCreationTargetSchema
>

/**
 * C3b (Sistema Zero Escola): os rascunhos da aula em casa do perfil que a família assumiu da escola,
 * pelo mesmo escritor canônico do tablet (C1). São os mesmos objetos: o tablet e a casa leem e
 * gravam o mesmo item (perfil, ferramenta e bloco), na mesma geração, sem cópia.
 *
 * - A autorização vem do `SchoolOriginLessonCreationAccess` (só a origem institucional, já
 *   admitida; a fonte atual do Auth em cada operação).
 * - Nunca admite: o perfil foi admitido no resgate (C3) ou pelo crachá. Sem admissão, recusa.
 * - A conta da família nunca entra nos fatos: o dono é o perfil, com a conta criadora nula.
 */
export class SchoolOriginLessonCreationsService {
  constructor(
    private readonly deps: {
      creations: Pick<
        NativeLessonCreationsService,
        'get' | 'download' | 'reserve' | 'intent' | 'confirm' | 'remove'
      >
    },
  ) {}

  private request(
    input: SchoolOriginLessonCreationTarget,
    operation: LessonCreationSelection['operation'],
  ): LessonCreationAccessRequest {
    const target = SchoolOriginLessonCreationTargetSchema.parse(input)
    return LessonCreationAccessRequestSchema.parse({
      purpose: 'lesson_creation_access_v1',
      actor: target.actor,
      selection: {
        operation,
        tool: target.tool,
        blockId: target.blockId.toLowerCase(),
        lessonId: target.lessonId.toLowerCase(),
      },
    })
  }

  /** O resumo da revisão confirmada (`{item: null}` quando nada foi guardado). */
  async read(target: SchoolOriginLessonCreationTarget): Promise<SchoolLessonCreationRead> {
    return projectLessonCreationRead(
      await this.deps.creations.get(this.request(target, 'read_own')),
    )
  }

  /** A revisão confirmada e a fonte privada de onde o BFF deriva o único endereço que assina. */
  async download(target: SchoolOriginLessonCreationTarget) {
    return projectLessonCreationDownload(
      await this.deps.creations.download(this.request(target, 'export_own')),
    )
  }

  async reserve(target: SchoolOriginLessonCreationTarget, request: unknown) {
    const result = await this.deps.creations.reserve(this.request(target, 'reserve'), request)
    return result.result
  }

  async intent(target: SchoolOriginLessonCreationTarget, operationId: string) {
    const result = await this.deps.creations.intent(this.request(target, 'inspect_accepted'), {
      operationId: z.uuid().parse(operationId),
    })
    return result.result
  }

  /** A prova saiu da intenção imutável; a confirmação resolve uma fonte nova. */
  async confirm(target: SchoolOriginLessonCreationTarget, proof: unknown) {
    const result = await this.deps.creations.confirm(
      this.request(target, 'confirm_accepted'),
      proof,
    )
    const { result: commit, intent } = result.result
    return { result: commit, intent }
  }

  async remove(
    target: SchoolOriginLessonCreationTarget,
    input: { baseRevision: number; maxFormatVersion: number },
  ) {
    const result = await this.deps.creations.remove(this.request(target, 'remove_own'), input)
    return { result: result.result.result }
  }
}
