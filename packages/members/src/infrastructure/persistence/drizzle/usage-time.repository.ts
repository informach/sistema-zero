import { saoPauloDayKey } from '@sistemazero/core/time'
import { advanceUsageClock } from '@sistemazero/core/usage-time'
import { and, asc, between, eq, inArray, sql } from 'drizzle-orm'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type {
  UsageBeatInput,
  UsageTimeRepository,
} from '../../../domain/ports/usage-time-repository.port'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import type { Database } from './db'
import { registerKidsProfileOn } from './kids-journey.repository'
import { withLearningStorageWrite } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { usageTimeClocks, usageTimeDays } from './schema'
import { initializeEmptySubjectDomainOn } from './subject-domain-origin'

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

  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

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
        const balances =
          (await this.db.transaction((tx) => this.applyBeats(tx, batch))) ??
          (await this.startClock(batch))
        for (const [i, { done }] of batch.entries()) done.resolve(balances[i]!)
      } catch (error) {
        for (const { done } of batch) done.reject(error)
      }
    }
    this.waiting.delete(key)
  }

  // Não ocupar uma conexão nem manter locks enquanto o Auth confirma a sessão.
  // Na volta, a ordem canônica de travas precede a segunda leitura do relógio.
  private async startClock(batch: PendingBeat[]) {
    const { firstClock, userId } = batch[0]!.input
    if (!firstClock) throw new LearningIdentityUnavailableError()
    const context = await firstClock()
    const { identity } = context
    if (identity.kind !== 'learner_profile' || identity.profileId !== userId)
      throw new LearningIdentityUnavailableError()
    return withPrivateLearningStorage(() =>
      withLearningStorageWrite(
        this.db,
        context.storage,
        this.clock,
        async (tx, _identity, _at, budget) => {
          await qualifyCreationSubjectGeneration(tx, context, true, budget, 'usage_time')
          await initializeEmptySubjectDomainOn(tx, context, 'usage_time', budget)
          await registerKidsProfileOn(
            tx,
            { userId, accountId: identity.creatorAccountSnapshotId },
            budget,
          )
          await budget()
          const balances = await this.applyBeats(tx, batch, true)
          context.assertCurrent()
          if (!balances) throw new LearningIdentityUnavailableError()
          return balances
        },
      ),
    )
  }

  // null pede a primeira abertura autenticada. undefined exige recalcular sob trava.
  private async singleBeat(
    tx: Transaction,
    { userId, accountId, now, action, tabId }: UsageBeatInput,
  ) {
    // FOR UPDATE gera WAL até quando uma pausa repetida não muda nada.
    // Para um evento isolado leia relógio e saldo no mesmo snapshot. A própria
    // atualização condicional trava o relógio até o commit. Se outra réplica
    // o mudou, recalcule sob trava antes de somar qualquer segundo.

    const day = saoPauloDayKey(now)
    const [current] = await tx
      .select({
        lastBeatAt: usageTimeClocks.lastBeatAt,
        lastTabId: usageTimeClocks.lastTabId,
        revision: sql<string>`${usageTimeClocks}.xmin::text`,
        seconds: usageTimeDays.seconds,
      })
      .from(usageTimeClocks)
      .leftJoin(
        usageTimeDays,
        and(eq(usageTimeDays.userId, usageTimeClocks.userId), eq(usageTimeDays.day, day)),
      )
      .where(eq(usageTimeClocks.userId, userId))
    if (!current) return null
    const { next, parcels } = advanceUsageClock(current, now, action, tabId)
    if (
      !parcels.length &&
      current.lastTabId === next.lastTabId &&
      current.lastBeatAt?.getTime() === next.lastBeatAt?.getTime()
    )
      return [current.seconds ?? 0]
    // A virada de dia usa a mesma soma por data do lote.
    if (!parcels.length || (parcels.length === 1 && parcels[0]!.day === day)) {
      const [won] = await tx
        .update(usageTimeClocks)
        .set({ ...next, updatedAt: now })
        .where(and(eq(usageTimeClocks.userId, userId), sql`xmin::text = ${current.revision}`))
        .returning({ id: usageTimeClocks.userId })

      if (!won) return undefined
      if (!parcels.length) return [current.seconds ?? 0]
      const seconds = parcels[0]!.seconds
      // No dia já iniciado, UPDATE evita a trava extra de ON CONFLICT.
      if (current.seconds !== null) {
        const [updated] = await tx
          .update(usageTimeDays)
          .set({
            seconds: sql`least(86400, ${usageTimeDays.seconds} + ${seconds})`,
            updatedAt: now,
          })
          .where(and(eq(usageTimeDays.userId, userId), eq(usageTimeDays.day, day)))
          .returning({ seconds: usageTimeDays.seconds })
        if (updated) return [updated.seconds]
      }
      // O relógio já está travado. Uma falha desfaz o avanço junto com a soma.
      await tx.insert(usageTimeDays).values({ userId, accountId, day, seconds, updatedAt: now })
      return [seconds]
    }
    return undefined
  }

  private async applyBeats(tx: Transaction, batch: PendingBeat[], admitted = false) {
    const { userId, accountId, now, action, tabId } = batch[0]!.input
    if (!admitted && batch.length === 1) {
      const result = await this.singleBeat(tx, batch[0]!.input)
      if (result !== undefined) return result
    }
    // Primeira abertura, concorrência entre réplicas ou vários eventos.
    const lockClock = () =>
      tx
        .select({ lastBeatAt: usageTimeClocks.lastBeatAt, lastTabId: usageTimeClocks.lastTabId })
        .from(usageTimeClocks)
        .where(eq(usageTimeClocks.userId, userId))
        .for('update')
    let [clock] = await lockClock()
    if (!clock && !admitted) return null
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
