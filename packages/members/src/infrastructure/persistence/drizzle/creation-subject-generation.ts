import { SchoolOriginProfileNotAdmittedError } from '../../../domain/creations/creation.errors'
import { CreationSubjectGenerationConflictError } from '../../../domain/creations/creation-subject-generation.errors'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import {
  insertCreationSubjectGenerationOn,
  readCreationSubjectGenerationOn,
} from './creation-subject-generation-sql'
import type { Database } from './db'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import type { LearningStorageSqlBudget } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  hasLegacyInstitutionalCreationHistoryOn,
  hasUnanchoredSubjectHistoryOn,
} from './unanchored-subject-history'

/** Chamar depois de conta/perfil/quota em escrita; leitura não cria/adota âncoras ou perfis. */
export async function qualifyCreationSubjectGeneration(
  tx: Pick<Database, 'execute'>,
  context: LearningCreationContext,
  write: boolean,
  budget: LearningStorageSqlBudget,
) {
  context.assertCurrent()
  const identity = context.identity,
    owner = learningSubjectCoordinates(identity),
    birth = context.authCreatedAtUTC6,
    beforeSql = async () => {
      context.assertCurrent()
      await budget()
      context.assertCurrent()
    }
  const row = await readCreationSubjectGenerationOn(tx, identity, beforeSql)
  if (
    identity.kind === 'learner_profile' &&
    identity.creatorAccountSnapshotId === null &&
    (await hasLegacyInstitutionalCreationHistoryOn(tx, identity.profileId, beforeSql))
  )
    throw new CreationSubjectGenerationConflictError()
  const fingerprint =
    identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null
      ? institutionalProfileProvenance(identity, birth).institutionOriginSha256
      : null
  if (row) {
    if (
      row.origin !== owner.accountId ||
      row.birth !== birth ||
      row.hashValid !== true ||
      row.institutionFingerprint !== fingerprint
    )
      throw new CreationSubjectGenerationConflictError()
    context.assertCurrent()
    return
  }
  // Revisão do C3b: o contexto que nunca admite (a casa do perfil assumido da escola) só grava
  // sobre a âncora que já existe. Sem ela, recusa como sem admissão; este caminho segue como
  // leitura (write=false) e nunca cria a âncora, nem dentro da transação do gravador.
  if (context.requiresPriorAdmission) throw new SchoolOriginProfileNotAdmittedError()
  // A primeira âncora é posterior à verificação em ambos os modos. Uma âncora de
  // criações não pode servir para adotar carteira/conquistas/estado privado antigos.
  if (await hasUnanchoredSubjectHistoryOn(tx, identity, beforeSql))
    throw new CreationSubjectGenerationConflictError()
  if (write) {
    await insertCreationSubjectGenerationOn(
      tx,
      {
        identity,
        authCreatedAtUTC6: birth,
        sourceFrameSha256: context.sourceFrameSha256,
        acceptedAt: new Date(context.assertCurrent()),
      },
      beforeSql,
    )
    const inserted = await readCreationSubjectGenerationOn(tx, identity, beforeSql)
    if (
      !inserted ||
      inserted.origin !== owner.accountId ||
      inserted.birth !== birth ||
      inserted.hashValid !== true ||
      inserted.institutionFingerprint !== fingerprint
    )
      throw new CreationSubjectGenerationConflictError()
  }
  context.assertCurrent()
}
