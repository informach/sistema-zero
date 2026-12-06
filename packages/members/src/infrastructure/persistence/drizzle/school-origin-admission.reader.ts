import { eq } from 'drizzle-orm'
import { SchoolOriginProfileNotAdmittedError } from '../../../domain/creations/creation.errors'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { SchoolOriginAdmissionReader } from '../../../domain/ports/school-origin-admission.port'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import { readCreationSubjectGenerationOn } from './creation-subject-generation-sql'
import type { Database } from './db'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import { withLearningStorageRead } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { readSubjectDomainOriginOn } from './subject-domain-origin'

/**
 * C3b (Sistema Zero Escola): confere, numa leitura só, que o perfil de origem institucional já foi
 * admitido (C3 ou crachá): o registro canônico vivo com a conta criadora nula e a mesma impressão
 * da escola, a âncora da geração exata e o recibo do domínio das criações com a mesma chave. Não
 * trava, não escreve e não adota nada: quem grava confere de novo sob as travas do gravador.
 */
export class DrizzleSchoolOriginAdmissionReader implements SchoolOriginAdmissionReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async assertAdmitted(context: LearningCreationContext) {
    if (!(context instanceof LearningCreationContext))
      throw new SchoolOriginProfileNotAdmittedError()
    const identity = context.identity
    if (identity.kind !== 'learner_profile' || identity.creatorAccountSnapshotId !== null)
      throw new SchoolOriginProfileNotAdmittedError()
    const birth = context.authCreatedAtUTC6,
      fingerprint = institutionalProfileProvenance(identity, birth).institutionOriginSha256
    const admitted = await withPrivateLearningStorage(() =>
      withLearningStorageRead(this.db, context.storage, this.clock, async (tx, _owner, budget) => {
        const beforeSql = async () => {
          context.assertCurrent()
          await budget(context.validUntil)
          context.assertCurrent()
        }
        await beforeSql()
        const [profile] = await tx
          .select({
            creator: canonicalLearnerProfiles.creatorAccountSnapshotId,
            fingerprint: canonicalLearnerProfiles.institutionOriginSha256,
            deletedAt: canonicalLearnerProfiles.deletedAt,
          })
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
          .limit(1)
        if (
          !profile ||
          profile.deletedAt !== null ||
          profile.creator !== null ||
          profile.fingerprint !== fingerprint
        )
          return false
        const anchor = await readCreationSubjectGenerationOn(tx, identity, beforeSql)
        if (
          !anchor ||
          anchor.origin !== null ||
          anchor.birth !== birth ||
          anchor.hashValid !== true ||
          anchor.institutionFingerprint !== fingerprint
        )
          return false
        // A chave inteira do recibo (sujeito, origem e geração) é conferida pelo próprio leitor.
        const receipt = await readSubjectDomainOriginOn(tx, context, 'creations', budget)
        context.assertCurrent()
        return receipt !== null
      }),
    )
    if (!admitted) throw new SchoolOriginProfileNotAdmittedError()
    context.assertCurrent()
  }
}
