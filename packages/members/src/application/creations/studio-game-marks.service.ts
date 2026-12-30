import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import {
  GUARDIAN_STUDIO_GAMES_LIMIT,
  GUARDIAN_STUDIO_REMOVED_MAX,
  StudioGameMarkResolvedSchema,
  StudioGameMarkResolveInputSchema,
  StudioGameMarksSchema,
  StudioGameRemoveInputSchema,
  studioGameName,
  studioGameRemovedExpiresAt,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import {
  GuardianCreationsUnavailableError,
  StudioGameMarkNotFoundError,
  StudioGameNameInvalidError,
} from '../../domain/guardians/guardian-creations.errors'
import type {
  StudioGameMarkRow,
  StudioGameMarksRepository,
} from '../../domain/ports/guardian-creations.port'

/** As marcas abertas como o aparelho da criança lê (os tirados e os nomes novos). */
export function studioGameMarksView(rows: readonly StudioGameMarkRow[]) {
  const result = StudioGameMarksSchema.safeParse({
    removed: rows
      .filter((row) => row.kind === 'removed')
      .slice(0, GUARDIAN_STUDIO_REMOVED_MAX)
      .map((row) => ({
        id: row.id,
        itemId: row.itemId,
        removedAt: row.createdAt.toISOString(),
        expiresAt: studioGameRemovedExpiresAt(row.createdAt).toISOString(),
      })),
    renames: rows
      .filter((row) => row.kind === 'rename')
      .slice(0, GUARDIAN_STUDIO_GAMES_LIMIT)
      .map((row) => ({ id: row.id, itemId: row.itemId, name: row.name })),
  })
  if (!result.success) throw new GuardianCreationsUnavailableError()
  return result.data
}

/**
 * O lado da criança das marcas dos jogos do Estúdio (galeria do Estúdio da Faísca, 18/12/2026):
 * o "Tirar daqui" grava a marca `removed` (depois do Desfazer); ao abrir o Estúdio, o host lê as
 * marcas abertas, esconde os tirados, renomeia os de nome novo e apaga de vez os tirados há mais
 * de 30 dias, e confirma cada uma. Só o perfil da criança, na própria sessão.
 */
export class StudioGameMarksService {
  constructor(
    private readonly deps: {
      marks: Pick<
        StudioGameMarksRepository,
        'claimRenameForChild' | 'openForChild' | 'removeForChild' | 'resolveForChild'
      >
      newId?: () => string
    },
  ) {}

  async claimRename(context: LearningStorageContext, markId: string) {
    if (!this.deps.marks.claimRenameForChild) throw new GuardianCreationsUnavailableError()
    const id = markId.toLowerCase()
    return { id, claimed: await this.deps.marks.claimRenameForChild(context, id) }
  }

  async list(context: LearningStorageContext) {
    return studioGameMarksView(await this.deps.marks.openForChild(context))
  }

  async remove(context: LearningStorageContext, input: unknown) {
    const parsed = StudioGameRemoveInputSchema.safeParse(input)
    if (!parsed.success) throw new StudioGameNameInvalidError()
    const name = studioGameName(parsed.data.name) ?? 'Sem nome'
    const row = await this.deps.marks.removeForChild(
      context,
      {
        id: (this.deps.newId ?? (() => crypto.randomUUID()))(),
        itemId: parsed.data.itemId,
        name,
      },
      GUARDIAN_STUDIO_REMOVED_MAX,
    )
    return {
      id: row.id,
      itemId: row.itemId,
      removedAt: row.createdAt.toISOString(),
      expiresAt: studioGameRemovedExpiresAt(row.createdAt).toISOString(),
    }
  }

  /**
   * O aparelho apagou o jogo de vez (`deleted`), aplicou o nome novo (`applied`) ou a criança o
   * trouxe de volta da caixa (`restored`).
   */
  async resolve(context: LearningStorageContext, markId: string, input: unknown) {
    const parsed = StudioGameMarkResolveInputSchema.safeParse(input)
    if (!parsed.success) throw new StudioGameMarkNotFoundError()
    const id = markId.toLowerCase()
    const state = await this.deps.marks.resolveForChild(context, id, parsed.data.resolution)
    if (!state) throw new StudioGameMarkNotFoundError()
    return StudioGameMarkResolvedSchema.parse({ id, resolved: true })
  }
}
