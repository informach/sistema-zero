import {
  type FreeToolSelection,
  FreeToolSelectionSchema,
} from '@sistemazero/core/creations/free-tool-access'
import { isTeamRole } from '@sistemazero/core/identity'
import { asc, eq } from 'drizzle-orm'
import { FreeToolAccessUnavailableError } from '../../../domain/creations/authorized-free-tool-context'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import type { Database } from './db'
import { readFreeToolAccessFactsOn } from './free-tool-access-facts'
import type { LearningStorageSqlBudget } from './learning-storage-context'
import { entitlements } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * Depois dos locks A → perfil → quota, antes de aceitar a reserva. As matrículas
 * usam locks de linha estáveis; não cria mutex/conta C nem faz RPC sob lock.
 * Os escritores atuais de matrícula não adquirem quota de criação.
 */
export async function assertFreeToolReservationOn(
  tx: Tx,
  context: LearningCreationContext,
  input: FreeToolSelection,
  beforeSql: LearningStorageSqlBudget,
): Promise<void> {
  try {
    if (!(context instanceof LearningCreationContext)) throw new FreeToolAccessUnavailableError()
    context.assertCurrent()
    const selection = FreeToolSelectionSchema.parse(input),
      team = context.identity.kind === 'adult_account' && isTeamRole(context.currentRole)
    if (
      selection.operation !== 'reserve' ||
      (context.identity.kind === 'learner_profile' && selection.catalogAudience !== 'kids') ||
      (context.identity.kind === 'adult_account' && !team && selection.catalogAudience !== 'adult')
    )
      throw new AccessDeniedError('A seleção não autoriza reservar nesta ferramenta.')
    if (team) return
    const budget = async () => {
      context.assertCurrent()
      await beforeSql()
      context.assertCurrent()
    }
    const payer = context.financialOrigin.accountId
    if (payer !== null) {
      await budget()
      // READ COMMITTED espera uma revogação já em curso; o guard abaixo relê o
      // resultado. SHARE mantém a licença estável até COMMIT da reserva.
      await tx
        .select({ id: entitlements.id })
        .from(entitlements)
        .where(eq(entitlements.userId, payer))
        .orderBy(asc(entitlements.id))
        .for('share')
    }
    const facts = await readFreeToolAccessFactsOn(
      tx,
      context,
      selection,
      {
        validUntil: context.validUntil,
        assertCurrent: () => context.assertCurrent(),
      },
      budget,
    )
    if (facts.nextChangeAt !== null) context.restrictUntil(facts.nextChangeAt)
    context.assertCurrent()
    if (!facts.licenseOwned || !facts.journeyAllowed || facts.dailyLimitReached)
      throw new AccessDeniedError('Seu acesso atual não permite reservar nesta ferramenta.')
  } catch (error) {
    if (error instanceof AccessDeniedError || error instanceof FreeToolAccessUnavailableError)
      throw error
    throw new FreeToolAccessUnavailableError()
  }
}
