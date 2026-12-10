import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'
import { SchoolOriginProfileNotAdmittedError } from '../../../domain/creations/creation.errors'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { SchoolOriginAdmissionReader } from '../../../domain/ports/school-origin-admission.port'
import type { Database } from './db'
import { withLearningStorageRead } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { readSchoolOriginAdmissionOn } from './school-origin-admission-sql'

/**
 * C3b (Sistema Zero Escola): confere, numa leitura só, que o perfil de origem institucional já foi
 * admitido (C3 ou crachá): o registro canônico vivo com a conta criadora nula e a mesma impressão
 * da escola, a âncora da geração exata e o recibo do domínio das criações com a mesma chave
 * (`readSchoolOriginAdmissionOn`). Não trava, não escreve e não adota nada: quem grava confere de
 * novo sob as travas do gravador (revisão do C3b).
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
    const admitted = await withPrivateLearningStorage(() =>
      withLearningStorageRead(this.db, context.storage, this.clock, async (tx, _owner, budget) =>
        readSchoolOriginAdmissionOn(
          tx,
          { identity, authCreatedAtUTC6: context.authCreatedAtUTC6 },
          {
            before: async () => {
              context.assertCurrent()
              await budget(context.validUntil)
              context.assertCurrent()
            },
            after: () => {
              context.assertCurrent()
            },
          },
        ),
      ),
    )
    if (!admitted) throw new SchoolOriginProfileNotAdmittedError()
    context.assertCurrent()
  }

  /**
   * Revisão do C3b: a mesma conferência pela sessão do perfil da leitura da aula (o contexto de
   * armazenamento que a autorização da aula capturou), para o servidor dizer ao player se o
   * escritor canônico já guarda. Só lê; o perfil de outra origem responde `false`.
   */
  async admitted(context: AccountSessionLearningStorageContext) {
    if (context.kind !== 'learner_profile') return false
    const scope = context.scope
    if (scope.identity.creatorAccountSnapshotId !== null || !scope.authCreatedAtUTC6) return false
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(this.db, context, this.clock, async (tx, _owner, budget) =>
        readSchoolOriginAdmissionOn(
          tx,
          { identity: scope.identity, authCreatedAtUTC6: scope.authCreatedAtUTC6 },
          {
            before: () => budget(),
            after: () => {},
          },
        ),
      ),
    )
  }
}
