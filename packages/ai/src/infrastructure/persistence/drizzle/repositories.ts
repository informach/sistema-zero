import type { AiProvider, AiSettings } from '@sistemazero/ai-contracts'
import { and, eq, gt, gte, lt, sql } from 'drizzle-orm'
import type {
  CallLedger,
  PauseStore,
  ProviderPause,
  ProviderPeriodTotals,
  ReserveInput,
  ReserveResult,
  SettingsRecord,
  SettingsStore,
  SettleInput,
  UseTotalsRow,
} from '../../../domain/ports'
import type { Database } from './db'
import { calls, providerPauses, settings } from './schema'

function num(value: unknown): number {
  const n = Number(value ?? 0)
  return Number.isFinite(n) ? n : 0
}

export class DrizzleCallLedger implements CallLedger {
  constructor(private readonly db: Database) {}

  async reserve(input: ReserveInput): Promise<ReserveResult> {
    return this.db.transaction(async (tx) => {
      // Trava e soma só quando há teto (e a conta é da plataforma): sem teto, nada a disputar.
      if (input.limitMicroUsd !== null && input.funding === 'platform') {
        // Uma trava por fornecedor: duas réplicas não passam juntas do teto.
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtext(${`ai-provider:${input.provider}`}))`,
        )
        // Reserva vencida (réplica que caiu no meio) passa a contar como incerta.
        await tx
          .update(calls)
          .set({ status: 'uncertain', settledAt: sql`now()` })
          .where(
            and(
              eq(calls.provider, input.provider),
              eq(calls.status, 'reserved'),
              lt(calls.expiresAt, sql`now()`),
            ),
          )
        const [row] = await tx
          .select({
            spent: sql<string>`coalesce(sum(case
              when ${calls.status} = 'confirmed' then coalesce(${calls.actualMicroUsd}, 0)
              when ${calls.status} in ('uncertain', 'reserved') then ${calls.estimateMicroUsd}
              else 0 end), 0)`,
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
        if (num(row?.spent) + input.estimateMicroUsd > input.limitMicroUsd)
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
          estimateMicroUsd: Math.min(1_000_000_000, Math.max(0, Math.ceil(input.estimateMicroUsd))),
          expiresAt: input.expiresAt,
        })
        .returning({ id: calls.id })
      if (!created) throw new Error('reserva não gravada')
      return { reserved: true, callId: created.id }
    })
  }

  async settle(input: SettleInput): Promise<void> {
    await this.db
      .update(calls)
      .set({
        status: input.status,
        actualMicroUsd:
          input.actualMicroUsd === null
            ? null
            : Math.min(1_000_000_000, Math.max(0, input.actualMicroUsd)),
        estimated: input.estimated,
        inputTokens: input.inputTokens,
        outputTokens: input.outputTokens,
        generationId: input.generationId,
        reason: input.reason,
        durationMs: Math.min(2_147_483_647, Math.max(0, Math.round(input.durationMs))),
        settledAt: sql`now()`,
      })
      .where(eq(calls.id, input.callId))
  }

  async totals(
    provider: AiProvider,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<ProviderPeriodTotals> {
    const [row] = await this.db
      .select({
        confirmed: sql<string>`coalesce(sum(case when ${calls.status} = 'confirmed' then coalesce(${calls.actualMicroUsd}, 0) else 0 end), 0)`,
        uncertain: sql<string>`coalesce(sum(case when ${calls.status} = 'uncertain' then ${calls.estimateMicroUsd} else 0 end), 0)`,
        reserved: sql<string>`coalesce(sum(case when ${calls.status} = 'reserved' then ${calls.estimateMicroUsd} else 0 end), 0)`,
        calls: sql<string>`count(*) filter (where ${calls.status} <> 'rejected')`,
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
    }
  }

  async byUse(since: Date): Promise<UseTotalsRow[]> {
    const rows = await this.db
      .select({
        use: calls.use,
        provider: calls.provider,
        model: calls.model,
        calls: sql<string>`count(*) filter (where ${calls.status} in ('confirmed', 'uncertain'))`,
        failures: sql<string>`count(*) filter (where ${calls.status} = 'rejected' or ${calls.reason} is not null)`,
        spent: sql<string>`coalesce(sum(case
          when ${calls.status} = 'confirmed' then coalesce(${calls.actualMicroUsd}, 0)
          when ${calls.status} = 'uncertain' then ${calls.estimateMicroUsd}
          else 0 end), 0)`,
      })
      .from(calls)
      .where(and(gte(calls.createdAt, since), eq(calls.funding, 'platform')))
      .groupBy(calls.use, calls.provider, calls.model)
    return rows.map((r) => ({
      use: r.use,
      provider: r.provider,
      model: r.model,
      calls: num(r.calls),
      failures: num(r.failures),
      spentMicroUsd: num(r.spent),
    }))
  }
}

export class DrizzlePauseStore implements PauseStore {
  constructor(private readonly db: Database) {}

  async active(now: Date): Promise<ProviderPause[]> {
    const rows = await this.db.select().from(providerPauses).where(gt(providerPauses.until, now))
    return rows.map((r) => ({
      provider: r.provider as AiProvider,
      until: r.until,
      reason: r.reason as ProviderPause['reason'],
    }))
  }

  async pause(pause: ProviderPause): Promise<void> {
    await this.db
      .insert(providerPauses)
      .values({ provider: pause.provider, until: pause.until, reason: pause.reason })
      .onConflictDoUpdate({
        target: providerPauses.provider,
        set: { until: pause.until, reason: pause.reason, updatedAt: sql`now()` },
      })
  }
}

export class DrizzleSettingsStore implements SettingsStore {
  constructor(private readonly db: Database) {}

  async read(): Promise<SettingsRecord | null> {
    const [row] = await this.db.select().from(settings).where(eq(settings.id, 1))
    return row
      ? { document: row.document, updatedAt: row.updatedAt, updatedBy: row.updatedBy }
      : null
  }

  async write(document: AiSettings, updatedBy: string): Promise<SettingsRecord> {
    const [row] = await this.db
      .insert(settings)
      .values({ id: 1, document, updatedBy })
      .onConflictDoUpdate({
        target: settings.id,
        set: { document, updatedBy, updatedAt: sql`now()` },
      })
      .returning()
    if (!row) throw new Error('configuração não gravada')
    return { document: row.document, updatedAt: row.updatedAt, updatedBy: row.updatedBy }
  }
}
