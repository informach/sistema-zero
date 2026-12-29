import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import { readCreationSubjectGenerationOn } from './creation-subject-generation-sql'
import type { Database } from './db'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import { readSubjectDomainOriginByKeyOn } from './subject-domain-origin'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * C3b (Sistema Zero Escola): o perfil de origem institucional já foi admitido no Members (C3 ou
 * crachá)? O registro canônico vivo com a conta criadora nula e a mesma impressão da escola, a
 * âncora da geração exata e o recibo do domínio das criações com a mesma chave. Só lê, na
 * transação do chamador: a leitura própria (`DrizzleSchoolOriginAdmissionReader`) e, na revisão
 * do C3b, a transação do gravador de casa, sob as travas dele (o registro do perfil já está
 * travado pela escrita).
 */
export async function readSchoolOriginAdmissionOn(
  tx: Tx,
  input: { identity: LearningStorageIdentity; authCreatedAtUTC6: string | undefined },
  window: { before: () => Promise<void>; after: () => void },
): Promise<boolean> {
  const identity = input.identity,
    birth = input.authCreatedAtUTC6
  if (identity.kind !== 'learner_profile' || identity.creatorAccountSnapshotId !== null || !birth)
    return false
  const fingerprint = institutionalProfileProvenance(identity, birth).institutionOriginSha256
  await window.before()
  const [profile] = await tx
    .select({
      creator: canonicalLearnerProfiles.creatorAccountSnapshotId,
      fingerprint: canonicalLearnerProfiles.institutionOriginSha256,
      deletedAt: canonicalLearnerProfiles.deletedAt,
    })
    .from(canonicalLearnerProfiles)
    .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
    .limit(1)
  window.after()
  if (
    !profile ||
    profile.deletedAt !== null ||
    profile.creator !== null ||
    profile.fingerprint !== fingerprint
  )
    return false
  const anchor = await readCreationSubjectGenerationOn(tx, identity, window.before)
  window.after()
  if (
    !anchor ||
    anchor.origin !== null ||
    anchor.birth !== birth ||
    anchor.hashValid !== true ||
    anchor.institutionFingerprint !== fingerprint
  )
    return false
  // A chave inteira do recibo (sujeito, origem e geração) é conferida pelo próprio leitor.
  const receipt = await readSubjectDomainOriginByKeyOn(
    tx,
    { identity, authCreatedAtUTC6: birth, domain: 'creations' },
    window,
  )
  return receipt !== null
}
