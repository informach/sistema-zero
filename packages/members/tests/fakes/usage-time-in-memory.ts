import { saoPauloDayKey } from '@sistemazero/core/time'
import { advanceUsageClock } from '@sistemazero/core/usage-time'
import type {
  UsageBeatInput,
  UsageTimeRepository,
} from '../../src/domain/ports/usage-time-repository.port'

/** Espelha o SQL: um relógio por perfil e os segundos por dia (teto de 86400 por dia). */
export class InMemoryUsageTimeRepository implements UsageTimeRepository {
  readonly clocks = new Map<
    string,
    { accountId: string; lastBeatAt: Date | null; lastTabId: string | null }
  >()
  /** `${userId}|${day}` → segundos. */
  readonly seconds = new Map<string, number>()
  readonly accounts = new Map<string, string>()

  async beat({ userId, accountId, now, action, tabId }: UsageBeatInput) {
    const clock = this.clocks.get(userId) ?? { accountId, lastBeatAt: null, lastTabId: null }
    const advance = advanceUsageClock(clock, now, action, tabId)
    for (const parcel of advance.parcels) {
      const key = `${userId}|${parcel.day}`
      this.seconds.set(key, Math.min(86_400, (this.seconds.get(key) ?? 0) + parcel.seconds))
      this.accounts.set(key, accountId)
    }
    this.clocks.set(userId, { accountId: clock.accountId, ...advance.next })
    return this.seconds.get(`${userId}|${saoPauloDayKey(now)}`) ?? 0
  }

  async secondsOn(userId: string, day: string) {
    return this.seconds.get(`${userId}|${day}`) ?? 0
  }

  async days(userId: string, fromDay: string, toDay: string) {
    return [...this.seconds.entries()]
      .map(([key, seconds]) => {
        const [owner, day] = key.split('|') as [string, string]
        return { owner, day, seconds }
      })
      .filter((row) => row.owner === userId && row.day >= fromDay && row.day <= toDay)
      .sort((a, b) => a.day.localeCompare(b.day))
      .map(({ day, seconds }) => ({ day, seconds }))
  }

  /** Semeia um dia já gravado (para os testes da leitura dos pais). */
  seed(userId: string, day: string, seconds: number) {
    this.seconds.set(`${userId}|${day}`, seconds)
  }
}
