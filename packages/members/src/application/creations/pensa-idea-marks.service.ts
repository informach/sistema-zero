import type {
  LearningDeliveryActor,
  LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import { studioGameRemovedExpiresAt } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { PensaProjectError } from '../../domain/pensa/project.errors'
import type { StudioGameMarksRepository } from '../../domain/ports/guardian-creations.port'
import type { PensaBoardService } from '../pensa/board.service'
import { StudioGameMarksService, studioGameMarksView } from './studio-game-marks.service'

/** Quantas ideias vencidas cada leitura apaga de vez (as outras ficam para a próxima). */
export const PENSA_IDEA_PURGE_BATCH = 20

const BOARD_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * As marcas das ideias do Pensa, o lado da criança (galeria do Pensa da Faísca, 19/12/2026). As
 * mesmas regras dos jogos do Estúdio (`StudioGameMarksService`), com uma diferença: o Pensa não
 * guarda nada no aparelho, então quem apaga de vez a ideia tirada há mais de 30 dias é o servidor.
 * Ao ler as marcas, a ideia vencida sai pelo apagar do próprio Pensa (`PensaBoardService.delete`,
 * na sessão da criança, que limpa o documento e as versões) e a marca se resolve como `deleted`.
 *
 * O apagar é de melhor esforço: a ideia que já não existe resolve a marca; qualquer outra falha
 * deixa a marca aberta para a próxima leitura, e a lista sai assim mesmo.
 */
export class PensaIdeaMarksService {
  private readonly marks: StudioGameMarksService

  constructor(
    private readonly deps: {
      marks: Pick<
        StudioGameMarksRepository,
        'claimRenameForChild' | 'openForChild' | 'removeForChild' | 'resolveForChild'
      >
      boards: Pick<PensaBoardService, 'delete'>
      clock: () => Date
      newId?: () => string
    },
  ) {
    this.marks = new StudioGameMarksService({ marks: deps.marks, newId: deps.newId })
  }

  async list(context: LearningStorageContext, actor: LearningDeliveryActor) {
    const rows = await this.deps.marks.openForChild(context)
    const now = this.deps.clock().getTime()
    const expired = rows
      .filter(
        (row) =>
          row.kind === 'removed' && studioGameRemovedExpiresAt(row.createdAt).getTime() <= now,
      )
      .slice(0, PENSA_IDEA_PURGE_BATCH)
    const gone = new Set<string>()
    for (const mark of expired) {
      if (BOARD_ID.test(mark.itemId)) {
        try {
          await this.deps.boards.delete(actor, 'kids', mark.itemId.toLowerCase())
        } catch (error) {
          if (!(error instanceof PensaProjectError && error.code === 'PROJECT_GONE')) break
        }
      }
      if (await this.deps.marks.resolveForChild(context, mark.id, 'deleted')) gone.add(mark.id)
    }
    return studioGameMarksView(rows.filter((row) => !gone.has(row.id)))
  }

  remove(context: LearningStorageContext, input: unknown) {
    return this.marks.remove(context, input)
  }

  claimRename(context: LearningStorageContext, markId: string) {
    return this.marks.claimRename(context, markId)
  }

  resolve(context: LearningStorageContext, markId: string, input: unknown) {
    return this.marks.resolve(context, markId, input)
  }
}
