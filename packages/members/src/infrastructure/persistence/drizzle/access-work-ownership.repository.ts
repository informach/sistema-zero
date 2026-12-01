import { and, eq, isNull } from 'drizzle-orm'
import type { CreatedWorkRef, WorkOwnership } from '../../../domain/ports/work-ownership.port'
import type { Database } from './db'
import { creations, pensaProjects } from './schema'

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
