import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  GUARDIAN_CREATION_THUMB_MAX,
  GUARDIAN_CREATION_THUMB_PATTERN,
  GuardianCreationItemIdSchema,
} from '@sistemazero/core/parent-controls/guardian-creations'
import {
  GUARDIAN_STUDIO_GAMES_LIMIT,
  GUARDIAN_STUDIO_REMOVED_MAX,
  GUARDIAN_STUDIO_REMOVED_MS,
  type GuardianGameTool,
  GuardianStudioGameActionSchema,
  GuardianStudioGamesSchema,
  GuardianStudioRenameInputSchema,
  moldaModelName,
  pensaIdeaName,
  pintaDrawingName,
  sonoraSongName,
  studioGameName,
  studioGameRemovedExpiresAt,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import {
  GuardianCreationNotFoundError,
  StudioGameMarkNotFoundError,
  StudioGameNameInvalidError,
} from '../../domain/guardians/guardian-creations.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type {
  GuardianCreationsReader,
  StudioGameMarksRepository,
} from '../../domain/ports/guardian-creations.port'
import { authorizeGuardianAction } from './authorize-guardian-action'

const thumbOf = (thumb: string | null) =>
  thumb &&
  thumb.length <= GUARDIAN_CREATION_THUMB_MAX &&
  GUARDIAN_CREATION_THUMB_PATTERN.test(thumb)
    ? thumb
    : null
const nameOf = (name: string) => name.trim().slice(0, 200) || 'Sem nome'

/**
 * O que muda de uma ferramenta para outra (19/12/2026): a régua do nome novo (a mesma com que a
 * ferramenta guarda) e o aviso de quando o item tirado precisa voltar antes de mudar de nome.
 */
const TOOL_RULES: Record<
  GuardianGameTool,
  { name: (input: string) => string | null; bringBackFirst: string }
> = {
  studio: { name: studioGameName, bringBackFirst: 'Traga o jogo de volta antes de mudar o nome.' },
  pinta: {
    name: pintaDrawingName,
    bringBackFirst: 'Traga o desenho de volta antes de mudar o nome.',
  },
  molda: {
    name: moldaModelName,
    bringBackFirst: 'Traga o modelo de volta antes de mudar o nome.',
  },
  sonora: {
    name: sonoraSongName,
    bringBackFirst: 'Traga a música de volta antes de mudar o nome.',
  },
  pensa: { name: pensaIdeaName, bringBackFirst: 'Traga a ideia de volta antes de mudar o nome.' },
}

/**
 * Os jogos do Estúdio na área do responsável (galeria do Estúdio da Faísca, 18/12/2026). Decisões
 * dela: o "Tirar daqui" da criança esconde o jogo; o adulto vê os tirados e pode trazer de volta
 * por 30 dias (o mesmo jogo reaparece); o nome novo que o adulto escolhe espera a criança abrir o
 * Estúdio, e o aparelho dela renomeia como dona. O adulto nunca grava nas criações da criança.
 *
 * - Ler: `read_progress`, como o resto do acompanhamento.
 * - Trazer de volta e o nome novo: `manage_consents`, a permissão dos envios e das chaves.
 */
export class GuardianStudioGamesService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      creations: Pick<GuardianCreationsReader, 'list' | 'items' | 'item'>
      marks: Pick<
        StudioGameMarksRepository,
        'open' | 'removeForGuardian' | 'restore' | 'rename' | 'cancelRename'
      >
      clock: () => Date
      newId?: () => string
      /**
       * A ferramenta (19/12/2026): os jogos do Estúdio (padrão), os desenhos do Pinta, os modelos
       * do Molda ou as ideias do Pensa, com as mesmas regras. O nome novo segue a régua de cada
       * uma (`TOOL_RULES`).
       */
      tool?: GuardianGameTool
    },
  ) {}

  private get tool(): GuardianGameTool {
    return this.deps.tool ?? 'studio'
  }

  private async authorize(
    actor: ParentProfileActor,
    profileId: string,
    permission: 'read_progress' | 'manage_consents',
  ) {
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission,
    })
    return captureGuardianActionWindow(authorization, permission, this.deps.clock)
  }

  /** Os jogos vivos (sem os tirados), com o nome novo que espera, e os tirados que ainda voltam. */
  async list(actor: ParentProfileActor, profileId: string) {
    const current = await this.authorize(actor, profileId, 'read_progress')
    const perfil = current.authorization.profileId
    const marks = await this.deps.marks.open(perfil)
    const now = this.deps.clock().getTime()
    const removed = new Map<string, Date>()
    const pending = new Map<string, string>()
    for (const mark of marks) {
      if (mark.kind === 'removed') removed.set(mark.itemId, mark.createdAt)
      else pending.set(mark.itemId, mark.name)
    }
    // Pede a mais para a lista continuar com 60 mesmo com os tirados entre os mais novos.
    const rows = await this.deps.creations.list(
      perfil,
      this.tool,
      GUARDIAN_STUDIO_GAMES_LIMIT + removed.size,
    )
    const stillComing = [...removed].filter(
      ([, at]) => at.getTime() + GUARDIAN_STUDIO_REMOVED_MS > now,
    )
    const removedRows = await this.deps.creations.items(
      perfil,
      this.tool,
      stillComing.map(([itemId]) => itemId),
    )
    const removedById = new Map(removedRows.map((row) => [row.itemId, row]))
    const result = GuardianStudioGamesSchema.safeParse({
      profileId: perfil,
      items: rows
        .filter((row) => !removed.has(row.itemId))
        .slice(0, GUARDIAN_STUDIO_GAMES_LIMIT)
        .map((row) => ({
          id: row.itemId,
          name: nameOf(row.name),
          updatedAt: row.itemUpdatedAt.toISOString(),
          thumb: thumbOf(row.thumb),
          pendingName: pending.get(row.itemId) ?? null,
        })),
      removed: stillComing
        .flatMap(([itemId, at]) => {
          const row = removedById.get(itemId)
          if (!row) return []
          return [
            {
              id: itemId,
              name: nameOf(row.name),
              thumb: thumbOf(row.thumb),
              removedAt: at.toISOString(),
              expiresAt: studioGameRemovedExpiresAt(at).toISOString(),
            },
          ]
        })
        .slice(0, GUARDIAN_STUDIO_REMOVED_MAX),
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }

  async remove(actor: ParentProfileActor, profileId: string, gameId: string) {
    const itemId = GuardianCreationItemIdSchema.parse(gameId)
    const current = await this.authorize(actor, profileId, 'manage_consents')
    const perfil = current.authorization.profileId
    const game = await this.deps.creations.item(perfil, this.tool, itemId)
    if (!game) throw new GuardianCreationNotFoundError()
    current.assertCurrent()
    const row = await this.deps.marks.removeForGuardian(
      {
        id: (this.deps.newId ?? (() => crypto.randomUUID()))(),
        profileId: perfil,
        itemId,
        name: nameOf(game.name),
        createdBy: current.authorization.actor.userId,
        at: this.deps.clock(),
      },
      GUARDIAN_STUDIO_REMOVED_MAX,
    )
    current.assertCurrent()
    const expiresAt = studioGameRemovedExpiresAt(row.createdAt)
    if (expiresAt <= this.deps.clock())
      throw new StudioGameMarkNotFoundError('O prazo para recuperar esta criação terminou.')
    return GuardianStudioGameActionSchema.parse({
      id: itemId,
      removed: {
        id: itemId,
        name: nameOf(game.name),
        thumb: thumbOf(game.thumb),
        removedAt: row.createdAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
      },
    })
  }

  /** Traz de volta um jogo tirado (dentro dos 30 dias): a marca sai e o mesmo jogo reaparece. */
  async restore(actor: ParentProfileActor, profileId: string, gameId: string) {
    const itemId = GuardianCreationItemIdSchema.parse(gameId)
    const current = await this.authorize(actor, profileId, 'manage_consents')
    const perfil = current.authorization.profileId
    const at = this.deps.clock()
    const since = new Date(at.getTime() - GUARDIAN_STUDIO_REMOVED_MS)
    const restored = await this.deps.marks.restore(perfil, itemId, since, at)
    if (!restored) throw new StudioGameMarkNotFoundError()
    current.assertCurrent()
    return GuardianStudioGameActionSchema.parse({ id: itemId, restored: true })
  }

  /**
   * O nome novo, que vale na próxima vez que a criança abrir o Estúdio. O jogo tem de estar vivo
   * (um tirado volta antes de mudar de nome).
   */
  async rename(actor: ParentProfileActor, profileId: string, gameId: string, input: unknown) {
    const itemId = GuardianCreationItemIdSchema.parse(gameId)
    const parsed = GuardianStudioRenameInputSchema.safeParse(input)
    const rules = TOOL_RULES[this.tool]
    const name = parsed.success ? rules.name(parsed.data.name) : null
    if (!name) throw new StudioGameNameInvalidError()
    const current = await this.authorize(actor, profileId, 'manage_consents')
    const perfil = current.authorization.profileId
    const marks = await this.deps.marks.open(perfil)
    if (marks.some((mark) => mark.kind === 'removed' && mark.itemId === itemId))
      throw new StudioGameMarkNotFoundError(rules.bringBackFirst)
    const game = await this.deps.creations.item(perfil, this.tool, itemId)
    if (!game) throw new GuardianCreationNotFoundError()
    const row = await this.deps.marks.rename({
      id: (this.deps.newId ?? (() => crypto.randomUUID()))(),
      profileId: perfil,
      itemId,
      name,
      createdBy: current.authorization.actor.userId,
      at: this.deps.clock(),
    })
    current.assertCurrent()
    return GuardianStudioGameActionSchema.parse({ id: itemId, pendingName: row.name })
  }

  /** Desiste do nome novo que ainda esperava a criança. */
  async cancelRename(actor: ParentProfileActor, profileId: string, gameId: string) {
    const itemId = GuardianCreationItemIdSchema.parse(gameId)
    const current = await this.authorize(actor, profileId, 'manage_consents')
    const perfil = current.authorization.profileId
    const canceled = await this.deps.marks.cancelRename(perfil, itemId, this.deps.clock())
    if (!canceled) throw new StudioGameMarkNotFoundError('Este nome novo já não está esperando.')
    current.assertCurrent()
    return GuardianStudioGameActionSchema.parse({ id: itemId, pendingName: null })
  }
}
