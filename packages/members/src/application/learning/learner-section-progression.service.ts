import { ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  hasSectionProgression,
  isFinalProjectSection,
  type PlatformAction,
  sectionCompletionIssues,
} from '@sistemazero/core/learning'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../../domain/course/course'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../domain/course/lesson-block'
import { LearningConflictError, SectionLockedError } from '../../domain/learning/learning.errors'
import {
  checkAvatarCustomization,
  checkPaletteCustomization,
  checkRoomCustomization,
} from '../../domain/learning/platform-action-checks'
import { PlatformActionRequestSchema } from '../../domain/learning/platform-action-evidence'
import {
  accessibleSectionBlockIds,
  calculateSectionProgress,
  type SectionSettle,
  sectionProgressRevision,
} from '../../domain/learning/section-progress-calculation'
import type { LearningAppearanceReader } from '../../domain/ports/learning-appearance-reader.port'
import type { LearningPlatformActionRepository } from '../../domain/ports/learning-platform-action-repository.port'
import type { LearningPreferencesRepository } from '../../domain/ports/learning-preferences-repository.port'
import type {
  LearningSectionFacts,
  LearningSectionFactsReader,
} from '../../domain/ports/learning-section-facts-reader.port'
import type { LearningSectionProgressRepository } from '../../domain/ports/learning-section-progress-repository.port'

interface Dependencies {
  facts: LearningSectionFactsReader
  sections: LearningSectionProgressRepository
  actions: LearningPlatformActionRepository
  appearance: LearningAppearanceReader
  preferences: LearningPreferencesRepository
  clock: () => Date
}
interface ReadOptions {
  settle?: SectionSettle
  signal?: AbortSignal
}
export interface CheckLearnerPlatformAction {
  id: string
  sectionId: string
  revision: string
}

/** Native learner orchestration. Caller supplies server-authorized content and one concrete Auth window. */
export class LearnerSectionProgressionService {
  constructor(private readonly deps: Dependencies) {}

  private revisions(lesson: LessonWithContent) {
    return lesson.blocks.map((block) => {
      if (!block.contentRevision) throw new LearningConflictError()
      return { id: block.id, revision: block.contentRevision }
    })
  }

  private async settle(
    context: LearningStorageContext,
    lesson: LessonWithContent,
    facts: LearningSectionFacts,
    options: ReadOptions,
  ) {
    if (hasComingSoonBlock(lesson.blocks) || !hasSectionProgression(facts.structure.sections))
      return undefined
    const { view, newlyComplete } = calculateSectionProgress({
      ...facts,
      lesson,
      settle: options.settle,
      now: this.deps.clock(),
    })
    options.signal?.throwIfAborted()
    if (!facts.structure.legacyLayout && newlyComplete.length)
      await this.deps.sections.save(
        context,
        {
          lessonId: lesson.id,
          structureRevision: facts.structure.revision,
          records: newlyComplete,
          blockRevisions: this.revisions(lesson),
        },
        facts.publication,
      )
    return view
  }

  private async readCaptured(
    context: LearningStorageContext,
    lesson: LessonWithContent,
    options: ReadOptions,
  ) {
    return (await this.inspectCaptured(context, lesson, options)).sectionProgress
  }

  private async inspectCaptured(
    context: LearningStorageContext,
    lesson: LessonWithContent,
    options: ReadOptions,
  ) {
    const operation = () => this.deps.facts.read(context, lesson)
    const facts = await (options.signal ? awaitWithSignal(operation, options.signal) : operation())
    return { facts, sectionProgress: await this.settle(context, lesson, facts, options) }
  }

  /** Internal facts for the authorized learner pipeline; not an HTTP response or reporting authority. */
  async inspect(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    options: ReadOptions = {},
  ) {
    return this.inspectCaptured(
      LearningStorageContextSchema.parse(input),
      structuredClone(lessonInput),
      options,
    )
  }

  async assertSection(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    sectionInput: string,
    options: ReadOptions = {},
  ) {
    const context = LearningStorageContextSchema.parse(input),
      lesson = structuredClone(lessonInput),
      sectionId = IdentityUuidSchema.parse(sectionInput)
    const inspection = await this.inspectCaptured(context, lesson, options)
    this.assertInspectedSection(inspection, sectionId)
    return inspection
  }

  /** Reconciliação sem fechar seções, entregar trabalhos ou regravar progresso. */
  async assertSectionReadOnly(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    sectionInput: string,
  ) {
    const sectionId = IdentityUuidSchema.parse(sectionInput)
    const inspection = await this.inspectReadOnly(
      LearningStorageContextSchema.parse(input),
      structuredClone(lessonInput),
    )
    this.assertInspectedSection(inspection, sectionId)
    return inspection
  }

  private assertInspectedSection(
    inspection: Awaited<ReturnType<LearnerSectionProgressionService['inspectCaptured']>>,
    sectionId: string,
  ) {
    if (!inspection.facts.structure.sections.some((section) => section.id === sectionId))
      throw new LessonNotFoundError('Seção não encontrada')
    if (
      inspection.sectionProgress?.sections.find((section) => section.id === sectionId)?.status ===
      'locked'
    )
      throw new SectionLockedError()
  }

  async assertBlock(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    blockInput: string,
    submission = false,
    options: ReadOptions = {},
  ) {
    const context = LearningStorageContextSchema.parse(input),
      lesson = structuredClone(lessonInput),
      blockId = IdentityUuidSchema.parse(blockInput)
    // Bloco fora das partes abertas (inclusive inexistente) é 423: a seção barra antes de dizer
    // se o bloco existe, mesmo contrato público do legado.
    const inspection = await this.inspectCaptured(context, lesson, options)
    this.assertInspectedBlock(inspection, blockId, submission)
    return inspection
  }

  /** Autosave admission reads the same eligibility without settling or saving progress. */
  async assertBlockReadOnly(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    blockInput: string,
    submission = false,
    options: Pick<ReadOptions, 'signal'> = {},
  ) {
    const context = LearningStorageContextSchema.parse(input),
      lesson = structuredClone(lessonInput),
      blockId = IdentityUuidSchema.parse(blockInput)
    const inspection = await this.inspectReadOnly(context, lesson, options)
    this.assertInspectedBlock(inspection, blockId, submission)
    return inspection
  }

  private async inspectReadOnly(
    context: LearningStorageContext,
    lesson: LessonWithContent,
    options: Pick<ReadOptions, 'signal'> = {},
  ) {
    const read = () => this.deps.facts.read(context, lesson)
    const facts = await (options.signal ? awaitWithSignal(read, options.signal) : read())
    const sectionProgress =
      hasComingSoonBlock(lesson.blocks) || !hasSectionProgression(facts.structure.sections)
        ? undefined
        : calculateSectionProgress({ ...facts, lesson, now: this.deps.clock() }).view
    return { facts, sectionProgress }
  }

  /**
   * Regra da ENTREGA sobre a inspeção já capturada por `assertBlock`: só a parte final do
   * projeto, aberta, recebe o envio (423 fora dela). Fica separada para o chamador responder
   * antes o 404 do bloco de outro tipo, sem ler os fatos da aula duas vezes.
   */
  assertSubmissionBlock(
    inspection: Awaited<ReturnType<LearnerSectionProgressionService['inspectCaptured']>>,
    blockInput: string,
  ) {
    this.assertInspectedBlock(inspection, IdentityUuidSchema.parse(blockInput), true)
  }

  private assertInspectedBlock(
    inspection: Awaited<ReturnType<LearnerSectionProgressionService['inspectCaptured']>>,
    blockId: string,
    submission: boolean,
  ) {
    const { structure } = inspection.facts,
      state = inspection.sectionProgress
    if (!state) return inspection
    if (submission) {
      const section = structure.sections.find((item) => item.blockIds.includes(blockId))
      if (
        !section ||
        !isFinalProjectSection(structure.sections, section.id) ||
        state.sections.find((item) => item.id === section.id)?.status === 'locked'
      )
        throw new SectionLockedError()
    } else if (!accessibleSectionBlockIds(structure, state).has(blockId))
      throw new SectionLockedError()
  }

  async read(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    options: ReadOptions = {},
  ) {
    const context = LearningStorageContextSchema.parse(input),
      lesson = structuredClone(lessonInput)
    return this.readCaptured(context, lesson, options)
  }

  private async verify(context: LearningStorageContext, action: PlatformAction) {
    if (action === 'customize-avatar') {
      const userId =
        context.kind === 'adult_account' ? context.accountId : context.scope.identity.profileId
      return checkAvatarCustomization(await this.deps.appearance.avatar(context), userId)
    }
    if (action === 'customize-room') {
      const { state, inventory } = await this.deps.appearance.room(context)
      return checkRoomCustomization(state, inventory)
    }
    return checkPaletteCustomization(await this.deps.preferences.getPalette(context))
  }

  async checkAction(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    commandInput: CheckLearnerPlatformAction,
    options: ReadOptions = {},
  ) {
    const context = LearningStorageContextSchema.parse(input),
      lesson = structuredClone(lessonInput)
    options.signal?.throwIfAborted()
    const request = PlatformActionRequestSchema.parse({
      id: commandInput.id,
      lessonId: lesson.id,
      sectionId: commandInput.sectionId,
      structureRevision: commandInput.revision,
    })
    const replay = await this.deps.actions.find(context, request)
    if (replay)
      return {
        ...replay.result,
        sectionProgress: await this.readCaptured(context, lesson, options),
      }
    const facts = await this.deps.facts.read(context, lesson)
    if (facts.structure.revision !== request.structureRevision) throw new LearningConflictError()
    const section = facts.structure.sections.find((item) => item.id === request.sectionId),
      action = section?.completion?.platformAction
    // Mesmo contrato público do legado: parte inexistente é 404, parte sem ação é 400.
    if (!section) throw new LessonNotFoundError('Seção não encontrada')
    if (!action) throw new ValidationError('Esta seção não possui uma ação da plataforma.')
    if (sectionCompletionIssues([section], lesson.blocks).length)
      throw new ValidationError('Os critérios desta seção precisam ser ajustados pelo professor.')
    const view = await this.settle(context, lesson, facts, options)
    const current = view?.sections.find((item) => item.id === request.sectionId)
    if (!current) throw new LessonNotFoundError('Seção não encontrada')
    if (current.status === 'locked') throw new SectionLockedError()
    const result = await this.verify(context, action)
    options.signal?.throwIfAborted()
    const receipt = await this.deps.actions.save(
      context,
      {
        ...request,
        sectionRevision: sectionProgressRevision(section, lesson),
        blockRevisions: this.revisions(lesson),
        result,
      },
      facts.publication,
    )
    return { ...receipt.result, sectionProgress: await this.readCaptured(context, lesson, options) }
  }
}
