import type { AiProvider, AiSettings } from '@sistemazero/ai-contracts'
import { and, eq, gt, gte, lt, or, sql } from 'drizzle-orm'
import {
  AiAdminAuthorityUnavailableError,
  type CurrentAiAdminAuthority,
} from '../../../domain/current-admin-authority'
import type {
  CallLedger,
  PauseStore,
  ProviderPause,
  ProviderPeriod,
  ProviderPeriodTotals,
  ReserveInput,
  ReserveResult,
  SettingsRecord,
  SettingsStore,
  SettleInput,
  UseTotalsRow,
} from '../../../domain/ports'
import { assertMicroUsd } from '../../../domain/prices'
import { AiSettingsConflictError } from '../../../domain/settings-conflict'
import { aiAdminBeforeSql, aiAdminFinalGuard, aiAdminRead } from './admin-authority-transaction'
import type { Database } from './db'
import { calls, providerPauses, settings } from './schema'

function num(value: unknown): number {
  const n = Number(value)
  if (value === null || value === undefined) throw new Error('Contador de IA indisponível')
  assertMicroUsd(n)
  return n
}

// Chamada que pode ter custado e cujo valor ninguém soube (modelo sem preço que respondeu sem uso
// informado, ou tempo esgotado num elo sem estimativa). Com teto ligado, segura novas reservas do
// fornecedor no período (não dá para provar que cabe). No Admin, aparece como contagem
// (`unknownCostCalls`) e entra no gasto como zero; a página nunca quebra por causa dela.
const unknownCost = sql`(${calls.status} in ('uncertain','reserved') and ${calls.estimateMicroUsd}=0) or (${calls.status}='confirmed' and ${calls.actualMicroUsd} is null)`

export class DrizzleCallLedger implements CallLedger {
  constructor(private readonly db: Database) {}

  async reserve(input: ReserveInput): Promise<ReserveResult> {
    assertMicroUsd(input.estimateMicroUsd)
    if (input.limitMicroUsd !== null) assertMicroUsd(input.limitMicroUsd)
    if (
      ![input.periodStart, input.periodEnd, input.expiresAt].every((date) =>
        Number.isFinite(date.getTime()),
      ) ||
      input.periodStart >= input.periodEnd
    )
      throw new Error('Período de IA inválido')
    return this.db.transaction(async (tx) => {
      // Settlement and reservation share the same order, including unlimited accounts.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${`ai-provider:${input.provider}`}))`,
      )
      const [clock] = await tx.execute<{ nowMs: number }>(
        sql`select (extract(epoch from clock_timestamp())*1000)::float8 as "nowMs"`,
      )
      if (!clock || !Number.isFinite(clock.nowMs))
        throw new Error('Relógio do contador indisponível')
      if (
        clock.nowMs < input.periodStart.getTime() ||
        clock.nowMs >= input.periodEnd.getTime() ||
        clock.nowMs >= input.expiresAt.getTime()
      )
        return { reserved: false }
      if (input.limitMicroUsd !== null && input.funding === 'platform') {
        // Uma trava por fornecedor: duas réplicas não passam juntas do teto.
        // Reserva vencida (réplica que caiu no meio) passa a contar como incerta.
        await tx
          .update(calls)
          .set({ status: 'uncertain', settledAt: sql`clock_timestamp()` })
          .where(
            and(
              eq(calls.provider, input.provider),
              eq(calls.status, 'reserved'),
              lt(calls.expiresAt, sql`clock_timestamp()`),
            ),
          )
        const [row] = await tx
          .select({
            spent: sql<string>`coalesce(sum(case
              when ${calls.status} = 'confirmed' then coalesce(${calls.actualMicroUsd}, ${calls.estimateMicroUsd})
              when ${calls.status} in ('uncertain', 'reserved') then ${calls.estimateMicroUsd}
              else 0 end), 0)`,
            unknown: sql<string>`count(*) filter(where ${unknownCost})`,
          })
          .from(calls)
          .where(
            and(
              eq(calls.provider, input.provider),
              eq(calls.funding, 'platform'),
              gte(calls.createdAt, input.periodStart),
              lt(calls.createdAt, input.periodEnd),
            ),
          )
        if (num(row?.unknown) > 0 || num(row?.spent) + input.estimateMicroUsd > input.limitMicroUsd)
          return { reserved: false }
      }

      const [created] = await tx
        .insert(calls)
        .values({
          use: input.use,
          consumer: input.consumer.slice(0, 32),
          funding: input.funding,
          provider: input.provider,
          model: input.model.slice(0, 160),
          status: 'reserved',
          createdAt: sql`clock_timestamp()`,
          estimateMicroUsd: input.estimateMicroUsd,
          expiresAt: input.expiresAt,
        })
        .returning({ id: calls.id })
      if (!created) throw new Error('reserva não gravada')
      return { reserved: true, callId: created.id }
    })
  }

  async settle(input: SettleInput): Promise<void> {
    if (
      (input.status === 'confirmed' && input.actualMicroUsd === null) ||
      (input.status === 'rejected' && input.actualMicroUsd !== 0) ||
      (input.status === 'uncertain' && input.actualMicroUsd !== null)
    )
      throw new Error('Resultado monetário de IA inválido')
    if (input.actualMicroUsd !== null) assertMicroUsd(input.actualMicroUsd)
    await this.db.transaction(async (tx) => {
      const [initial] = await tx
        .select({ provider: calls.provider })
        .from(calls)
        .where(eq(calls.id, input.callId))
      if (!initial) throw new Error('Reserva de IA não encontrada')
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${`ai-provider:${initial.provider}`}))`,
      )
      const [current] = await tx
        .select()
        .from(calls)
        .where(eq(calls.id, input.callId))
        .for('update')
      if (!current) throw new Error('Reserva de IA não encontrada')
      const durationMs = Math.min(2_147_483_647, Math.max(0, Math.round(input.durationMs)))
      const exact =
        current.status === input.status &&
        current.actualMicroUsd === input.actualMicroUsd &&
        current.estimated === input.estimated &&
        current.inputTokens === input.inputTokens &&
        current.outputTokens === input.outputTokens &&
        current.generationId === input.generationId &&
        current.reason === input.reason &&
        current.durationMs === durationMs
      if (exact) return
      const expiredOnly =
        current.status === 'uncertain' &&
        current.actualMicroUsd === null &&
        current.durationMs === null &&
        current.reason === null
      if (current.status !== 'reserved' && !expiredOnly)
        throw new Error('Resultado de IA já encerrado')
      await tx
        .update(calls)
        .set({
          status: input.status,
          actualMicroUsd: input.actualMicroUsd,
          estimated: input.estimated,
          inputTokens: input.inputTokens,
          outputTokens: input.outputTokens,
          generationId: input.generationId,
          reason: input.reason,
          durationMs,
          settledAt: sql`clock_timestamp()`,
        })
        .where(eq(calls.id, input.callId))
    })
  }

  async totals(
    provider: AiProvider,
    periodStart: Date,
    periodEnd: Date,
    authority?: CurrentAiAdminAuthority,
  ): Promise<ProviderPeriodTotals> {
    return aiAdminRead(this.db, authority, async (tx, before) => {
      await before()
      const [row] = await tx
        .select({
          confirmed: sql<string>`coalesce(sum(case when ${calls.status} = 'confirmed' then coalesce(${calls.actualMicroUsd}, ${calls.estimateMicroUsd}) else 0 end), 0)`,
          uncertain: sql<string>`coalesce(sum(case when ${calls.status} = 'uncertain' or (${calls.status} = 'reserved' and ${calls.expiresAt} <= statement_timestamp()) then ${calls.estimateMicroUsd} else 0 end), 0)`,
          reserved: sql<string>`coalesce(sum(case when ${calls.status} = 'reserved' and ${calls.expiresAt} > statement_timestamp() then ${calls.estimateMicroUsd} else 0 end), 0)`,
          calls: sql<string>`count(*) filter (where ${calls.status} <> 'rejected')`,
          unknown: sql<string>`count(*) filter(where ${unknownCost})`,
        })
        .from(calls)
        .where(
          and(
            eq(calls.provider, provider),
            eq(calls.funding, 'platform'),
            gte(calls.createdAt, periodStart),
            lt(calls.createdAt, periodEnd),
          ),
        )
      return {
        confirmedMicroUsd: num(row?.confirmed),
        uncertainMicroUsd: num(row?.uncertain),
        reservedMicroUsd: num(row?.reserved),
        calls: num(row?.calls),
        unknownCostCalls: num(row?.unknown),
      }
    })
  }

  async byUse(
    periods: readonly ProviderPeriod[],
    authority?: CurrentAiAdminAuthority,
  ): Promise<UseTotalsRow[]> {
    authority?.assertCurrent()
    if (!periods.length) return []
    return aiAdminRead(this.db, authority, async (tx, before) => {
      await before()
      const rows = await tx
        .select({
          use: calls.use,
          provider: calls.provider,
          model: calls.model,
          calls: sql<string>`count(*) filter (where ${calls.status} in ('confirmed', 'uncertain') or (${calls.status}='reserved' and ${calls.expiresAt}<=statement_timestamp()))`,
          failures: sql<string>`count(*) filter (where ${calls.status} = 'rejected' or ${calls.reason} is not null)`,
          spent: sql<string>`coalesce(sum(case
          when ${calls.status} = 'confirmed' then coalesce(${calls.actualMicroUsd}, ${calls.estimateMicroUsd})
          when ${calls.status} = 'uncertain' or (${calls.status}='reserved' and ${calls.expiresAt}<=statement_timestamp()) then ${calls.estimateMicroUsd}
          else 0 end), 0)`,
        })
        .from(calls)
        .where(
          and(
            or(
              ...periods.map((period) =>
                and(
                  eq(calls.provider, period.provider),
                  gte(calls.createdAt, period.start),
                  lt(calls.createdAt, period.end),
                ),
              ),
            ),
            eq(calls.funding, 'platform'),
          ),
        )
        .groupBy(calls.use, calls.provider, calls.model)
      return rows.map((r) => ({
        use: r.use,
        provider: r.provider,
        model: r.model,
        calls: num(r.calls),
        failures: num(r.failures),
        spentMicroUsd: num(r.spent),
      }))
    })
  }
}

export class DrizzlePauseStore implements PauseStore {
  constructor(private readonly db: Database) {}

  async active(now: Date, authority?: CurrentAiAdminAuthority): Promise<ProviderPause[]> {
    return aiAdminRead(this.db, authority, async (tx, before) => {
      await before()
      const rows = await tx.select().from(providerPauses).where(gt(providerPauses.until, now))
      return rows.map((r) => ({
        provider: r.provider as AiProvider,
        until: r.until,
        reason: r.reason as ProviderPause['reason'],
      }))
    })
  }

  async pause(pause: ProviderPause): Promise<void> {
    await this.db
      .insert(providerPauses)
      .values({ provider: pause.provider, until: pause.until, reason: pause.reason })
      .onConflictDoUpdate({
        target: providerPauses.provider,
        set: {
          until: sql`greatest(${providerPauses.until},${pause.until.toISOString()}::timestamptz)`,
          reason: sql`case when ${pause.until.toISOString()}::timestamptz >= ${providerPauses.until} then ${pause.reason} else ${providerPauses.reason} end`,
          updatedAt: sql`clock_timestamp()`,
        },
      })
  }
}

export class DrizzleSettingsStore implements SettingsStore {
  constructor(private readonly db: Database) {}

  async read(authority?: CurrentAiAdminAuthority): Promise<SettingsRecord | null> {
    return aiAdminRead(this.db, authority, async (tx, before) => {
      await before()
      const [row] = await tx.select().from(settings).where(eq(settings.id, 1))
      return row
        ? {
            document: row.document,
            updatedAt: row.updatedAt,
            updatedBy: row.updatedBy,
            version: row.version,
          }
        : null
    })
  }

  async write(
    document: AiSettings,
    updatedBy: string,
    expectedVersion: number,
    authority: CurrentAiAdminAuthority,
  ): Promise<SettingsRecord> {
    authority.assertFor('settings_write', { settings: document, expectedVersion }, updatedBy)
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0)
      throw new Error('Versão de configuração inválida')
    try {
      const result = await this.db.transaction(async (tx) => {
        const before = () => aiAdminBeforeSql(tx, authority)
        await before()
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext('ai-settings-global'))`)
        await before()
        const [current] = await tx
          .select({ version: settings.version })
          .from(settings)
          .where(eq(settings.id, 1))
          .for('update')
        if ((current?.version ?? 0) !== expectedVersion)
          throw new AiSettingsConflictError('A configuração mudou. Recarregue antes de salvar.')
        if (expectedVersion >= 2_147_483_647)
          throw new AiSettingsConflictError(
            'A versão da configuração precisa de revisão operacional.',
          )
        await before()
        const [row] = await tx
          .insert(settings)
          .values({ id: 1, document, updatedBy, version: expectedVersion + 1 })
          .onConflictDoUpdate({
            target: settings.id,
            set: {
              document,
              updatedBy,
              updatedAt: sql`clock_timestamp()`,
              version: expectedVersion + 1,
            },
          })
          .returning()
        if (!row) throw new Error('configuração não gravada')
        await before()
        await tx.execute(sql`set constraints all immediate`)
        authority.assertFor('settings_write', { settings: document, expectedVersion }, updatedBy)
        await aiAdminFinalGuard(tx, authority)
        return {
          document: row.document,
          updatedAt: row.updatedAt,
          updatedBy: row.updatedBy,
          version: row.version,
        }
      })
      authority.assertCurrent()
      return result
    } catch (error) {
      if (error instanceof AiSettingsConflictError) throw error
      throw new AiAdminAuthorityUnavailableError()
    }
  }
}
