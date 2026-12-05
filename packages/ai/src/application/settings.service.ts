import {
  AI_PROVIDERS,
  AI_USES,
  type AiLink,
  type AiModelPrice,
  type AiProvider,
  type AiSettings,
  type AiUse,
  aiSettingsObjectSchema,
  aiSettingsSchema,
} from '@sistemazero/ai-contracts'
import { DomainError } from '@sistemazero/core/errors'
import type { CurrentAiAdminAuthority } from '../domain/current-admin-authority'
import type { SettingsStore } from '../domain/ports'
import { BUILTIN_PRICES, priceKey } from '../domain/prices'
import {
  configuredChain,
  defaultSettings,
  envModels,
  mergeSettings,
  type SettingsEnv,
} from '../domain/settings'

export class AiSettingsInvalidError extends DomainError {
  readonly code = 'AI_SETTINGS_INVALID'
}

interface Snapshot {
  settings: AiSettings
  updatedAt: Date | null
  updatedBy: string | null
  loadedAt: number
  version: number
}

/**
 * Configuração efetiva: o que o Admin salvou por cima do padrão das variáveis. Fica em memória
 * por `cacheMs` (cada réplica relê o banco sozinha; mudança no Admin vale em até esse tempo).
 */
export class SettingsService {
  private snapshot: Snapshot | null = null
  private loading: Promise<Snapshot> | null = null
  private writes = 0

  constructor(
    private readonly deps: {
      store: SettingsStore
      env: SettingsEnv
      keys: Record<AiProvider, boolean>
      envPrices: Record<string, AiModelPrice>
      cacheMs: number
      now?: () => number
    },
  ) {}

  private now(): number {
    return this.deps.now?.() ?? Date.now()
  }

  defaults(): AiSettings {
    return defaultSettings(this.deps.env)
  }

  private async load(authority?: CurrentAiAdminAuthority): Promise<Snapshot> {
    authority?.assertCurrent()
    const record = await this.deps.store.read(authority)
    authority?.assertCurrent()
    // Missing newly introduced uses/providers may use defaults; invalid saved limits never may.
    const savedSchema = aiSettingsObjectSchema
      .extend({
        providers: aiSettingsObjectSchema.shape.providers.partial(),
        uses: aiSettingsObjectSchema.shape.uses.partial(),
      })
      .partial()
    const saved = record ? savedSchema.safeParse(record.document) : null
    if (saved && !saved.success) throw new Error('Configuração salva de IA indisponível')
    const settings = aiSettingsSchema.safeParse(
      mergeSettings(this.defaults(), saved?.success ? saved.data : null),
    )
    if (!settings.success) throw new Error('Configuração salva de IA indisponível')
    return {
      settings: settings.data,
      updatedAt: record?.updatedAt ?? null,
      updatedBy: record?.updatedBy ?? null,
      loadedAt: this.now(),
      version: record?.version ?? 0,
    }
  }

  async current(authority?: CurrentAiAdminAuthority): Promise<Snapshot> {
    authority?.assertCurrent()
    if (authority) {
      const value = await this.load(authority)
      authority.assertCurrent()
      return value
    }
    const snap = this.snapshot
    if (snap && this.now() - snap.loadedAt < this.deps.cacheMs) return snap
    if (!this.loading) {
      this.loading = this.refresh().finally(() => {
        this.loading = null
      })
    }
    return this.loading
  }

  private async refresh(): Promise<Snapshot> {
    for (;;) {
      const version = this.writes
      const loaded = await this.load()
      if (version !== this.writes) continue
      this.snapshot = loaded
      return loaded
    }
  }

  async save(
    input: unknown,
    updatedBy: string,
    expectedVersion: number,
    authority: CurrentAiAdminAuthority,
  ): Promise<Snapshot> {
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0)
      throw new AiSettingsInvalidError('Versão de configuração inválida')
    const parsed = aiSettingsSchema.safeParse(input)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      throw new AiSettingsInvalidError(
        `Configuração inválida${issue ? ` (${issue.path.join('.')}: ${issue.message})` : ''}`,
      )
    }
    authority.assertFor('settings_write', { settings: parsed.data, expectedVersion }, updatedBy)
    const record = await this.deps.store.write(
      parsed.data,
      updatedBy.slice(0, 120),
      expectedVersion,
      authority,
    )
    const snap: Snapshot = {
      settings: mergeSettings(this.defaults(), parsed.data),
      updatedAt: record.updatedAt,
      updatedBy: record.updatedBy,
      loadedAt: this.now(),
      version: record.version,
    }
    // A read already in flight must re-read, and parallel write ACK order is not DB order.
    this.writes += 1
    this.snapshot = null
    authority.assertCurrent()
    return snap
  }

  keys(): Record<AiProvider, boolean> {
    return this.deps.keys
  }

  /** Tabela de preços efetiva: embutida < variável `AI_MODEL_PRICES` < Admin. */
  prices(settings: AiSettings): Record<string, AiModelPrice> {
    return { ...BUILTIN_PRICES, ...this.deps.envPrices, ...settings.prices }
  }

  price(settings: AiSettings, link: AiLink): AiModelPrice | undefined {
    return this.prices(settings)[priceKey(link.provider, link.model)]
  }

  /** Modelos padrão das variáveis, por uso e fornecedor (o "Padrão" da página do Admin). */
  envModelsView(): Record<AiUse, Record<AiProvider, string[]>> {
    return Object.fromEntries(
      AI_USES.map((use) => [
        use,
        Object.fromEntries(AI_PROVIDERS.map((p) => [p, envModels(this.deps.env, use, p)])),
      ]),
    ) as Record<AiUse, Record<AiProvider, string[]>>
  }

  chain(settings: AiSettings, use: AiUse): AiLink[] {
    return configuredChain(settings, this.deps.env, use)
  }

  /** Fila de cada uso cortada pelo que não muda a cada pedido: chave e liga/desliga. */
  usableChains(settings: AiSettings): Record<AiUse, AiLink[]> {
    return Object.fromEntries(
      AI_USES.map((use) => [
        use,
        this.chain(settings, use).filter(
          (l) => this.deps.keys[l.provider] && settings.providers[l.provider].enabled,
        ),
      ]),
    ) as Record<AiUse, AiLink[]>
  }
}

export function emptyProviderMap<T>(value: () => T): Record<AiProvider, T> {
  return Object.fromEntries(AI_PROVIDERS.map((p) => [p, value()])) as Record<AiProvider, T>
}
