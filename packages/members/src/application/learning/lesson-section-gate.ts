import type { SectionProgressView } from '@sistemazero/core/learning'
import type { LessonWithContent } from '../../domain/course/course'
import {
  accessibleSectionBlockIds,
  type SectionSettle,
} from '../../domain/learning/section-progress-calculation'
import type { LearningOwner } from '../../domain/ports/learning-repository.port'
import type {
  CheckLearnerPlatformAction,
  LearnerSectionProgressionService,
} from './learner-section-progression.service'
import type { LearningStorageProvider } from './learning-storage-provider'
import type { SectionProgressionService } from './section-progression.service'

/**
 * Quem estuda na requisição: o sujeito vem SÓ do Auth (`storage`), nunca de um id do navegador,
 * da conta pagadora ou do curso atual. `preview` = conta própria da equipe (papel conferido pelo
 * gateway, sem suporte): as partes não trancam, como na prévia de sempre; o sujeito continua o
 * da própria equipe.
 */
export interface LearnerGateSubject {
  storage: LearningStorageProvider
  preview: boolean
}
/**
 * Chamada serviço-a-serviço que ainda não traz o contexto atestado do aluno (corpo/query com
 * ids). TRANSITÓRIO: cada área da etapa 2 troca o seu S2S pelo contexto atestado e este ramo some
 * no commit de retirada. Só LÊ: o portão antigo não grava mais nenhuma parte concluída.
 */
export interface LegacyServiceCaller {
  legacy: LearningOwner
  privileged: boolean
}
export type LessonGateCaller = LearnerGateSubject | LegacyServiceCaller
export interface LearnerGateOptions {
  settle?: SectionSettle
  signal?: AbortSignal
}

const isLearner = (caller: LessonGateCaller): caller is LearnerGateSubject => 'storage' in caller

/**
 * O portão e o assentamento das partes (etapa 2 da A1+A2). Toda gravação de parte concluída
 * passa por `LearnerSectionProgressionService`, no namespace do sujeito atestado e dentro da
 * janela do Auth; o `SectionProgressionService` antigo só calcula para os S2S ainda não trocados.
 */
export class LessonSectionGate {
  constructor(
    private readonly native: LearnerSectionProgressionService,
    private readonly legacy: Pick<
      SectionProgressionService,
      'read' | 'assertSection' | 'assertBlock'
    >,
  ) {}

  async read(
    caller: LessonGateCaller,
    lesson: LessonWithContent,
    options: LearnerGateOptions = {},
  ): Promise<SectionProgressView | undefined> {
    if (!isLearner(caller)) return this.legacy.read(caller.legacy, lesson, options)
    const context = await caller.storage.resolve()
    return this.native.read(context, lesson, options)
  }

  async assertSection(
    caller: LessonGateCaller,
    lesson: LessonWithContent,
    sectionId: string,
    options: LearnerGateOptions = {},
  ): Promise<SectionProgressView | undefined> {
    if (!isLearner(caller))
      return this.legacy.assertSection(caller.legacy, lesson, sectionId, caller.privileged, options)
    const context = await caller.storage.resolve()
    if (caller.preview) return this.native.read(context, lesson, options)
    return (await this.native.assertSection(context, lesson, sectionId, options)).sectionProgress
  }

  /** A prévia da equipe não lê nem grava nada aqui, como o portão antigo. */
  async assertBlock(
    caller: LessonGateCaller,
    lesson: LessonWithContent,
    blockId: string,
    submission = false,
    options: LearnerGateOptions = {},
  ): Promise<void> {
    options.signal?.throwIfAborted()
    if (!isLearner(caller))
      return this.legacy.assertBlock(
        caller.legacy,
        lesson,
        blockId,
        caller.privileged,
        submission,
        options,
      )
    if (caller.preview) return
    const context = await caller.storage.resolve()
    await this.native.assertBlock(context, lesson, blockId, submission, options)
  }

  /** O progresso das partes e os blocos abertos, num só retrato nativo (GET da aula). */
  async readAccessible(
    caller: LearnerGateSubject,
    lesson: LessonWithContent,
    options: LearnerGateOptions = {},
  ): Promise<{ sectionProgress: SectionProgressView | undefined; accessible: Set<string> | null }> {
    const context = await caller.storage.resolve()
    const { facts, sectionProgress } = await this.native.inspect(context, lesson, options)
    return {
      sectionProgress,
      accessible: sectionProgress
        ? accessibleSectionBlockIds(facts.structure, sectionProgress)
        : null,
    }
  }

  /** O bloco está numa parte aberta para este sujeito? Leitura com assentamento nativo. */
  async blockAvailable(
    caller: LearnerGateSubject,
    lesson: LessonWithContent,
    blockId: string,
    options: LearnerGateOptions = {},
  ): Promise<boolean> {
    if (caller.preview) return true
    const context = await caller.storage.resolve()
    const { facts, sectionProgress } = await this.native.inspect(context, lesson, options)
    return (
      !sectionProgress || accessibleSectionBlockIds(facts.structure, sectionProgress).has(blockId)
    )
  }

  /**
   * Ação da plataforma (personalizar avatar, quarto ou paleta) pelo caminho nativo: a janela do
   * Auth vale até a evidência e o progresso, com rollback integral se vencer (reviews-021/001).
   * O `operationId` do cliente é o nonce: repetir devolve o resultado original.
   */
  async checkAction(
    caller: LearnerGateSubject,
    lesson: LessonWithContent,
    command: CheckLearnerPlatformAction,
    options: LearnerGateOptions = {},
  ) {
    const context = await caller.storage.resolve()
    return this.native.checkAction(context, lesson, command, options)
  }
}
