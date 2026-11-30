import { sql } from 'drizzle-orm'
import type { Database } from './db'

export interface PublicationInventoryObservation {
  publicationId: string
  records: Array<{
    source: 'reservation' | 'thread'
    id: string
    authorId: string
    accountId: string | null
    authorIdentity: 'profile' | 'account' | null
    audience: 'kids' | 'adult' | null
    snapshotHash: string | null
  }>
  truncated: boolean
}

/** Operator-only observation. Does not infer an identity, grant a right or write a mapping. */
export class DrizzleStudioPublicationInventoryRepository {
  constructor(private readonly db: Database) {}

  async page(after: string | null, limit = 50): Promise<PublicationInventoryObservation[]> {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100)
      throw new Error('Página do inventário deve conter entre 1 e 100 publicações.')
    return this.db.transaction(
      async (tx) => {
        await tx.execute(sql`set local statement_timeout='5000ms'`)
        await tx.execute(sql`set local lock_timeout='1000ms'`)
        const ids = await tx.execute<{ publicationId: string }>(sql`
        select play_id as "publicationId" from (
          select play_id from hub.studio_publication_reservations
          union select play_id from hub.threads where play_id is not null
        ) as publications
        where (${after}::text is null or play_id collate "C" > ${after}::text collate "C")
        order by play_id collate "C" limit ${limit}`)
        const observations: PublicationInventoryObservation[] = []
        for (const { publicationId } of ids) {
          type Record = PublicationInventoryObservation['records'][number]
          // JSON lookup permits a read before the nullable identity column has been expanded.
          const reservations = await tx.execute<Record>(sql`
          select 'reservation' as source, r.id, r.author_id as "authorId",
            r.account_id as "accountId", to_jsonb(r)->>'author_identity' as "authorIdentity",
            r.audience, r.snapshot_hash as "snapshotHash"
          from hub.studio_publication_reservations r where r.play_id=${publicationId}
          order by r.id limit 3`)
          const posts = await tx.execute<Record>(sql`
          select 'thread' as source, t.id, t.author_id as "authorId",
            t.author_account_id as "accountId", null as "authorIdentity",
            s.audience, null as "snapshotHash"
          from hub.threads t left join hub.channels c on c.id=t.channel_id
          left join hub.spaces s on s.id=c.space_id where t.play_id=${publicationId}
          order by t.id limit 3`)
          observations.push({
            publicationId,
            records: [...reservations, ...posts],
            truncated: reservations.length === 3 || posts.length === 3,
          })
        }
        return observations
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
