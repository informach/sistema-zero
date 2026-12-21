import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  GUARDIAN_CREATION_DROP_MAX_BYTES,
  GUARDIAN_CREATION_DROPS_PENDING_MAX,
  GUARDIAN_CREATION_THUMB_MAX,
  GUARDIAN_CREATION_THUMB_PATTERN,
  GUARDIAN_CREATIONS_LIMIT,
  GuardianCreationDownloadStoredSchema,
  GuardianCreationDropInputSchema,
  GuardianCreationDropsSchema,
  GuardianCreationItemIdSchema,
  GuardianCreationsSchema,
  type GuardianCreationTool,
  GuardianCreationToolSchema,
  guardianCreationDropFileName,
  isGuardianCreationDropKey,
} from '@sistemazero/core/parent-controls/guardian-creations'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import {
  GuardianCreationDropInvalidError,
  GuardianCreationDropNotFoundError,
  GuardianCreationNotFoundError,
  GuardianCreationUnsupportedError,
} from '../../domain/guardians/guardian-creations.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type {
  GuardianCreationDropRepository,
  GuardianCreationDropRow,
  GuardianCreationsReader,
} from '../../domain/ports/guardian-creations.port'
import { authorizeGuardianAction } from './authorize-guardian-action'

/** A miniatura guardada só vai à tela quando é uma imagem dentro do teto; senão, sem miniatura. */
function thumbOf(thumb: string | null): string | null {
  return thumb &&
    thumb.length <= GUARDIAN_CREATION_THUMB_MAX &&
    GUARDIAN_CREATION_THUMB_PATTERN.test(thumb)
    ? thumb
    : null
}

const nameOf = (name: string) => name.trim().slice(0, 200) || 'Sem nome'

function dropView(row: GuardianCreationDropRow) {
  return {
    id: row.id,
    tool: row.tool,
    fileName: row.fileName,
    sizeBytes: row.sizeBytes,
    createdAt: row.createdAt.toISOString(),
  }
}

/**
 * As criações da criança na área do responsável (decisão de 16/12/2026): a aba "Criações" da
 * página da criança no Família. O adulto vê e baixa os desenhos do Pinta e as criações do Molda da
 * criança, publicados ou não (a regra de 15/12, "nenhum adulto lê antes de publicar", passou a valer
 * só para o Mural).
 *
 * - Ler e baixar: `read_progress` atual no Auth, como o resto do acompanhamento. A baixa devolve só
 *   a chave do arquivo, que o BFF do Família troca por um link curto.
 * - "Trazer arquivo para a criança": `manage_consents`, a mesma permissão das chaves dos pais. O
 *   adulto nunca grava nas criações da criança: o arquivo espera num envio pendente, e a criança o
 *   traz para a ferramenta dela (`CreationDropsService`).
 *
 * Pagador, papel da equipe ou sessão da criança não substituem a guarda. Perfil cercado ou excluído
 * vira "não encontrado", como a guarda recusada.
 */
export class GuardianCreationsService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      creations: GuardianCreationsReader
      drops: Pick<GuardianCreationDropRepository, 'pending' | 'create' | 'cancel'>
      clock: () => Date
    },
  ) {}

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

  /** As criações vivas da ferramenta, das mais novas às mais antigas (até 60). */
  async list(actor: ParentProfileActor, profileId: string, toolInput: GuardianCreationTool) {
    const tool = GuardianCreationToolSchema.parse(toolInput)
    const current = await this.authorize(actor, profileId, 'read_progress')
    const perfil = current.authorization.profileId
    const rows = await this.deps.creations.list(perfil, tool, GUARDIAN_CREATIONS_LIMIT)
    const result = GuardianCreationsSchema.safeParse({
      profileId: perfil,
      tool,
      items: rows.slice(0, GUARDIAN_CREATIONS_LIMIT).map((row) => ({
        id: row.itemId,
        name: nameOf(row.name),
        kind: row.kind,
        updatedAt: row.itemUpdatedAt.toISOString(),
        bytes: row.bytes,
        formatVersion: row.formatVersion,
        thumb: thumbOf(row.thumb),
      })),
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }

  /** Onde está o arquivo de uma criação (a chave vai só até o BFF). */
  async download(
    actor: ParentProfileActor,
    profileId: string,
    toolInput: GuardianCreationTool,
    creationId: string,
  ) {
    const tool = GuardianCreationToolSchema.parse(toolInput)
    const itemId = GuardianCreationItemIdSchema.parse(creationId)
    const current = await this.authorize(actor, profileId, 'read_progress')
    const perfil = current.authorization.profileId
    const file = await this.deps.creations.item(perfil, tool, itemId)
    if (!file) throw new GuardianCreationNotFoundError()
    // Só o Estúdio guarda em partes; um arquivo do Pinta ou do Molda com partes não se monta aqui.
    if (file.partCount > 0) throw new GuardianCreationUnsupportedError()
    const result = GuardianCreationDownloadStoredSchema.safeParse({
      profileId: perfil,
      tool,
      id: file.itemId,
      name: nameOf(file.name),
      kind: file.kind,
      formatVersion: file.formatVersion,
      bytes: file.bytes,
      key: file.storageRef,
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }

  /** Os envios que esperam a criança nesta ferramenta e quantos ainda cabem. */
  async drops(actor: ParentProfileActor, profileId: string, toolInput: GuardianCreationTool) {
    const tool = GuardianCreationToolSchema.parse(toolInput)
    const current = await this.authorize(actor, profileId, 'manage_consents')
    const perfil = current.authorization.profileId
    const pending = await this.deps.drops.pending(perfil)
    const result = GuardianCreationDropsSchema.safeParse({
      profileId: perfil,
      tool,
      drops: pending.filter((row) => row.tool === tool).map(dropView),
      remaining: Math.max(0, GUARDIAN_CREATION_DROPS_PENDING_MAX - pending.length),
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }

  /**
   * Registra o envio depois de o BFF guardar o arquivo na pasta do perfil. A chave tem de ser a do
   * envio (`guardianCreationDropKey`), o nome com a extensão da ferramenta e o tamanho no teto dela.
   */
  async createDrop(
    actor: ParentProfileActor,
    profileId: string,
    toolInput: GuardianCreationTool,
    input: unknown,
  ) {
    const tool = GuardianCreationToolSchema.parse(toolInput)
    const parsed = GuardianCreationDropInputSchema.safeParse(input)
    if (!parsed.success) throw new GuardianCreationDropInvalidError()
    const fileName = guardianCreationDropFileName(parsed.data.fileName, tool)
    if (!fileName || fileName !== parsed.data.fileName)
      throw new GuardianCreationDropInvalidError(
        'O nome do arquivo não é de um arquivo desta ferramenta.',
      )
    if (parsed.data.sizeBytes > GUARDIAN_CREATION_DROP_MAX_BYTES[tool])
      throw new GuardianCreationDropInvalidError(
        'O arquivo passou do tamanho que a ferramenta aceita.',
      )
    const current = await this.authorize(actor, profileId, 'manage_consents')
    const perfil = current.authorization.profileId
    if (!isGuardianCreationDropKey(parsed.data.key, perfil, tool, parsed.data.id))
      throw new GuardianCreationDropInvalidError()
    const row = await this.deps.drops.create(
      {
        id: parsed.data.id.toLowerCase(),
        profileId: perfil,
        tool,
        objectKey: parsed.data.key,
        fileName,
        sizeBytes: parsed.data.sizeBytes,
        createdAt: this.deps.clock(),
        createdBy: current.authorization.actor.userId,
      },
      GUARDIAN_CREATION_DROPS_PENDING_MAX,
    )
    current.assertCurrent()
    return dropView(row)
  }

  /** Cancela um envio que ainda espera; a chave volta só para o BFF apagar o arquivo. */
  async cancelDrop(
    actor: ParentProfileActor,
    profileId: string,
    toolInput: GuardianCreationTool,
    dropId: string,
  ) {
    const tool = GuardianCreationToolSchema.parse(toolInput)
    const current = await this.authorize(actor, profileId, 'manage_consents')
    const perfil = current.authorization.profileId
    const canceled = await this.deps.drops.cancel(
      perfil,
      tool,
      dropId.toLowerCase(),
      this.deps.clock(),
    )
    if (!canceled) throw new GuardianCreationDropNotFoundError()
    current.assertCurrent()
    return { id: dropId.toLowerCase(), canceled: true, key: canceled.objectKey }
  }
}
