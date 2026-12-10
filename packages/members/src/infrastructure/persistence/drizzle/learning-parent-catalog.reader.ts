import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import type { KidsProfileRegistry } from '../../../application/gamification/get-gamification.service'
import type { LearningParentCatalogReader } from '../../../application/learning/learner-parent-catalog.service'
import { ListCatalogService } from '../../../application/list-catalog/list-catalog.service'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { readActiveEntitlements } from './entitlement.repository'
import { DrizzleGamificationRepository } from './gamification.repository'
import { withLearningStorageRead } from './learning-storage-context'

/** Mesma projeção/regras do catálogo V1, com todas as leituras parentais no mesmo RR/budget. */
export class DrizzleLearningParentCatalogReader implements LearningParentCatalogReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly kidsRegistry: KidsProfileRegistry,
  ) {}

  async read(context: LearningStorageContext, privileged: boolean, assertCurrent: () => number) {
    const result = await withLearningStorageRead(
      this.db,
      context,
      this.clock,
      async (tx, identity, budget) => {
        if (identity.kind !== 'adult_account') throw new AccessDeniedError()
        const beforeSql = async () => {
          assertCurrent()
          await budget()
          assertCurrent()
        }
        const catalog = new ListCatalogService(
          new DrizzleCourseRepository(tx, beforeSql),
          {
            listActiveByUser: async (userId, at) => {
              await beforeSql()
              const active = await readActiveEntitlements(tx, userId, at)
              assertCurrent()
              return active
            },
          },
          // O ramo parents não consulta gamificação nem o registro dos perfis; mantém os produtores
          // reais do motor.
          new DrizzleGamificationRepository(this.db, this.clock),
          this.clock,
          this.kidsRegistry,
        )
        const courses = await catalog.execute(
          identity.accountId,
          privileged,
          'kids',
          identity.accountId,
          'parents',
        )
        await beforeSql()
        const [current] = await tx.execute<{ current: boolean }>(
          sql`select clock_timestamp() < ${context.executionWindow?.validUntil}::timestamptz as current`,
        )
        if (!current?.current) throw new LearningIdentityUnavailableError()
        assertCurrent()
        return courses
      },
    )
    assertCurrent()
    return result
  }
}
