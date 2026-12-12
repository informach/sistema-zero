import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import {
  type LessonCreationAccessRequest,
  LessonCreationAccessRequestSchema,
  type LessonCreationSelection,
} from '../../domain/creations/lesson-creation-context'
import {
  projectLessonCreationDownload,
  projectLessonCreationRead,
  type SchoolLessonCreationRead,
} from '../school-access/school-lesson-creations.service'
import type { NativeLessonCreationsService } from './native-lesson-creations.service'

/**
 * O rascunho da aula que a sessão de conta endereça (o perfil do Kids ou o adulto; as claims que o
 * BFF conferiu, revalidadas no Auth). O navegador nunca escolhe o sujeito.
 */
export const CanonicalLessonCreationTargetSchema = z
  .strictObject({
    actor: LearningDeliveryActorSchema,
    tool: z.enum(['lesson-studio', 'lesson-pinta', 'lesson-molda', 'lesson-pensa']),
    blockId: z.uuid(),
    lessonId: z.uuid(),
  })
  .readonly()
export type CanonicalLessonCreationTarget = z.infer<typeof CanonicalLessonCreationTargetSchema>

/**
 * Virada, lote V5: os rascunhos da aula no armazenamento canônico para todo sujeito, pelo mesmo
 * escritor do crachá e da casa da escola (`NativeLessonCreationsService` sobre o repositório
 * canônico da aula). A autorização é a `CanonicalLessonCreationAccess`: o perfil da escola segue a
 * regra do C3b; a família e o adulto só com a fonte em `canonical`. As mesmas projeções do C1/C3b.
 * Nunca admite.
 */
export class CanonicalLessonCreationsService {
  constructor(
    private readonly deps: {
      creations: Pick<
        NativeLessonCreationsService,
        'get' | 'download' | 'reserve' | 'intent' | 'confirm' | 'remove'
      >
    },
  ) {}

  private request(
    input: CanonicalLessonCreationTarget,
    operation: LessonCreationSelection['operation'],
  ): LessonCreationAccessRequest {
    const target = CanonicalLessonCreationTargetSchema.parse(input)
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
  async read(target: CanonicalLessonCreationTarget): Promise<SchoolLessonCreationRead> {
    return projectLessonCreationRead(
      await this.deps.creations.get(this.request(target, 'read_own')),
    )
  }

  /** A revisão confirmada e a fonte privada de onde o BFF deriva o único endereço que assina. */
  async download(target: CanonicalLessonCreationTarget) {
    return projectLessonCreationDownload(
      await this.deps.creations.download(this.request(target, 'export_own')),
    )
  }

  async reserve(target: CanonicalLessonCreationTarget, request: unknown) {
    const result = await this.deps.creations.reserve(this.request(target, 'reserve'), request)
    return result.result
  }

  async intent(target: CanonicalLessonCreationTarget, operationId: string) {
    const result = await this.deps.creations.intent(this.request(target, 'inspect_accepted'), {
      operationId: z.uuid().parse(operationId),
    })
    return result.result
  }

  /** A prova saiu da intenção imutável; a confirmação resolve uma fonte nova. */
  async confirm(target: CanonicalLessonCreationTarget, proof: unknown) {
    const result = await this.deps.creations.confirm(
      this.request(target, 'confirm_accepted'),
      proof,
    )
    const { result: commit, intent } = result.result
    return { result: commit, intent }
  }

  async remove(
    target: CanonicalLessonCreationTarget,
    input: { baseRevision: number; maxFormatVersion: number },
  ) {
    const result = await this.deps.creations.remove(this.request(target, 'remove_own'), input)
    return { result: result.result.result }
  }
}
