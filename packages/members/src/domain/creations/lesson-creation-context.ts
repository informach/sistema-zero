import { NativeLearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import { AccessDeniedError } from '../entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../learning/learning-identity.errors'
import { LearningLessonPublicationSchema } from '../learning/lesson-publication'
import type { LessonCreationSqlWindow } from '../ports/lesson-creation-access.port'
import type { LearningCreationContext } from './learning-creation-context'
import { OwnParentLessonActorSchema } from './own-parent-lesson-creation-origin'

export const LessonCreationSelectionSchema = z
  .strictObject({
    operation: z.enum([
      'reserve',
      'read_own',
      'export_own',
      'remove_own',
      'inspect_accepted',
      'confirm_accepted',
    ]),
    tool: z.enum(['lesson-studio', 'lesson-pinta', 'lesson-molda']),
    blockId: z.uuid(),
    lessonId: z.uuid().optional(),
  })
  .readonly()
export const LessonCreationAccessRequestSchema = z
  .strictObject({
    purpose: z.literal('lesson_creation_access_v1'),
    actor: z.union([NativeLearningDeliveryActorSchema, OwnParentLessonActorSchema]),
    selection: LessonCreationSelectionSchema,
  })
  .superRefine((request, ctx) => {
    if (request.actor.kind === 'school_student' && request.selection.lessonId === undefined)
      ctx.addIssue({ code: 'custom', message: 'O rascunho escolar exige a aula de origem.' })
  })
  .readonly()
export type LessonCreationAccessRequest = z.infer<typeof LessonCreationAccessRequestSchema>
export type LessonCreationSelection = LessonCreationAccessRequest['selection']

export const LessonCreationCurriculumSchema = z
  .strictObject({
    courseId: z.uuid(),
    courseVersion: z.number().int().nonnegative(),
    lessonId: z.uuid(),
    blockId: z.uuid(),
    blockRevision: z.string().min(1),
    publication: LearningLessonPublicationSchema,
  })
  .superRefine((value, ctx) => {
    if (
      value.publication.courseId !== value.courseId ||
      !value.publication.blocks.some(
        (block) => block.id === value.blockId && block.revision === value.blockRevision,
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Publicação divergente do contexto do rascunho.' })
  })
  .readonly()
export type LessonCreationCurriculum = z.infer<typeof LessonCreationCurriculumSchema>

/** Capacidade privada de uma operação; não é recibo de arquivo, licença FREE ou prova de obra existente. */
export class AuthorizedLessonCreationContext {
  #creation: LearningCreationContext
  #request: LessonCreationAccessRequest
  #curriculum: LessonCreationCurriculum | null
  #curriculumCurrent: (() => number) | null
  #clock: () => Date
  #last: number
  #deadline: number
  #closed = false
  private constructor(input: {
    creation: LearningCreationContext
    request: LessonCreationAccessRequest
    curriculum: { snapshot: LessonCreationCurriculum; assertCurrent(): number } | null
    started: number
    clock: () => Date
  }) {
    this.#creation = input.creation
    this.#request = LessonCreationAccessRequestSchema.parse(input.request)
    this.#curriculum = input.curriculum
      ? LessonCreationCurriculumSchema.parse(input.curriculum.snapshot)
      : null
    this.#curriculumCurrent = input.curriculum?.assertCurrent ?? null
    this.#clock = input.clock
    this.#last = input.started
    this.#deadline = Math.min(
      input.started + 2000,
      Date.parse(input.request.actor.sessionExpiresAt),
      Date.parse(input.creation.validUntil),
    )
    const needsCurriculum =
      this.selection.operation === 'reserve' ||
      (this.selection.operation === 'confirm_accepted' && this.selection.tool === 'lesson-pinta')
    if (needsCurriculum !== (this.#curriculum !== null))
      throw new LearningIdentityUnavailableError()
    if (
      this.#curriculum &&
      (this.#curriculum.blockId !== this.selection.blockId ||
        (this.selection.lessonId !== undefined &&
          this.#curriculum.lessonId !== this.selection.lessonId))
    )
      throw new LearningIdentityUnavailableError()
    this.#creation.restrictUntil(new Date(this.#deadline).toISOString())
    this.assertCurrent()
  }
  static capture(input: ConstructorParametersForLessonContext) {
    return new AuthorizedLessonCreationContext(input)
  }
  assertCurrent = () => {
    try {
      this.#creation.assertCurrent()
      this.#curriculumCurrent?.()
      const at = this.#clock().getTime()
      if (this.#closed || !Number.isFinite(at) || at < this.#last || at >= this.#deadline)
        throw new LearningIdentityUnavailableError()
      this.#last = at
      return at
    } catch (error) {
      this.#closed = true
      throw error
    }
  }
  get selection() {
    return this.#request.selection
  }
  get identity() {
    return this.#creation.identity
  }
  get generationCreatedAt() {
    return this.#creation.authCreatedAtUTC6
  }
  get sourceFrameSha256() {
    return this.#creation.sourceFrameSha256
  }
  get financialOrigin() {
    return this.#creation.financialOrigin
  }
  get currentRole() {
    return this.#creation.currentRole
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }
  get curriculum() {
    this.assertCurrent()
    return structuredClone(this.#curriculum)
  }
  /** Persistence must still check generation, namespace/binding, source mode, row owner and accepted intent. */
  creationContext(operation: LessonCreationSelection['operation']) {
    this.assertCurrent()
    if (operation !== this.selection.operation)
      throw new AccessDeniedError('A consulta não autoriza esta operação do rascunho da aula.')
    return this.#creation
  }
  /** O budget do caller não renova a fonte; todo await mantém o checkpoint original. */
  sqlWindow(beforeSql: () => Promise<void>): LessonCreationSqlWindow {
    this.assertCurrent()
    return Object.freeze({
      validUntil: this.validUntil,
      assertCurrent: this.assertCurrent,
      beforeSql: async () => {
        this.assertCurrent()
        await beforeSql()
        this.assertCurrent()
      },
    })
  }
}

interface ConstructorParametersForLessonContext {
  creation: LearningCreationContext
  request: LessonCreationAccessRequest
  curriculum: { snapshot: LessonCreationCurriculum; assertCurrent(): number } | null
  started: number
  clock: () => Date
}
