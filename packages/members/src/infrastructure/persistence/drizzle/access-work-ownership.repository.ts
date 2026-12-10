import { and, eq, isNull } from 'drizzle-orm'
import type { CreatedWorkRef, WorkOwnership } from '../../../domain/ports/work-ownership.port'
import { readCreationSourceMode } from './creation-source-control'
import type { Database } from './db'
import { creations, learningCreations, pensaProjects } from './schema'

/** Criações livres do Kids (Estúdio, Pinta, Molda) e planos do Pensa do próprio perfil. */
export class DrizzleWorkOwnership implements WorkOwnership {
  constructor(private readonly db: Database) {}

  async owns(profileId: string, work: CreatedWorkRef): Promise<boolean> {
    if (work.tool === 'pensa') {
      const [row] = await this.db
        .select({ id: pensaProjects.id })
        .from(pensaProjects)
        .where(
          and(
            eq(pensaProjects.id, work.workId),
            eq(pensaProjects.userId, profileId),
            eq(pensaProjects.audience, 'kids'),
          ),
        )
        .limit(1)
      return row !== undefined
    }
    // Virada, lote V5: com a fonte em `canonical`, a obra é a do armazenamento canônico, com o
    // mesmo id (a importação da V4 mantém `id`). Em `legacy` e `frozen`, o V1, como hoje.
    if ((await readCreationSourceMode(this.db)) === 'canonical') {
      const [row] = await this.db
        .select({ id: learningCreations.id })
        .from(learningCreations)
        .where(
          and(
            eq(learningCreations.subjectKind, 'learner_profile'),
            eq(learningCreations.id, work.workId),
            eq(learningCreations.userId, profileId),
            eq(learningCreations.audience, 'kids'),
            eq(learningCreations.tool, work.tool),
            isNull(learningCreations.deletedAt),
          ),
        )
        .limit(1)
      return row !== undefined
    }
    const [row] = await this.db
      .select({ id: creations.id })
      .from(creations)
      .where(
        and(
          eq(creations.id, work.workId),
          eq(creations.userId, profileId),
          eq(creations.audience, 'kids'),
          eq(creations.tool, work.tool),
          isNull(creations.deletedAt),
        ),
      )
      .limit(1)
    return row !== undefined
  }
}
