import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sql } from 'drizzle-orm'
import type { CreationSubjectErasureReceipt } from '../../../domain/creations/creation-subject-erasure'
import { eraseCanonicalSubjectCreationsOn } from './creation-subject-erasure'
import {
  learnerProfileErasureFences,
  legacyCreationErasureIntents,
} from './creation-subject-erasure.schema'
import type { Database } from './db'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Budget = () => Promise<void>

/** O teto do CHECK `legacy_creation_erasure_intents_scope_ck` (a borda aceita até 51 ids). */
export const LEGACY_CREATION_ERASURE_MAX_USERS = 64

/**
 * Virada, lote V2: os donos (`user_id`) das linhas V1 da conta, nas seis tabelas do gatilho 0219 e
 * nas cópias da galeria. A purga apaga essas linhas por `account_id`, então um perfil que o Auth
 * não listou também precisa do apagamento do sujeito e da retirada das pastas dele.
 */
export async function readLegacyCreationOwners(
  tx: Pick<Database, 'execute'>,
  accountId: string,
): Promise<string[]> {
  const rows = await tx.execute<{ id: string }>(sql`select distinct owner::text as id from (
    select user_id as owner from members.creations where account_id=${accountId}::uuid
    union select user_id from members.creation_inventory_floors where account_id=${accountId}::uuid
    union select user_id from members.studio_sealed_heads where account_id=${accountId}::uuid
    union select user_id from members.studio_sealed_objects where account_id=${accountId}::uuid
    union select user_id from members.pinta_causal_units where account_id=${accountId}::uuid
    union select user_id from members.pinta_causal_objects where account_id=${accountId}::uuid
    union select user_id from members.gallery_copy_attempts where account_id=${accountId}::uuid
  ) owners order by 1`)
  return rows.map((row) => row.id)
}

/**
 * O teto da intenção da purga: a conta mais os donos, sem repetição. Lote V3b: a mesma régua que a
 * gravação da intenção usa e que a conferência prévia da exclusão chama (sem cópia). Devolve os
 * ids normalizados e ordenados.
 */
export function assertLegacyCreationErasureOwnerLimit(
  accountIdInput: string,
  userIdsInput: readonly string[],
) {
  const accountId = IdentityUuidSchema.parse(accountIdInput)
  const userIds = [
    ...new Set([accountId, ...userIdsInput.map((id) => IdentityUuidSchema.parse(id))]),
  ].sort()
  if (userIds.length > LEGACY_CREATION_ERASURE_MAX_USERS)
    throw new Error('Perfis demais na purga das criações.')
  return { accountId, userIds }
}

/**
 * Virada, lote V2: grava (ou repete) a intenção de apagamento V1 da purga da conta NESTA
 * transação. Fora do `legacy`, o gatilho 0219 (por comando) só deixa passar um DELETE V1 com uma
 * intenção da transação atual, e o gatilho por linha da custom `legacy_creation_erasure_guard` só
 * aceita a linha que ela cobre (`account_id` da conta ou `user_id` entre os `user_ids`). A mesma
 * operação (a segunda purga, depois do prazo) reaproveita a linha com a transação nova e os ids
 * desta chamada. Só SQL; quem chama já segura as travas da conta.
 */
export async function recordLegacyCreationErasureIntent(
  tx: Tx,
  input: { operationId: string; accountId: string; userIds: readonly string[]; now: Date },
  beforeSql: Budget,
) {
  const { accountId, userIds } = assertLegacyCreationErasureOwnerLimit(
    input.accountId,
    input.userIds,
  )
  await beforeSql()
  await tx
    .insert(legacyCreationErasureIntents)
    .values({
      operationId: input.operationId,
      scope: 'account_purge',
      accountId,
      userIds,
      createdAt: input.now,
      updatedAt: input.now,
    })
    .onConflictDoUpdate({
      target: legacyCreationErasureIntents.operationId,
      set: {
        userIds,
        transactionId: sql`pg_current_xact_id()::text`,
        updatedAt: input.now,
      },
      // A operação é da conta: outra conta com o mesmo id de operação não reaproveita a linha.
      setWhere: sql`${legacyCreationErasureIntents.accountId}=${accountId}::uuid and ${legacyCreationErasureIntents.scope}='account_purge'`,
    })
  await beforeSql()
  const [row] = await tx.execute<{ ok: boolean }>(
    sql`select exists(select 1 from ${legacyCreationErasureIntents} where ${legacyCreationErasureIntents.operationId}=${input.operationId}::uuid and ${legacyCreationErasureIntents.accountId}=${accountId}::uuid and ${legacyCreationErasureIntents.transactionId}=pg_current_xact_id()::text) as ok`,
  )
  if (row?.ok !== true) throw new Error('Intenção de apagamento das criações não confere.')
}

/**
 * Virada, lote V2: as criações da conta purgada nos dois armazenamentos, em qualquer modo da
 * fonte. Reaproveita o apagamento de um sujeito (peça 1) para cada sujeito que a purga cobre: o
 * adulto (`adult_account` da conta) e cada perfil (`learner_profile`, inclusive o perfil-padrão
 * legado com o id da conta). A purga já recusou perfil canônico
 * (`assertLegacyPurgeHasNoCanonicalLearners`): todo perfil aqui é só legado, então a cerca dele é
 * `learner_profile_erasure_fences` (gravada aqui, sob as travas que quem chama já segura) e o
 * criador vai nulo. O adulto já está cercado pela cerca da conta (`account_deletion_fences`).
 *
 * Pré-condições (quem chama, `DrizzleUserDataPurgeRepository`): travas `members-account` da conta
 * → `learner-profile` de cada id → `creation-quota` de cada id, em ordem; a cerca da conta gravada.
 * Os ids: a lista do Auth mais os donos de linha V1 da conta (`readLegacyCreationOwners`).
 * O apagamento de cada sujeito toma as mesmas travas de novo (reentrantes), na mesma ordem.
 *
 * Cada sujeito ganha a linha de `creation_subject_erasures` (recibo e retirada dos prefixos V1 e
 * canônicos, com a geração da aula quando há âncora). A intenção da purga (gravada antes) cobre o
 * resto dos DELETEs V1 da purga (as linhas com `account_id` da conta de perfis que a lista não
 * trouxe). Devolve os recibos, na ordem dos sujeitos.
 */
export async function eraseAccountCreationsOn(
  tx: Tx,
  input: { operationId: string; accountId: string; userIds: readonly string[]; now: Date },
  beforeSql: Budget,
): Promise<CreationSubjectErasureReceipt[]> {
  const accountId = IdentityUuidSchema.parse(input.accountId)
  const owners = [
    ...new Set([accountId, ...input.userIds.map((id) => IdentityUuidSchema.parse(id))]),
  ].sort()
  await recordLegacyCreationErasureIntent(tx, { ...input, accountId, userIds: owners }, beforeSql)
  for (const profileId of owners) {
    await beforeSql()
    await tx
      .insert(learnerProfileErasureFences)
      .values({ profileId, operationId: input.operationId, fencedAt: input.now })
      .onConflictDoNothing()
  }
  const receipts: CreationSubjectErasureReceipt[] = []
  for (const profileId of owners)
    receipts.push(
      await eraseCanonicalSubjectCreationsOn(
        tx,
        { kind: 'learner_profile', profileId, creatorAccountSnapshotId: null },
        beforeSql,
        { now: input.now, accountIds: [accountId] },
      ),
    )
  receipts.push(
    await eraseCanonicalSubjectCreationsOn(tx, { kind: 'adult_account', accountId }, beforeSql, {
      now: input.now,
      accountIds: [accountId],
    }),
  )
  return receipts
}
