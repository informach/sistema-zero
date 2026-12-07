import { ADULT_AGE_BAND, type AgeBand } from '@sistemazero/core/age-bands'
import {
  bandTools,
  type CreatorCapability,
  isCreatorCapability,
  learnerToolsView,
} from '@sistemazero/core/creator-tools'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import type {
  LearnerToolsRepository,
  ToolPolicyRepository,
} from '../../../domain/creator-tools/tool-access'
import type { Database } from './db'
import { learnerBandSnapshots } from './learner-band.schema'
import { ageBandToolPolicy, kidsJourneyEarned, learnerRetainedCapabilities } from './schema'

/** Trilhas por faixa (T8): a política das faixas e o que cada criança já tem. */
export class DrizzleToolAccessRepository implements ToolPolicyRepository, LearnerToolsRepository {
  constructor(private readonly db: Pick<Database, 'select' | 'insert' | 'execute'>) {}

  async policy(): Promise<Map<AgeBand, CreatorCapability[]>> {
    const rows = await this.db.select().from(ageBandToolPolicy)
    return new Map(rows.map((row) => [row.band, row.capabilities.filter(isCreatorCapability)]))
  }

  async save(band: AgeBand, capabilities: readonly CreatorCapability[], actorId: string) {
    const values = { capabilities: [...capabilities], updatedBy: actorId, updatedAt: new Date() }
    await this.db
      .insert(ageBandToolPolicy)
      .values({ band, ...values })
      .onConflictDoUpdate({ target: ageBandToolPolicy.band, set: values })
  }

  async retained(profileId: string): Promise<CreatorCapability[]> {
    const rows = await this.db
      .select({ capability: learnerRetainedCapabilities.capability })
      .from(learnerRetainedCapabilities)
      .where(eq(learnerRetainedCapabilities.profileId, profileId))
    return rows.map((row) => row.capability)
  }

  async retain(profileId: string, band: AgeBand, capabilities: readonly CreatorCapability[]) {
    if (capabilities.length === 0) return
    const values = sql.join(
      capabilities.map(
        (capability) => sql`(${profileId}::uuid, ${capability}::text, ${band}::text)`,
      ),
      sql`, `,
    )
    await this.db.execute(sql`
      insert into members.learner_retained_capabilities (profile_id, capability, band)
      select v.profile_id, v.capability, v.band from (values ${values}) as v(profile_id, capability, band)
      where not exists (
          select 1 from members.learner_profile_erasure_fences f where f.profile_id = v.profile_id)
        and not exists (
          select 1 from members.canonical_learner_profiles c
          where c.profile_id = v.profile_id and c.deleted_at is not null)
      on conflict (profile_id, capability) do nothing`)
  }

  async legacyJourney(profileId: string): Promise<CreatorCapability[]> {
    const [row] = await this.db
      .select({ capabilities: kidsJourneyEarned.capabilities })
      .from(kidsJourneyEarned)
      .where(eq(kidsJourneyEarned.userId, profileId))
    return (row?.capabilities ?? []).filter(isCreatorCapability)
  }
}

/**
 * Trilhas por faixa (T8): as ferramentas de quem aprende lidas dentro de uma transação, sem chamar o
 * Auth nem as escolas: a faixa é a do retrato guardado (`learner_band_snapshots`). Para as leituras
 * que não podem sair do banco no meio da transação (as missões). A equipe tem todas.
 */
export async function learnerToolCapabilitiesOn(
  db: Pick<Database, 'select' | 'insert' | 'execute'>,
  identity: LearningStorageIdentity,
  privileged: boolean,
): Promise<readonly CreatorCapability[]> {
  const repository = new DrizzleToolAccessRepository(db)
  const policy = await repository.policy()
  if (privileged || identity.kind === 'adult_account') return bandTools(policy, ADULT_AGE_BAND)
  const [snapshot] = await db
    .select({ band: learnerBandSnapshots.band })
    .from(learnerBandSnapshots)
    .where(eq(learnerBandSnapshots.profileId, identity.profileId))
  const [retained, legacyJourney] = await Promise.all([
    repository.retained(identity.profileId),
    repository.legacyJourney(identity.profileId),
  ])
  return learnerToolsView({ band: snapshot?.band ?? null, policy, retained, legacyJourney })
    .capabilities
}
