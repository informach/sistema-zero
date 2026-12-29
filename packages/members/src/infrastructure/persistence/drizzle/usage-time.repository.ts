import { saoPauloDayKey } from '@sistemazero/core/time'
import { advanceUsageClock } from '@sistemazero/core/usage-time'
import { and, asc, between, eq, sql } from 'drizzle-orm'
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
        const balances = await this.db.transaction(async (tx) => {
          const values: number[] = []
          for (const { input } of batch) values.push(await this.applyBeat(tx, input))
          return values
        })
        for (const [i, { done }] of batch.entries()) done.resolve(balances[i]!)
      } catch (error) {
        for (const { done } of batch) done.reject(error)
      }
    }
    this.waiting.delete(key)
  }

  private async applyBeat(
    tx: Transaction,
    { userId, accountId, now, action, tabId }: UsageBeatInput,
  ) {
    const day = saoPauloDayKey(now)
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
      if (created) return readUsageSecondsOn(tx, userId, day)
      // Outra aba ganhou a corrida. O INSERT esperou por ela e agora podemos ler seu cursor.
      clock = (await lockClock())[0]
      if (!clock) throw new Error('Não foi possível ler o relógio de uso.')
    }
    const advance = advanceUsageClock(clock, now, action, tabId)
    let today: number | undefined
    for (const parcel of advance.parcels) {
      const [total] = await tx
        .insert(usageTimeDays)
        .values({ userId, accountId, day: parcel.day, seconds: parcel.seconds, updatedAt: now })
        .onConflictDoUpdate({
          target: [usageTimeDays.userId, usageTimeDays.day],
          set: {
            seconds: sql`least(86400, ${usageTimeDays.seconds} + ${parcel.seconds})`,
            updatedAt: now,
          },
        })
        .returning({ seconds: usageTimeDays.seconds })
      if (parcel.day === day) today = total?.seconds
    }
    if (
      advance.next.lastTabId !== clock.lastTabId ||
      advance.next.lastBeatAt?.getTime() !== clock.lastBeatAt?.getTime()
    ) {
      await tx
        .update(usageTimeClocks)
        .set({ ...advance.next, updatedAt: now })
        .where(eq(usageTimeClocks.userId, userId))
    }
    // Sem parcela hoje (inclusive na virada do dia), ainda precisamos do saldo de hoje.
    return today ?? readUsageSecondsOn(tx, userId, day)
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
