import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { and, eq, isNotNull, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { LearningOwner } from '../../../domain/ports/learning-repository.port'
import type {
  StudioBandGrant,
  StudioBandGrantRepository,
  StudioBlockGrant,
  StudioUnlockRepository,
} from '../../../domain/ports/studio-unlock-repository.port'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import type { Database } from './db'
import { hasLearnerProfileErasureFence } from './learner-profile-erasure-state'
import { lockLearningOwner } from './learning-owner-lock'
import { withLearningStorageWrite } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { canonicalLearnerProfiles, studioBlockGrants } from './schema'

export class DrizzleStudioUnlockRepository
  implements StudioUnlockRepository, StudioBandGrantRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async listBandGrants(userId: string, audience: CourseAudience): Promise<StudioBandGrant[]> {
    const rows = await this.db
      .select({
        band: studioBlockGrants.sourceBand,
        version: studioBlockGrants.sourceVersion,
        blocks: studioBlockGrants.blocks,
      })
      .from(studioBlockGrants)
      .where(
        and(
          eq(studioBlockGrants.userId, userId),
          eq(studioBlockGrants.audience, audience),
          isNotNull(studioBlockGrants.sourceBand),
        ),
      )
    return rows.flatMap((row) =>
      row.band ? [{ band: row.band, version: row.version, blocks: row.blocks }] : [],
    )
  }

  async freezeBandGrants(
    owner: Pick<LearningOwner, 'userId' | 'accountId'>,
    audience: CourseAudience,
    grants: readonly StudioBandGrant[],
    context?: LearningCreationContext,
  ): Promise<void> {
    const captured = structuredClone({ owner, audience, grants })
    if (!captured.grants.length) return
    const save = async (tx: Pick<Database, 'insert'>) => {
      await tx
        .insert(studioBlockGrants)
        .values(
          captured.grants.map((grant) => ({
            id: randomUUID(),
            userId: captured.owner.userId,
            audience: captured.audience,
            courseId: null,
            sourceBand: grant.band,
            sourceVersion: grant.version,
            blocks: grant.blocks,
            grantedAt: new Date(),
          })),
        )
        .onConflictDoUpdate({
          target: [
            studioBlockGrants.userId,
            studioBlockGrants.audience,
            studioBlockGrants.sourceBand,
            studioBlockGrants.sourceVersion,
          ],
          set: {
            blocks: sql<
              string[]
            >`(select coalesce(jsonb_agg(distinct value), '[]'::jsonb) from jsonb_array_elements_text(${studioBlockGrants.blocks} || excluded.blocks) as items(value))`,
          },
        })
    }
    if (captured.audience === 'adult') {
      if (
        context?.identity.kind !== 'adult_account' ||
        context.identity.accountId !== captured.owner.userId ||
        captured.owner.accountId !== captured.owner.userId
      )
        throw new ForbiddenError('Use a conta atual para receber os blocos.')
      // A âncora e a primeira concessão nascem juntas. Histórico sem origem continua recusado.
      return withPrivateLearningStorage(() =>
        withLearningStorageWrite(
          this.db,
          context.storage,
          this.clock,
          async (tx, _identity, _at, budget) => {
            await qualifyCreationSubjectGeneration(tx, context, true, budget, 'curriculum')
            await budget()
            await save(tx)
            context.assertCurrent()
          },
        ),
      )
    }
    await this.db.transaction(async (tx) => {
      await lockLearningOwner(tx, { ...captured.owner, subjectKind: 'learner_profile' })
      if (await hasLearnerProfileErasureFence(tx, captured.owner.userId))
        throw new ForbiddenError('Este perfil foi excluído.')
      const [canonical] = await tx
        .select({ deletedAt: canonicalLearnerProfiles.deletedAt })
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, captured.owner.userId))
        .limit(1)
      if (canonical?.deletedAt) throw new ForbiddenError('Este perfil foi excluído.')
      await save(tx)
    })
  }

  async freezeGrants(
    owner: Pick<LearningOwner, 'userId' | 'accountId'>,
    audience: CourseAudience,
    grants: readonly StudioBlockGrant[],
  ): Promise<void> {
    const capturedOwner = { userId: owner.userId, accountId: owner.accountId }
    const capturedGrants = structuredClone(grants)
    if (capturedGrants.length === 0) return
    await this.db.transaction(async (tx) => {
      // Same account → creation-quota order as award/purge; no policy or catalog lock.
      await lockLearningOwner(tx, capturedOwner)
      await new DrizzleStudioUnlockRepository(tx).saveGrants(
        capturedOwner.userId,
        audience,
        capturedGrants,
      )
    })
  }

  async listGrants(userId: string, audience: CourseAudience): Promise<StudioBlockGrant[]> {
    const rows = await this.db
      .select({ courseId: studioBlockGrants.courseId, blocks: studioBlockGrants.blocks })
      .from(studioBlockGrants)
      .where(
        and(
          eq(studioBlockGrants.userId, userId),
          eq(studioBlockGrants.audience, audience),
          isNotNull(studioBlockGrants.courseId),
        ),
      )
    return rows.flatMap((row) =>
      row.courseId
        ? [
            {
              courseId: row.courseId,
              blocks: Array.isArray(row.blocks) ? row.blocks : [],
            },
          ]
        : [],
    )
  }

  async saveGrants(
    userId: string,
    audience: CourseAudience,
    grants: readonly StudioBlockGrant[],
  ): Promise<void> {
    if (grants.length === 0) return
    const now = new Date()
    // O service resolve a união para evitar escritas inúteis, mas duas leituras concorrentes
    // podem partir de snapshots diferentes. O UPSERT faz a união FINAL no banco para que um
    // escritor atrasado nunca remova o bloco salvo por outra requisição.
    const unionedBlocks = sql<string[]>`(
      select coalesce(
        jsonb_agg(deduplicated.value order by deduplicated.first_ordinality),
        '[]'::jsonb
      )
      from (
        select expanded.value, min(expanded.ordinality) as first_ordinality
        from jsonb_array_elements_text(
          ${studioBlockGrants.blocks} || excluded.blocks
        ) with ordinality as expanded(value, ordinality)
        group by expanded.value
      ) as deduplicated
    )`
    await this.db
      .insert(studioBlockGrants)
      .values(
        grants.map((grant) => ({
          id: randomUUID(),
          userId,
          audience,
          courseId: grant.courseId,
          blocks: grant.blocks,
          grantedAt: now,
        })),
      )
      .onConflictDoUpdate({
        target: [studioBlockGrants.userId, studioBlockGrants.audience, studioBlockGrants.courseId],
        set: { blocks: unionedBlocks, grantedAt: now },
      })
  }
}
