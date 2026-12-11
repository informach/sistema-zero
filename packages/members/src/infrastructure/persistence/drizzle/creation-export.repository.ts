import { and, desc, eq } from 'drizzle-orm'
import type { CreationExportRepository } from '../../../domain/ports/creation-export-repository.port'
import type { Database } from './db'
import { creationExports } from './schema'

const colunas = {
  ferramenta: creationExports.tool,
  itemId: creationExports.itemId,
  formato: creationExports.format,
  exportadoEm: creationExports.exportedAt,
}

/** As imagens exportadas das criações, na conta (`creation_exports`). */
export class DrizzleCreationExportRepository implements CreationExportRepository {
  constructor(private readonly db: Database) {}

  async registrar(input: Parameters<CreationExportRepository['registrar']>[0]) {
    const [linha] = await this.db
      .insert(creationExports)
      .values({
        profileId: input.profileId,
        tool: input.ferramenta,
        itemId: input.itemId,
        format: input.formato,
        exportedAt: input.agora,
      })
      .onConflictDoUpdate({
        target: [creationExports.profileId, creationExports.tool, creationExports.itemId],
        set: { format: input.formato, exportedAt: input.agora },
      })
      .returning(colunas)
    if (!linha) throw new Error('A exportação não foi guardada.')
    return linha
  }

  recentes(
    profileId: string,
    ferramenta: Parameters<CreationExportRepository['recentes']>[1],
    limite: number,
  ) {
    return this.db
      .select(colunas)
      .from(creationExports)
      .where(and(eq(creationExports.profileId, profileId), eq(creationExports.tool, ferramenta)))
      .orderBy(desc(creationExports.exportedAt))
      .limit(limite)
  }
}
