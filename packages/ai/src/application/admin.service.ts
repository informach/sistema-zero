import {
  AI_PROVIDERS,
  AI_USES,
  type AiProviderSpend,
  type AiSettingsView,
  type AiSpendView,
  type AiUse,
  linkLabel,
} from '@sistemazero/ai-contracts'
import { creditPeriod } from '../domain/period'
import type { CallLedger, PauseStore } from '../domain/ports'
import { microToUsd } from '../domain/prices'
import type { SettingsService } from './settings.service'

const USES = new Set<string>(AI_USES)

/** Leituras e gravação da página IA do Admin. */
export class AdminService {
  constructor(
    private readonly deps: {
      settings: SettingsService
      ledger: CallLedger
      pauses: PauseStore
      now?: () => Date
    },
  ) {}

  private now(): Date {
    return this.deps.now?.() ?? new Date()
  }

  async settingsView(): Promise<AiSettingsView> {
    const snap = await this.deps.settings.current()
    const usable = this.deps.settings.usableChains(snap.settings)
    return {
      settings: snap.settings,
      defaults: this.deps.settings.defaults(),
      prices: this.deps.settings.prices(snap.settings),
      chains: Object.fromEntries(AI_USES.map((u) => [u, usable[u].map(linkLabel)])) as Record<
        AiUse,
        string[]
      >,
      envModels: this.deps.settings.envModelsView(),
      keys: this.deps.settings.keys(),
      updatedAt: snap.updatedAt?.toISOString() ?? null,
      updatedBy: snap.updatedBy,
    }
  }

  async saveSettings(input: unknown, updatedBy: string): Promise<AiSettingsView> {
    await this.deps.settings.save(input, updatedBy)
    return this.settingsView()
  }

  async spendView(): Promise<AiSpendView> {
    const { settings } = await this.deps.settings.current()
    const keys = this.deps.settings.keys()
    const now = this.now()
    const pauses = new Map((await this.deps.pauses.active(now)).map((p) => [p.provider, p]))
    const providers: AiProviderSpend[] = []
    let earliest = now
    for (const provider of AI_PROVIDERS) {
      const conf = settings.providers[provider]
      const period = creditPeriod(now, conf.creditResetDay)
      if (period.start < earliest) earliest = period.start
      const totals = await this.deps.ledger.totals(provider, period.start, period.end)
      const pause = pauses.get(provider)
      providers.push({
        provider,
        hasKey: keys[provider],
        enabled: conf.enabled,
        periodStart: period.start.toISOString(),
        periodEnd: period.end.toISOString(),
        confirmedUsd: microToUsd(totals.confirmedMicroUsd),
        uncertainUsd: microToUsd(totals.uncertainMicroUsd),
        reservedUsd: microToUsd(totals.reservedMicroUsd),
        limitUsd: conf.monthlyLimitUsd,
        pausedUntil: pause?.until.toISOString() ?? null,
        pauseReason: pause?.reason ?? null,
        calls: totals.calls,
      })
    }
    const rows = await this.deps.ledger.byUse(earliest)
    return {
      providers,
      byUse: rows
        .filter((r) => USES.has(r.use) && (AI_PROVIDERS as readonly string[]).includes(r.provider))
        .map((r) => ({
          use: r.use as AiUse,
          provider: r.provider as AiProviderSpend['provider'],
          model: r.model,
          calls: r.calls,
          failures: r.failures,
          spentUsd: microToUsd(r.spentMicroUsd),
        }))
        .sort((a, b) => b.spentUsd - a.spentUsd),
    }
  }
}
