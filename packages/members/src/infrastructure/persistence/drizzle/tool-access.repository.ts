import { ADULT_AGE_BAND, type AgeBand } from '@sistemazero/core/age-bands'
import {
  bandTools,
  CREATOR_CAPABILITIES,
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
import {
  ageBandToolPolicy,
  learnerLegacyJourneyCapabilities,
  learnerRetainedCapabilities,
} from './schema'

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

  /** O que a Jornada tinha dado, congelado na migração 0295 (nunca o `kids_journey_earned` vivo). */
  async legacyJourney(profileId: string): Promise<CreatorCapability[]> {
    const rows = await this.db
      .select({ capability: learnerLegacyJourneyCapabilities.capability })
      .from(learnerLegacyJourneyCapabilities)
      .where(eq(learnerLegacyJourneyCapabilities.profileId, profileId))
    return rows.map((row) => row.capability).filter(isCreatorCapability)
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
  // A equipe vê tudo, sem passar pela política editável do Realizador.
  if (privileged) return CREATOR_CAPABILITIES
  const repository = new DrizzleToolAccessRepository(db)
  const policy = await repository.policy()
  if (identity.kind === 'adult_account') return bandTools(policy, ADULT_AGE_BAND)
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
