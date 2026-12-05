import { randomUUID } from 'node:crypto'
import type { MoradaHouse } from '@sistemazero/core/morada'
import { and, eq, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type {
  MoradaHouseRecord,
  MoradaHouseRepository,
} from '../../../domain/ports/morada-house-repository.port'
import type { Database } from './db'
import { institutionalProfileOriginOn } from './institutional-subject-origin'
import { moradaHouses } from './schema'

export class DrizzleMoradaHouseRepository implements MoradaHouseRepository {
  constructor(
    private readonly db: Pick<Database, 'select' | 'insert' | 'update'>,
    private readonly beforeSql: () => Promise<void> = async () => {},
  ) {}
  async get(userId: string, audience: CourseAudience): Promise<MoradaHouseRecord | null> {
    await this.beforeSql()
    const [row] = await this.db
      .select({ house: moradaHouses.house, revision: moradaHouses.revision })
      .from(moradaHouses)
      .where(and(eq(moradaHouses.userId, userId), eq(moradaHouses.audience, audience)))
      .limit(1)
    return row ?? null
  }
  async compareAndSwap(
    userId: string,
    accountId: string | null,
    audience: CourseAudience,
    expectedRevision: number,
    house: MoradaHouse,
    now: Date,
  ): Promise<MoradaHouseRecord | null> {
    if (expectedRevision === 0) {
      await this.beforeSql()
      const [row] = await this.db
        .insert(moradaHouses)
        .values({
          id: randomUUID(),
          userId,
          accountId,
          ...(await institutionalProfileOriginOn(this.db, userId, accountId)),
          audience,
          house,
          revision: 1,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({ target: [moradaHouses.userId, moradaHouses.audience] })
        .returning({ house: moradaHouses.house, revision: moradaHouses.revision })
      return row ?? null
    }
    await this.beforeSql()
    const [row] = await this.db
      .update(moradaHouses)
      // The creation origin is immutable, including after a school profile is claimed.
      .set({ house, revision: expectedRevision + 1, updatedAt: now })
      .where(
        and(
          eq(moradaHouses.userId, userId),
          eq(moradaHouses.audience, audience),
          eq(moradaHouses.revision, expectedRevision),
          sql`${moradaHouses.accountId} is not distinct from ${accountId}::uuid`,
        ),
      )
      .returning({ house: moradaHouses.house, revision: moradaHouses.revision })
    return row ?? null
  }
}
