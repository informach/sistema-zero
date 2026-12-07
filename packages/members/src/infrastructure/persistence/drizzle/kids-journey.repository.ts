import { createHash } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type FamilyLearnerMaterializationCommand,
  FamilyLearnerMaterializationCommandSchema,
} from '@sistemazero/core/profile-admission'
import type { LearnerMaterializationV2Command } from '@sistemazero/core/profile-admission/materialization-v2'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import { ProfileAdmissionInstitutionalOriginError } from '../../../domain/kids-journey/kids-journey.errors'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import {
  KIDS_PROFILE_REGISTRY_VERSION,
  type KidsJourneyOwner,
  type KidsJourneyRepository,
} from '../../../domain/ports/kids-journey-repository.port'
import { creationProfileOrigins } from './creation-profile-origin.schema'
import type { Database } from './db'
import { institutionalProfileOriginOn } from './institutional-subject-origin'
import { materializeLearnerV2 } from './learner-materialization-v2'
import { lockLearningOwner } from './learning-owner-lock'
import {
  canonicalLearnerProfiles,
  gamificationProfiles,
  kidsJourneyEarned,
  learnerMaterializationOperations,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const OwnerSchema = z.strictObject({
  userId: IdentityUuidSchema,
  accountId: IdentityUuidSchema.nullable(),
})

function hash(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

/**
 * Lote FC2 (07/12/2026): a admissão grava só o REGISTRO do perfil (a linha em
 * `kids_journey_earned`), sem a política da Jornada Kids publicada. As ferramentas vêm do
 * `ToolAccessService` (faixa ∪ o que a migração 0300 congelou), nunca desta linha: o perfil novo
 * nasce vazio (`noob`, sem capacidades nem acessos, `policy_version` = o número do registro, o
 * mesmo do recibo) e a linha que já existe não muda (é histórico). Recusa o perfil de outra conta (o
 * registro ou o perfil de gamificação Kids com outra dona) com `LearnerProfileConflictError` (409). O chamador segura as
 * travas do sujeito; aqui entra só a trava da gamificação do perfil (a mesma ordem de antes).
 */
export async function registerKidsProfileOn(
  tx: Transaction,
  inputOwner: KidsJourneyOwner,
  beforeSql: () => Promise<void> = async () => {},
): Promise<void> {
  const owner = OwnerSchema.parse(inputOwner)
  await beforeSql()
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${owner.userId}`},0))`,
  )
  await beforeSql()
  const [binding] = await tx
    .select({ accountId: gamificationProfiles.accountId })
    .from(gamificationProfiles)
    .where(
      and(eq(gamificationProfiles.userId, owner.userId), eq(gamificationProfiles.audience, 'kids')),
    )
  await beforeSql()
  const [registered] = await tx
    .select({ accountId: kidsJourneyEarned.accountId })
    .from(kidsJourneyEarned)
    .where(eq(kidsJourneyEarned.userId, owner.userId))
  if (
    (binding && binding.accountId !== owner.accountId) ||
    (registered && registered.accountId !== owner.accountId)
  )
    // 409 tipado (`LEARNER_PROFILE_CONFLICT`): o Auth encerra a admissão em vez de repetir um 500.
    throw new LearnerProfileConflictError()
  if (registered) return
  await beforeSql()
  const origin = await institutionalProfileOriginOn(tx, owner.userId, owner.accountId)
  await beforeSql()
  await tx
    .insert(kidsJourneyEarned)
    .values({
      ...origin,
      ...owner,
      level: 'noob',
      capabilities: [],
      entryTiers: [],
      expandedTiers: [],
      rewardTiers: [],
      policyVersion: KIDS_PROFILE_REGISTRY_VERSION,
      updatedAt: new Date(),
    })
    .onConflictDoNothing()
}

/**
 * O registro dos perfis Kids (a linha da admissão em `kids_journey_earned`): dono e conta de cada
 * perfil pedido que foi admitido. Só identidade; não lê a Jornada nem autoriza sessão.
 */
export async function readKidsRegistryOwners(
  db: Pick<Database, 'select'>,
  inputProfileIds: readonly string[],
  beforeSql: () => Promise<void> = async () => {},
): Promise<readonly KidsJourneyOwner[]> {
  const profileIds = z.array(IdentityUuidSchema).max(200).parse(inputProfileIds)
  if (!profileIds.length) return []
  await beforeSql()
  return db
    .select({ userId: kidsJourneyEarned.userId, accountId: kidsJourneyEarned.accountId })
    .from(kidsJourneyEarned)
    .where(inArray(kidsJourneyEarned.userId, profileIds))
    .orderBy(asc(kidsJourneyEarned.userId))
}

export class DrizzleKidsJourneyRepository implements KidsJourneyRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async initializeProfile(inputOwner: KidsJourneyOwner) {
    const owner = OwnerSchema.parse(inputOwner)
    return this.materialize(owner)
  }

  async initializeLearnerV2(input: LearnerMaterializationV2Command) {
    return materializeLearnerV2(this.db, input, this.clock, registerKidsProfileOn)
  }

  /** V1 é somente recibo histórico: ausência/pending não autoriza qualquer efeito novo. */
  async initializeLearner(input: FamilyLearnerMaterializationCommand) {
    const command = FamilyLearnerMaterializationCommandSchema.parse(input),
      requestHash = hash({ purpose: 'learner_materialization', command })
    return this.db.transaction(
      async (tx) => {
        const [previous] = await tx
          .select()
          .from(learnerMaterializationOperations)
          .where(eq(learnerMaterializationOperations.id, command.operationId))
        if (!previous) return null
        if (
          previous.requestHash !== requestHash ||
          previous.profileId !== command.learner.profileId
        )
          throw new LearnerProfileConflictError()
        if (!previous.completedAt || !previous.firstPolicyVersion) return null
        return { version: previous.firstPolicyVersion }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  private async materialize(owner: KidsJourneyOwner) {
    return this.db.transaction(async (tx) => {
      try {
        await lockLearningOwner(tx, owner)
        const [canonical] = await tx
          .select({
            profileId: canonicalLearnerProfiles.profileId,
            creatorAccountSnapshotId: canonicalLearnerProfiles.creatorAccountSnapshotId,
          })
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, owner.userId))
        // Revisão do C3: o perfil com a origem da escola nunca é admitido pela conta (um Auth antigo
        // numa implantação dividida gravaria o registro na conta da família). Recusa tipada antes de
        // qualquer escrita; o perfil da família já canônico segue no 202 de sempre.
        if (canonical?.creatorAccountSnapshotId === null)
          throw new ProfileAdmissionInstitutionalOriginError()
        if (canonical) return null
        const [origin] = await tx
          .select({ origin: creationProfileOrigins.origin })
          .from(creationProfileOrigins)
          .where(eq(creationProfileOrigins.profileId, owner.userId))
        if (origin?.origin === 'institutional') throw new ProfileAdmissionInstitutionalOriginError()
      } catch (error) {
        if (error instanceof ForbiddenError) return null
        throw error
      }
      await registerKidsProfileOn(tx, owner)
      return { version: KIDS_PROFILE_REGISTRY_VERSION }
    })
  }

  async listOwners(inputProfileIds: readonly string[]): Promise<readonly KidsJourneyOwner[]> {
    return readKidsRegistryOwners(this.db, inputProfileIds)
  }
}
