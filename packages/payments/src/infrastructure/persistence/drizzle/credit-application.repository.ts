import { randomUUID } from 'node:crypto'
import {
  type CreditApplication,
  type CreditApplicationReceipt,
  type ReserveCreditCommand,
  ReserveCreditCommandSchema,
} from '@sistemazero/core/commerce/family-order'
import { DomainError } from '@sistemazero/core/errors'
import { and, desc, eq, sql } from 'drizzle-orm'
import type { Database } from './db'
import { creditApplications, creditLedgerEntries } from './schema'

export class CreditNotAvailableError extends DomainError {
  /** Só emitido após confirmar a decisão negativa na operação durável. */
  readonly code = 'CREDIT_RESERVATION_REFUSED'
}
export class CreditApplicationConflictError extends DomainError {
  readonly code = 'CREDIT_APPLICATION_CONFLICT'
}
export class CreditApplicationNotFoundError extends DomainError {
  readonly code = 'CREDIT_APPLICATION_NOT_FOUND'
}

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Row = typeof creditApplications.$inferSelect

function view(row: Row): CreditApplication {
  if (row.state === 'refused')
    throw new CreditApplicationConflictError(
      'Esta reserva foi recusada; crie outro pedido para tentar novamente.',
    )
  return {
    id: row.id,
    accountId: row.accountId,
    orderId: row.orderId,
    amountCents: row.amountCents,
    state: row.state,
    operationId: row.operationId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

async function lockAccount(tx: Tx, consumerId: string, accountId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`credit-account:${consumerId}:${accountId}`}, 0))`,
  )
}

/** Disponível = emitido − aplicado + revertido − reservado (as reservas não viram lançamento). */
async function available(tx: Tx, consumerId: string, accountId: string): Promise<number> {
  // A single statement observes ledger and reservations in the same PostgreSQL snapshot.
  const [balance] = await tx
    .select({
      total: sql<string>`(
        coalesce(sum(case when ${creditLedgerEntries.kind} = 'applied'
          then -${creditLedgerEntries.amountCents} else ${creditLedgerEntries.amountCents} end), 0)
        - (select coalesce(sum(${creditApplications.amountCents}), 0)
          from ${creditApplications}
          where ${creditApplications.consumerId} = ${consumerId}
            and ${creditApplications.accountId} = ${accountId}
            and ${creditApplications.state} = 'reserved')
      )::text`,
    })
    .from(creditLedgerEntries)
    .where(
      and(
        eq(creditLedgerEntries.consumerId, consumerId),
        eq(creditLedgerEntries.accountId, accountId),
      ),
    )
  const cents = Number(balance?.total ?? 0)
  if (!Number.isSafeInteger(cents))
    throw new CreditApplicationConflictError('Saldo fora do limite de centavos inteiros.')
  return cents
}

/** O crédito de uma conta como a equipe vê na ficha da família (melhoria do admin). */
export interface AccountCreditSummary {
  accountId: string
  /**
   * O que a família pode usar agora em cada origem do crédito (o mesmo cálculo do checkout:
   * gerado − usado + devolvido − reservado). Cada origem é um saldo separado.
   */
  balances: { consumerId: string; availableCents: number; reservedCents: number }[]
  entries: {
    kind: 'issued' | 'applied' | 'reversed'
    amountCents: number
    reference: string
    createdAt: string
  }[]
  applications: {
    orderId: string
    amountCents: number
    state: 'reserved' | 'applied' | 'released' | 'reversed' | 'refused'
    createdAt: string
  }[]
}

/**
 * Aplicação de crédito (P1-05). Tudo serializado por conta e idempotente por operação: repetir o
 * mesmo comando devolve o mesmo recibo; outro comando na mesma operação conflita.
 */
export class DrizzleCreditApplicationRepository {
  constructor(private readonly db: Database) {}

  /** Leitura da equipe: saldo por origem e últimos movimentos de crédito de uma conta. */
  async accountSummary(accountId: string): Promise<AccountCreditSummary> {
    const [ledger, reserved, entries, applications] = await Promise.all([
      this.db
        .select({
          consumerId: creditLedgerEntries.consumerId,
          cents: sql<string>`coalesce(sum(case when ${creditLedgerEntries.kind} = 'applied' then -${creditLedgerEntries.amountCents} else ${creditLedgerEntries.amountCents} end), 0)::text`,
        })
        .from(creditLedgerEntries)
        .where(eq(creditLedgerEntries.accountId, accountId))
        .groupBy(creditLedgerEntries.consumerId),
      this.db
        .select({
          consumerId: creditApplications.consumerId,
          cents: sql<string>`coalesce(sum(${creditApplications.amountCents}), 0)::text`,
        })
        .from(creditApplications)
        .where(
          and(
            eq(creditApplications.accountId, accountId),
            eq(creditApplications.state, 'reserved'),
          ),
        )
        .groupBy(creditApplications.consumerId),
      this.db
        .select()
        .from(creditLedgerEntries)
        .where(eq(creditLedgerEntries.accountId, accountId))
        .orderBy(desc(creditLedgerEntries.createdAt))
        .limit(50),
      this.db
        .select()
        .from(creditApplications)
        .where(eq(creditApplications.accountId, accountId))
        .orderBy(desc(creditApplications.createdAt))
        .limit(50),
    ])
    const consumers = [...new Set([...ledger, ...reserved].map((row) => row.consumerId))].sort()
    return {
      accountId,
      balances: consumers.map((consumerId) => {
        const gross = Number(ledger.find((row) => row.consumerId === consumerId)?.cents ?? 0)
        const held = Number(reserved.find((row) => row.consumerId === consumerId)?.cents ?? 0)
        return { consumerId, availableCents: gross - held, reservedCents: held }
      }),
      entries: entries.map((row) => ({
        kind: row.kind,
        amountCents: row.amountCents,
        reference: row.reference,
        createdAt: row.createdAt.toISOString(),
      })),
      applications: applications.map((row) => ({
        orderId: row.orderId,
        amountCents: row.amountCents,
        state: row.state,
        createdAt: row.createdAt.toISOString(),
      })),
    }
  }

  /** Porta da P1-06/P1-07 (troca de plano, estorno em crédito). Não tem rota pública. */
  async issue(
    input: Readonly<{
      consumerId: string
      accountId: string
      amountCents: number
      reference: string
    }>,
    now: Date,
  ) {
    if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0)
      throw new CreditApplicationConflictError('Crédito emitido deve ser positivo.')
    await this.db.transaction(async (tx) => {
      await lockAccount(tx, input.consumerId, input.accountId)
      const [existing] = await tx
        .select()
        .from(creditLedgerEntries)
        .where(
          and(
            eq(creditLedgerEntries.consumerId, input.consumerId),
            eq(creditLedgerEntries.accountId, input.accountId),
            eq(creditLedgerEntries.kind, 'issued'),
            eq(creditLedgerEntries.reference, input.reference),
          ),
        )
      if (existing) {
        if (existing.amountCents !== input.amountCents)
          throw new CreditApplicationConflictError(
            'Esta referência de crédito já foi usada com outro valor.',
          )
        return
      }
      await tx.insert(creditLedgerEntries).values({
        id: randomUUID(),
        consumerId: input.consumerId,
        accountId: input.accountId,
        kind: 'issued',
        amountCents: input.amountCents,
        applicationId: null,
        reference: input.reference,
        createdAt: now,
      })
    })
  }

  async balance(consumerId: string, accountId: string): Promise<number> {
    return this.db.transaction((tx) => available(tx, consumerId, accountId))
  }

  async reserve(
    consumerId: string,
    input: ReserveCreditCommand,
    now: Date,
  ): Promise<CreditApplicationReceipt> {
    const command = ReserveCreditCommandSchema.parse(input)
    const receipt = await this.db.transaction(async (tx) => {
      // A operação é única inclusive se o mesmo ID chega com outra conta.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(
        ${`credit-operation:${consumerId}:${command.operationId}`}, 0))`)
      await lockAccount(tx, consumerId, command.accountId)
      const [existing] = await tx
        .select()
        .from(creditApplications)
        .where(
          and(
            eq(creditApplications.consumerId, consumerId),
            eq(creditApplications.operationId, command.operationId),
          ),
        )
      if (existing) {
        if (
          existing.accountId !== command.accountId ||
          existing.orderId !== command.orderId ||
          existing.amountCents !== command.amountCents
        )
          throw new CreditApplicationConflictError('Esta operação já foi usada com outro pedido.')
        if (existing.state === 'refused') return null
        return {
          application: view(existing),
          availableCents: await available(tx, consumerId, command.accountId),
        }
      }
      const free = await available(tx, consumerId, command.accountId)
      const refused = free < command.amountCents
      const [row] = await tx
        .insert(creditApplications)
        .values({
          id: randomUUID(),
          consumerId,
          accountId: command.accountId,
          orderId: command.orderId,
          amountCents: command.amountCents,
          state: refused ? 'refused' : 'reserved',
          operationId: command.operationId,
          createdAt: now,
          updatedAt: now,
        })
        .returning()
      if (!row) throw new CreditApplicationConflictError('Reserva não gravada.')
      if (refused) return null
      return { application: view(row), availableCents: free - command.amountCents }
    })
    // Lançar dentro da transação apagaria a recusa e permitiria outra decisão no retry.
    if (!receipt) throw new CreditNotAvailableError('Crédito insuficiente para este pedido.')
    return receipt
  }

  /** Aplicar e liberar são terminais e idempotentes; aplicar grava o lançamento no razão. */
  async transition(
    consumerId: string,
    applicationId: string,
    target: 'applied' | 'released',
    now: Date,
  ): Promise<CreditApplicationReceipt> {
    return this.db.transaction(async (tx) => {
      const [found] = await tx
        .select()
        .from(creditApplications)
        .where(
          and(
            eq(creditApplications.consumerId, consumerId),
            eq(creditApplications.id, applicationId),
          ),
        )
      if (!found) throw new CreditApplicationNotFoundError('Aplicação de crédito não encontrada.')
      await lockAccount(tx, consumerId, found.accountId)
      const [current] = await tx
        .select()
        .from(creditApplications)
        .where(eq(creditApplications.id, applicationId))
        .for('update')
      if (!current) throw new CreditApplicationNotFoundError('Aplicação de crédito não encontrada.')
      if (current.state === 'refused')
        throw new CreditApplicationConflictError(
          'Esta reserva foi recusada; crie outro pedido para tentar novamente.',
        )
      if (current.state !== target) {
        if (current.state !== 'reserved')
          throw new CreditApplicationConflictError(
            target === 'released'
              ? 'Crédito já aplicado não volta por liberação; o estorno é da P1-07.'
              : 'A reserva de crédito já foi liberada.',
          )
        if (target === 'applied')
          await tx.insert(creditLedgerEntries).values({
            id: randomUUID(),
            consumerId,
            accountId: current.accountId,
            kind: 'applied',
            amountCents: current.amountCents,
            applicationId: current.id,
            reference: `order:${current.orderId}`,
            createdAt: now,
          })
        await tx
          .update(creditApplications)
          .set({ state: target, updatedAt: now })
          .where(eq(creditApplications.id, applicationId))
      }
      const [row] = await tx
        .select()
        .from(creditApplications)
        .where(eq(creditApplications.id, applicationId))
      if (!row) throw new CreditApplicationNotFoundError('Aplicação de crédito não encontrada.')
      return {
        application: view(row),
        availableCents: await available(tx, consumerId, row.accountId),
      }
    })
  }
}
