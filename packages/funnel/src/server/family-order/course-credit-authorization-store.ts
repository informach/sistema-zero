import { randomUUID } from 'node:crypto'
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import { courseCreditAuthorizations } from '../../db/schema'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import {
  type CourseCreditAuthorization,
  type CourseCreditAuthorizations,
  FamilyOrderConflictError,
} from './ports'

type Row = typeof courseCreditAuthorizations.$inferSelect

function view(row: Row): CourseCreditAuthorization {
  return {
    id: row.id,
    familyId: row.familyId,
    sourcePaymentId: row.sourcePaymentId,
    ownerAccountId: row.ownerAccountId,
    granteeAccountId: row.granteeAccountId,
    grantedAt: row.grantedAt.toISOString(),
  }
}

const live = isNull(courseCreditAuthorizations.revokedAt)

/**
 * Autorizações do titular no schema do funil. Dar e trocar disputam a trava da família + curso
 * (transação curta), e o índice único parcial garante uma viva por família e curso.
 */
export function createCourseCreditAuthorizationStore(db: Database): CourseCreditAuthorizations {
  type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
  const write = <T>(
    authority: CurrentFamilyAccountAuthority | undefined,
    work: (tx: Tx, budget: () => Promise<void>) => Promise<T>,
  ) => (authority ? authority.write(db, work) : db.transaction((tx) => work(tx, async () => {})))
  return {
    async live(familyId, paymentIds) {
      if (!paymentIds.length) return []
      const rows = await db
        .select()
        .from(courseCreditAuthorizations)
        .where(
          and(
            live,
            eq(courseCreditAuthorizations.familyId, familyId),
            inArray(courseCreditAuthorizations.sourcePaymentId, [...paymentIds]),
          ),
        )
      return rows.map(view)
    },

    async ofOwner(ownerAccountId, authority) {
      authority?.assertAccount(ownerAccountId)
      const read = async (reader: Pick<Database, 'select'>, beforeSql: () => Promise<void>) => {
        await beforeSql()
        const rows = await reader
          .select()
          .from(courseCreditAuthorizations)
          .where(and(live, eq(courseCreditAuthorizations.ownerAccountId, ownerAccountId)))
          .orderBy(desc(courseCreditAuthorizations.grantedAt), desc(courseCreditAuthorizations.id))
          .limit(50)
        return rows.map(view)
      }
      return authority ? authority.read(db, read) : read(db, async () => {})
    },

    async grant(input, authority) {
      authority?.assertAccount(input.ownerAccountId)
      authority?.assertFor('course-credit-authorize', { sourcePaymentId: input.sourcePaymentId })
      return write(authority, async (tx, beforeSql) => {
        // Mesma ordem de trava da aceitação do pedido: nenhuma leitura velha de consentimento
        // pode atravessar uma revogação/troca já confirmada e virar pedido autorizado.
        await beforeSql()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`family-order:${input.familyId}`}, 0))`,
        )
        await beforeSql()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`course-credit-authorization:${input.familyId}:${input.sourcePaymentId}`}, 0))`,
        )
        await beforeSql()
        const [current] = await tx
          .select()
          .from(courseCreditAuthorizations)
          .where(
            and(
              live,
              eq(courseCreditAuthorizations.familyId, input.familyId),
              eq(courseCreditAuthorizations.sourcePaymentId, input.sourcePaymentId),
            ),
          )
          .for('update')
        if (current && current.ownerAccountId !== input.ownerAccountId)
          throw new FamilyOrderConflictError('Este curso já tem outra autorização na família.')
        if (current && current.granteeAccountId === input.granteeAccountId)
          return { authorization: view(current), created: false }
        // O instante do pedido pode anteceder uma concessão que venceu a fila do pool/lock.
        // A escrita registra o instante efetivo, sem revogação anterior à própria concessão.
        const effectiveAt = sql`greatest(clock_timestamp(), ${input.now.toISOString()}::timestamptz, ${current?.grantedAt.toISOString() ?? null}::timestamptz)`
        if (current) {
          await beforeSql()
          await tx
            .update(courseCreditAuthorizations)
            .set({ revokedAt: effectiveAt })
            .where(eq(courseCreditAuthorizations.id, current.id))
        }
        await beforeSql()
        const [row] = await tx
          .insert(courseCreditAuthorizations)
          .values({
            id: randomUUID(),
            familyId: input.familyId,
            sourcePaymentId: input.sourcePaymentId,
            ownerAccountId: input.ownerAccountId,
            granteeAccountId: input.granteeAccountId,
            grantedAt: effectiveAt,
          })
          .returning()
        if (!row) throw new Error('A autorização do crédito do curso não foi gravada.')
        return { authorization: view(row), created: true }
      })
    },

    async revoke(input, authority) {
      authority?.assertAccount(input.ownerAccountId)
      authority?.assertFor('course-credit-authorization-revoke', {
        sourcePaymentId: input.sourcePaymentId,
      })
      return write(authority, async (tx, beforeSql) => {
        await beforeSql()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`family-order:${input.familyId}`}, 0))`,
        )
        await beforeSql()
        const rows = await tx
          .update(courseCreditAuthorizations)
          .set({
            revokedAt: sql`greatest(clock_timestamp(), ${input.now.toISOString()}::timestamptz, ${courseCreditAuthorizations.grantedAt})`,
          })
          .where(
            and(
              live,
              eq(courseCreditAuthorizations.familyId, input.familyId),
              eq(courseCreditAuthorizations.sourcePaymentId, input.sourcePaymentId),
              eq(courseCreditAuthorizations.ownerAccountId, input.ownerAccountId),
            ),
          )
          .returning({ id: courseCreditAuthorizations.id })
        return rows.length > 0
      })
    },
  }
}
