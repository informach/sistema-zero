import { saoPauloDayKey } from '@sistemazero/core/time'
import { advanceUsageClock } from '@sistemazero/core/usage-time'
import { and, asc, between, eq, inArray, sql } from 'drizzle-orm'
import type {
  UsageBeatInput,
  UsageTimeRepository,
} from '../../../domain/ports/usage-time-repository.port'
import type { Database } from './db'
import { usageTimeClocks, usageTimeDays } from './schema'

/** Mesma leitura por perfil/dia, sem batimento ou materialização. */
export async function readUsageSecondsOn(
  db: Pick<Database, 'select'>,
  userId: string,
  day: string,
) {
  const [row] = await db
    .select({ seconds: usageTimeDays.seconds })
    .from(usageTimeDays)
    .where(and(eq(usageTimeDays.userId, userId), eq(usageTimeDays.day, day)))
    .limit(1)
  return row?.seconds ?? 0
}

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type PendingBeat = {
  input: UsageBeatInput
  done: ReturnType<typeof Promise.withResolvers<number>>
}

const MAX_BEATS_PER_TRANSACTION = 8

export class DrizzleUsageTimeRepository implements UsageTimeRepository {
  private readonly waiting = new Map<string, PendingBeat[]>()

  constructor(private readonly db: Database) {}

  // A trava no Postgres continua valendo entre réplicas. No mesmo processo, várias abas
  // não precisam ocupar o pool inteiro esperando a mesma linha durante um commit lento.
  beat(input: UsageBeatInput) {
    const key = `${input.accountId}:${input.userId}`
    const done = Promise.withResolvers<number>()
    const queue = this.waiting.get(key)
    const item = { input, done }
    if (queue) queue.push(item)
    else {
      const first = [item]
      this.waiting.set(key, first)
      void this.drain(key, first)
    }
    return done.promise
  }

  // Sem janela de espera. Só juntamos o que já chegou durante a transação anterior.
  // Cada evento mantém sua hora, aba, ação e saldo. Ninguém recebe sucesso antes do commit.
  private async drain(key: string, queue: PendingBeat[]) {
    while (queue.length) {
      const batch = queue.splice(0, MAX_BEATS_PER_TRANSACTION)
      try {
        const balances = await this.db.transaction((tx) => this.applyBeats(tx, batch))
        for (const [i, { done }] of batch.entries()) done.resolve(balances[i]!)
      } catch (error) {
        for (const { done } of batch) done.reject(error)
      }
    }
    this.waiting.delete(key)
  }

  private async applyBeats(tx: Transaction, batch: PendingBeat[]) {
    const { userId, accountId, now, action, tabId } = batch[0]!.input
    // No fluxo normal o relógio já existe. Trave a linha antes de calcular a
    // parcela. Na primeira abertura, só quem criou a linha é dono do instante inicial.
    const lockClock = () =>
      tx
        .select({ lastBeatAt: usageTimeClocks.lastBeatAt, lastTabId: usageTimeClocks.lastTabId })
        .from(usageTimeClocks)
        .where(eq(usageTimeClocks.userId, userId))
        .for('update')
    let [clock] = await lockClock()
    if (!clock) {
      const { next } = advanceUsageClock(null, now, action, tabId)
      const [created] = await tx
        .insert(usageTimeClocks)
        .values({ userId, accountId, ...next, updatedAt: now })
        .onConflictDoNothing()
        .returning({ userId: usageTimeClocks.userId })
      if (created && batch.length === 1)
        return [await readUsageSecondsOn(tx, userId, saoPauloDayKey(now))]
      // Outra aba ganhou a corrida. O INSERT esperou por ela e agora podemos ler seu cursor.
      clock = (await lockClock())[0]
      if (!clock) throw new Error('Não foi possível ler o relógio de uso.')
    }
    // A linha travada acima serializa também com outras réplicas. Simule em ordem e
    // guarde o incremento acumulado de cada resposta, mesmo se a aba parar ou virar o dia.
    let cursor = clock
    let changedAt: Date | undefined
    const increments = new Map<string, { seconds: number; updatedAt: Date }>()
    const snapshots = batch.map(({ input }) => {
      const { next, parcels } = advanceUsageClock(cursor, input.now, input.action, input.tabId)
      if (
        next.lastTabId !== cursor.lastTabId ||
        next.lastBeatAt?.getTime() !== cursor.lastBeatAt?.getTime()
      )
        changedAt = input.now
      cursor = next
      for (const { day, seconds } of parcels) {
        increments.set(day, {
          seconds: (increments.get(day)?.seconds ?? 0) + seconds,
          updatedAt: input.now,
        })
      }
      const day = saoPauloDayKey(input.now)
      return { day, extra: increments.get(day)?.seconds ?? 0 }
    })
    // Uma leitura só para conhecer os saldos ANTES do lote. Subtrair do resultado
    // do INSERT perderia informação quando um dia chegasse ao teto de 86400 s.
    // No caso usual (uma parcela hoje), RETURNING já traz a única resposta.
    const useReturning = snapshots.length === 1 && snapshots[0]!.extra > 0
    const totals = new Map<string, number>()
    if (!useReturning) {
      const days = [...new Set(snapshots.map(({ day }) => day))]
      const before = await tx
        .select({ day: usageTimeDays.day, seconds: usageTimeDays.seconds })
        .from(usageTimeDays)
        .where(and(eq(usageTimeDays.userId, userId), inArray(usageTimeDays.day, days)))
      for (const row of before) totals.set(row.day, row.seconds)
    }
    if (increments.size) {
      const after = await tx
        .insert(usageTimeDays)
        .values([...increments].map(([day, value]) => ({ userId, accountId, day, ...value })))
        .onConflictDoUpdate({
          target: [usageTimeDays.userId, usageTimeDays.day],
          set: {
            seconds: sql`least(86400, ${usageTimeDays.seconds} + excluded.seconds)`,
            updatedAt: sql`excluded.updated_at`,
          },
        })
        .returning({ day: usageTimeDays.day, seconds: usageTimeDays.seconds })
      if (useReturning) for (const row of after) totals.set(row.day, row.seconds)
    }
    if (
      changedAt &&
      (cursor.lastTabId !== clock.lastTabId ||
        cursor.lastBeatAt?.getTime() !== clock.lastBeatAt?.getTime())
    ) {
      await tx
        .update(usageTimeClocks)
        .set({ ...cursor, updatedAt: changedAt })
        .where(eq(usageTimeClocks.userId, userId))
    }
    return snapshots.map(({ day, extra }) =>
      Math.min(86400, (totals.get(day) ?? 0) + (useReturning ? 0 : extra)),
    )
  }

  async secondsOn(userId: string, day: string) {
    return readUsageSecondsOn(this.db, userId, day)
  }

  async days(userId: string, fromDay: string, toDay: string) {
    return this.db
      .select({ day: usageTimeDays.day, seconds: usageTimeDays.seconds })
      .from(usageTimeDays)
      .where(and(eq(usageTimeDays.userId, userId), between(usageTimeDays.day, fromDay, toDay)))
      .orderBy(asc(usageTimeDays.day))
  }
}
