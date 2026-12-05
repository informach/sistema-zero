import {
  AI_PROVIDERS,
  AI_USES,
  type AiProviderSpend,
  type AiSettingsView,
  type AiSpendView,
  type AiUse,
  linkLabel,
} from '@sistemazero/ai-contracts'
import type { CurrentAiAdminAuthority } from '../domain/current-admin-authority'
import { creditPeriod } from '../domain/period'
import type { CallLedger, PauseStore, ProviderPeriod } from '../domain/ports'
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

  async settingsView(authority: CurrentAiAdminAuthority): Promise<AiSettingsView> {
    authority.assertFor('settings_read', {})
    return this.view(authority)
  }
  private async view(authority: CurrentAiAdminAuthority): Promise<AiSettingsView> {
    const snap = await this.deps.settings.current(authority)
    const usable = this.deps.settings.usableChains(snap.settings)
    const view: AiSettingsView = {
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
      version: snap.version,
    }
    authority.assertCurrent()
    return view
  }

  async saveSettings(
    input: unknown,
    updatedBy: string,
    expectedVersion: number,
    authority: CurrentAiAdminAuthority,
  ): Promise<AiSettingsView> {
    await this.deps.settings.save(input, updatedBy, expectedVersion, authority)
    return this.view(authority)
  }

  async spendView(authority: CurrentAiAdminAuthority): Promise<AiSpendView> {
    authority.assertFor('spend_read', {})
    const { settings } = await this.deps.settings.current(authority)
    const keys = this.deps.settings.keys()
    const now = this.now()
    const pauses = new Map(
      (await this.deps.pauses.active(now, authority)).map((p) => [p.provider, p]),
    )
    const providers: AiProviderSpend[] = []
    const periods: ProviderPeriod[] = []
    for (const provider of AI_PROVIDERS) {
      const conf = settings.providers[provider]
      const period = creditPeriod(now, conf.creditResetDay)
      periods.push({ provider, ...period })
      const totals = await this.deps.ledger.totals(provider, period.start, period.end, authority)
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
        unknownCostCalls: totals.unknownCostCalls,
      })
    }
    const rows = await this.deps.ledger.byUse(periods, authority)
    authority.assertCurrent()
    const view: AiSpendView = {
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
    authority.assertCurrent()
    return view
  }
}
