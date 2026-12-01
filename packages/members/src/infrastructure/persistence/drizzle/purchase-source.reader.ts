import { and, eq, sql } from 'drizzle-orm'
import type { Database } from './db'
import { accessGrantSources, profileAllocations } from './schema'

export type PurchaseSourceView = Readonly<{
  version: number
  state: string
  profileCapacity: number | null
  beneficiaryKind: string
  beneficiaryId: string
  activeAllocations: number
}>

/** Leitura somente das fontes de compra (P1-05); escrita continua pelo repositório da P1-03. */
export class DrizzlePurchaseSourceReader {
  constructor(private readonly db: Database) {}

  async current(sourceId: string): Promise<PurchaseSourceView | null> {
    const [row] = await this.db
      .select({
        version: accessGrantSources.version,
        state: accessGrantSources.state,
        profileCapacity: accessGrantSources.profileCapacity,
        beneficiaryKind: accessGrantSources.beneficiaryKind,
        beneficiaryId: accessGrantSources.beneficiaryId,
        activeAllocations: sql<number>`(select count(*)::int from ${profileAllocations} a where a.source_kind = 'purchase' and a.source_id = ${sourceId}::uuid and a.state = 'active')`,
      })
      .from(accessGrantSources)
      .where(and(eq(accessGrantSources.kind, 'purchase'), eq(accessGrantSources.id, sourceId)))
    return row ? { ...row, activeAllocations: Number(row.activeAllocations) } : null
  }
}
