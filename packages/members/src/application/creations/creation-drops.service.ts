import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import {
  CreationDropsStoredSchema,
  type GuardianCreationTool,
  GuardianCreationToolSchema,
} from '@sistemazero/core/parent-controls/guardian-creations'
import {
  GuardianCreationDropNotFoundError,
  GuardianCreationsUnavailableError,
} from '../../domain/guardians/guardian-creations.errors'
import type { GuardianCreationDropRepository } from '../../domain/ports/guardian-creations.port'

/**
 * O lado da criança do "Trazer arquivo para a criança" (Criações, 16/12/2026): ao abrir o Pinta ou o
 * Molda, o host lê os arquivos que o responsável mandou e que ainda esperam, importa cada um pelo
 * importador da própria ferramenta (gravando como dona) e confirma. Só o perfil da criança, na
 * própria sessão (o contexto qualificado), lê e confirma.
 */
export class CreationDropsService {
  constructor(
    private readonly deps: {
      drops: Pick<GuardianCreationDropRepository, 'pendingForChild' | 'ack'>
    },
  ) {}

  async list(context: LearningStorageContext, toolInput: GuardianCreationTool) {
    const tool = GuardianCreationToolSchema.parse(toolInput)
    const rows = await this.deps.drops.pendingForChild(context, tool)
    const result = CreationDropsStoredSchema.safeParse({
      tool,
      drops: rows.map((row) => ({
        id: row.id,
        tool: row.tool,
        fileName: row.fileName,
        sizeBytes: row.sizeBytes,
        createdAt: row.createdAt.toISOString(),
        key: row.objectKey,
      })),
    })
    if (!result.success) throw new GuardianCreationsUnavailableError()
    return result.data
  }

  /**
   * A criança trouxe o arquivo para a ferramenta. Confirmar de novo é aceito (`key: null`, o arquivo
   * já foi apagado pelo BFF na primeira vez); envio cancelado ou de outro perfil = 404.
   */
  async ack(context: LearningStorageContext, dropId: string) {
    const id = dropId.toLowerCase()
    const result = await this.deps.drops.ack(context, id)
    if (!result) throw new GuardianCreationDropNotFoundError()
    return result.state === 'imported'
      ? { id, imported: true, key: result.objectKey }
      : { id, imported: true, key: null }
  }
}
