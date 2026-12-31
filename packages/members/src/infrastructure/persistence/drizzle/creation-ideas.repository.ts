import { type AdminIdea, adminIdeaSchema, type IdeaWrite } from '@sistemazero/core/creation-ideas'
import { and, eq, sql } from 'drizzle-orm'
import type { Database } from './db'
import { creationIdeas as table } from './schema'

function view(row: typeof table.$inferSelect): AdminIdea {
  return adminIdeaSchema.parse({
    ...row.publication,
    id: row.id,
    versao: row.version,
    atualizada: row.updatedAt.toISOString(),
  })
}
export class CreationIdeasRepository {
  constructor(private readonly db: Database) {}
  async list(scope: 'published' | 'all') {
    // Rascunhos e arquivos não precisam sair do banco na leitura da família.
    // A agenda e o rodízio usam o mesmo relógio do Core, depois da consulta.
    const where =
      scope === 'published' ? sql`${table.publication}->>'estado' = 'publicada'` : undefined
    return (await this.db.select().from(table).where(where)).map(view)
  }
  async save({ id, versao, ...publication }: IdeaWrite, updatedBy: string) {
    const values = { publication, updatedBy }
    const [row] = id
      ? await this.db
          .update(table)
          .set({ ...values, version: versao + 1, updatedAt: new Date() })
          .where(and(eq(table.id, id), eq(table.version, versao)))
          .returning()
      : await this.db
          .insert(table)
          .values({ ...values, id: crypto.randomUUID() })
          .returning()
    return row ? view(row) : null
  }
}
