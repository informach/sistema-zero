import type { InstitutionalProfileAdmissionCommand } from '@sistemazero/core/profile-admission/institutional-admission'
import { sql } from 'drizzle-orm'
import { CreationHistoryUnavailableError } from '../../../domain/creations/creation-history'
import { KidsJourneyInitializingError } from '../../../domain/kids-journey/kids-journey.errors'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import type { InstitutionalFamilyAdmissionStore } from '../../../domain/ports/institutional-family-admission.port'
import {
  INSTITUTIONAL_ADMISSION_DOMAINS,
  InstitutionalFamilyAdmissionContext,
} from '../../../domain/school-access/institutional-family-admission-context'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import { readCreationSourceState } from './creation-source-control'
import { readCreationSubjectGenerationOn } from './creation-subject-generation-sql'
import type { Database } from './db'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import { initializeQualifiedKidsProfileOn } from './kids-journey.repository'
import type { LearningStorageSqlBudget } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { initializeEmptySubjectDomainOn } from './subject-domain-origin'
import {
  hasLegacyInstitutionalCreationHistoryOn,
  hasUnanchoredSubjectHistoryOn,
} from './unanchored-subject-history'

/**
 * A admissão do perfil que a família assumiu da escola (C3): o mesmo perfil, com a origem
 * institucional original e a conta criadora nula, nasce (ou já está) no armazenamento canônico.
 * Faz o mesmo que a admissão do crachá (`DrizzleSchoolLearningAdmissionRepository`), na mesma
 * ordem de travas (perfil → quota → origem das criações → domínios → gamificação → política):
 * o registro canônico, a âncora da geração, os cinco recibos dos domínios vazios e a Jornada Kids.
 * Repetir devolve o mesmo resultado. O crachá que admitiu antes deixa tudo pronto e esta admissão
 * só confere. Recusa (conflito) a geração divergente, a origem de outra matrícula, o histórico V1
 * de arquivos e os fatos sem âncora: nada é adotado pela dona de agora. A conta que assumiu nunca
 * entra nos fatos. Uma transação só, até 2 s (o prazo do contexto).
 */
export async function materializeInstitutionalFamilyAdmission(
  db: Database,
  input: unknown,
  clock: () => Date,
): Promise<{ policyVersion: number }> {
  const context = InstitutionalFamilyAdmissionContext.capture(input, clock),
    identity = context.identity,
    birth = context.authCreatedAtUTC6,
    fingerprint = institutionalProfileProvenance(identity, birth).institutionOriginSha256
  return withPrivateLearningStorage(() =>
    db.transaction(async (tx) => {
      let deadline = Date.parse(context.validUntil)
      const budget: LearningStorageSqlBudget = async (validUntil) => {
          if (validUntil !== undefined) deadline = Math.min(deadline, Date.parse(validUntil))
          const remaining = Math.max(1, Math.ceil(deadline - context.assertCurrent()))
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
          context.assertCurrent()
        },
        beforeSql = () => budget()
      // Perfil → quota (sem conta criadora) e o registro canônico com a origem da matrícula.
      await lockCanonicalLearnerProfile(
        tx,
        { ...identity, authCreatedAtUTC6: birth },
        new Date(context.assertCurrent()),
        beforeSql,
      )
      if (await hasLegacyInstitutionalCreationHistoryOn(tx, identity.profileId, beforeSql))
        throw new LearnerProfileConflictError()
      const generation = await readCreationSubjectGenerationOn(tx, identity, beforeSql)
      if (
        generation &&
        (generation.origin !== null ||
          generation.birth !== birth ||
          generation.hashValid !== true ||
          generation.institutionFingerprint !== fingerprint)
      )
        throw new LearnerProfileConflictError()
      if (!generation && (await hasUnanchoredSubjectHistoryOn(tx, identity, beforeSql)))
        throw new LearnerProfileConflictError()
      // Como na admissão do crachá: a linha da fonte em FOR SHARE; o estado congelado fecha a origem.
      const state = await readCreationSourceState(tx, { beforeSql }, 'share')
      if (state.mode === 'frozen') throw new CreationHistoryUnavailableError()
      for (const domain of INSTITUTIONAL_ADMISSION_DOMAINS)
        await initializeEmptySubjectDomainOn(tx, context, domain, budget)
      const policyVersion = await initializeQualifiedKidsProfileOn(
        tx,
        { userId: identity.profileId, accountId: null },
        beforeSql,
      )
      context.assertCurrent()
      return { policyVersion }
    }),
  )
}

export class DrizzleInstitutionalFamilyAdmissionRepository
  implements InstitutionalFamilyAdmissionStore
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  /** A política em preparação devolve `null` (o Auth tenta de novo); o resto sobe. */
  async initialize(command: InstitutionalProfileAdmissionCommand) {
    try {
      return await materializeInstitutionalFamilyAdmission(this.db, command, this.clock)
    } catch (error) {
      if (error instanceof KidsJourneyInitializingError) return null
      throw error
    }
  }
}
