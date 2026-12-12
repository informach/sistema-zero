import { and, desc, eq } from 'drizzle-orm'
import { ExportacaoSoDaCriancaError } from '../../../domain/creations/creation-export.errors'
import type { CreationExportRepository } from '../../../domain/ports/creation-export-repository.port'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { creationExports } from './schema'

const colunas = {
  ferramenta: creationExports.tool,
  itemId: creationExports.itemId,
  formato: creationExports.format,
  exportadoEm: creationExports.exportedAt,
}

/** As imagens exportadas das criações, na conta (`creation_exports`). */
export class DrizzleCreationExportRepository implements CreationExportRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async registrar(input: Parameters<CreationExportRepository['registrar']>[0]) {
    return withLearningStorageWrite(
      this.db,
      input.context,
      this.clock,
      async (tx, identity, at, budget) => {
        if (identity.kind !== 'learner_profile') throw new ExportacaoSoDaCriancaError()
        await budget()
        const [linha] = await tx
          .insert(creationExports)
          .values({
            profileId: identity.profileId,
            tool: input.ferramenta,
            itemId: input.itemId,
            format: input.formato,
            exportedAt: at,
          })
          .onConflictDoUpdate({
            target: [creationExports.profileId, creationExports.tool, creationExports.itemId],
            set: { format: input.formato, exportedAt: at },
          })
          .returning(colunas)
        if (!linha) throw new Error('A exportação não foi guardada.')
        return linha
      },
    )
  }

  recentes(
    context: Parameters<CreationExportRepository['recentes']>[0],
    ferramenta: Parameters<CreationExportRepository['recentes']>[1],
    limite: number,
  ) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity, budget) => {
      if (identity.kind !== 'learner_profile') throw new ExportacaoSoDaCriancaError()
      await budget()
      return tx
        .select(colunas)
        .from(creationExports)
        .where(
          and(
            eq(creationExports.profileId, identity.profileId),
            eq(creationExports.tool, ferramenta),
          ),
        )
        .orderBy(desc(creationExports.exportedAt))
        .limit(limite)
    })
  }
}
