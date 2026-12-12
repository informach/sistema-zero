import { ADULT_AGE_BAND, AGE_BANDS, type AgeBand, ageBandIndex } from '@sistemazero/core/age-bands'
import {
  CREATOR_CAPABILITIES,
  type CreatorCapability,
  isCreatorCapability,
  learnerToolsView,
} from '@sistemazero/core/creator-tools'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { BandAuthoringError } from '../../../domain/band-authoring/band-authoring'
import type {
  LearnerToolsRepository,
  ToolPolicyRepository,
} from '../../../domain/creator-tools/tool-access'
import type { Database } from './db'
import { learnerBandSnapshots } from './learner-band.schema'
import {
  adultJourneyGrants,
  ageBandToolPolicy,
  ageBandToolPolicyHistory,
  learnerLegacyJourneyCapabilities,
  learnerRetainedCapabilities,
} from './schema'

/**
 * Trilhas por faixa (T8): a política das faixas e o que cada pessoa já tem. `beforeSql` rearma o
 * orçamento de quem lê dentro de uma transação, imediatamente antes de cada consulta.
 */
export class DrizzleToolAccessRepository implements ToolPolicyRepository, LearnerToolsRepository {
  constructor(
    private readonly db: Pick<Database, 'select' | 'insert' | 'execute'>,
    private readonly beforeSql: () => Promise<void> = async () => {},
  ) {}

  async policy(): Promise<Map<AgeBand, CreatorCapability[]>> {
    await this.beforeSql()
    const rows = await this.db.select().from(ageBandToolPolicy)
    return new Map(rows.map((row) => [row.band, row.capabilities.filter(isCreatorCapability)]))
  }

  async entries() {
    return this.db
      .select({
        band: ageBandToolPolicy.band,
        capabilities: ageBandToolPolicy.capabilities,
        revision: sql<string>`to_char(${ageBandToolPolicy.updatedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(ageBandToolPolicy)
  }

  async history(band: AgeBand) {
    const rows = await this.db.execute<{
      capabilities: CreatorCapability[]
      actorId: string
      revision: string
    }>(sql`
      select capabilities, updated_by as "actorId", to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as revision
      from ${ageBandToolPolicyHistory} where band = ${band} order by updated_at desc limit 20`)
    return [...rows]
  }

  async save(
    band: AgeBand,
    capabilities: readonly CreatorCapability[],
    actorId: string,
    expectedRevision: string | null,
  ) {
    const rows = await this.db.execute<{ capabilities: CreatorCapability[]; revision: string }>(sql`
      with accepted as (
        insert into members.age_band_tool_policy as current (band, capabilities, updated_by, updated_at)
        select ${band}, ${JSON.stringify(capabilities)}::jsonb, ${actorId}::uuid, clock_timestamp()
        where ${expectedRevision}::timestamptz is null or exists (
          select 1 from members.age_band_tool_policy where band = ${band} and updated_at = ${expectedRevision}::timestamptz)
        on conflict (band) do update set capabilities = excluded.capabilities, updated_by = excluded.updated_by,
          updated_at = greatest(clock_timestamp(), current.updated_at + interval '1 microsecond')
        where current.updated_at = ${expectedRevision}::timestamptz
        returning band, capabilities, updated_by, updated_at
      ), recorded as (
        insert into members.age_band_tool_policy_history (band, capabilities, updated_by, updated_at)
        select band, capabilities, updated_by, updated_at from accepted returning id
      ) select capabilities, to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as revision
        from accepted where exists (select 1 from recorded)`)
    if (rows.length !== 1)
      throw new BandAuthoringError(
        'BAND_AUTHORING_CONFLICT',
        'Outra pessoa alterou esta faixa. Abra os recursos novamente antes de salvar.',
      )
    return rows[0]!
  }

  async retained(profileId: string, ageBand: AgeBand | null): Promise<CreatorCapability[]> {
    // Sem a faixa da idade, nada guardado vale (proteção do menor, 07/12/2026).
    if (ageBand === null) return []
    await this.beforeSql()
    const rows = await this.db
      .select({ capability: learnerRetainedCapabilities.capability })
      .from(learnerRetainedCapabilities)
      .where(
        and(
          eq(learnerRetainedCapabilities.profileId, profileId),
          inArray(learnerRetainedCapabilities.band, AGE_BANDS.slice(0, ageBandIndex(ageBand) + 1)),
        ),
      )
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

  /** O que a Jornada tinha dado, congelado na `0300_legacy_journey_tools` (nunca o `kids_journey_earned` vivo). */
  async legacyJourney(profileId: string): Promise<CreatorCapability[]> {
    await this.beforeSql()
    const rows = await this.db
      .select({ capability: learnerLegacyJourneyCapabilities.capability })
      .from(learnerLegacyJourneyCapabilities)
      .where(eq(learnerLegacyJourneyCapabilities.profileId, profileId))
    return rows.map((row) => row.capability).filter(isCreatorCapability)
  }

  /** Lote FA: o que a Jornada adulta deu à conta (só leitura: nada grava mais nesta tabela). */
  async adultGranted(userId: string): Promise<CreatorCapability[]> {
    await this.beforeSql()
    const rows = await this.db
      .select({ capability: adultJourneyGrants.capability })
      .from(adultJourneyGrants)
      .where(eq(adultJourneyGrants.userId, userId))
    return rows.map((row) => row.capability).filter(isCreatorCapability)
  }
}

/**
 * Trilhas por faixa (T8): as ferramentas de quem aprende lidas dentro de uma transação, sem chamar o
 * Auth nem as escolas: a faixa da criança é a do retrato guardado (`learner_band_snapshots`). Para
 * as leituras que não podem sair do banco no meio da transação (as missões e a reserva da ferramenta
 * livre). O Zappy pela faixa só com a faixa da idade do retrato (`age_band`). A mesma regra do `ToolAccessService` (`learnerToolsView`): o adulto é Realizador ∪ o que
 * a Jornada adulta já tinha dado (lote FA). A equipe tem todas.
 */
export async function learnerToolCapabilitiesOn(
  db: Pick<Database, 'select' | 'insert' | 'execute'>,
  identity: LearningStorageIdentity,
  privileged: boolean,
  beforeSql: () => Promise<void> = async () => {},
  adultSelfAccountId: string | null = null,
): Promise<readonly CreatorCapability[]> {
  // A equipe vê tudo, sem passar pela política editável do Realizador.
  if (privileged) return CREATOR_CAPABILITIES
  const repository = new DrizzleToolAccessRepository(db, beforeSql)
  const policy = await repository.policy()
  const adultCapabilities = async (accountId: string, profileId?: string) => {
    const retained = profileId ? await repository.retained(profileId, ADULT_AGE_BAND) : []
    const legacyProfile = profileId ? await repository.legacyJourney(profileId) : []
    return learnerToolsView({
      band: ADULT_AGE_BAND,
      ageBand: ADULT_AGE_BAND,
      policy,
      retained,
      legacyJourney: [
        ...new Set([...legacyProfile, ...(await repository.adultGranted(accountId))]),
      ],
    }).capabilities
  }
  if (identity.kind === 'adult_account') return adultCapabilities(identity.accountId)
  if (adultSelfAccountId !== null) return adultCapabilities(adultSelfAccountId, identity.profileId)
  await beforeSql()
  const [snapshot] = await db
    .select({ band: learnerBandSnapshots.band, ageBand: learnerBandSnapshots.ageBand })
    .from(learnerBandSnapshots)
    .where(eq(learnerBandSnapshots.profileId, identity.profileId))
  const retained = await repository.retained(identity.profileId, snapshot?.ageBand ?? null)
  const legacyJourney = await repository.legacyJourney(identity.profileId)
  return learnerToolsView({
    band: snapshot?.band ?? null,
    ageBand: snapshot?.ageBand ?? null,
    policy,
    retained,
    legacyJourney,
  }).capabilities
}
