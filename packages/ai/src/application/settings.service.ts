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
}

/**
 * Configuração efetiva: o que o Admin salvou por cima do padrão das variáveis. Fica em memória
 * por `cacheMs` (cada réplica relê o banco sozinha; mudança no Admin vale em até esse tempo).
 */
export class SettingsService {
  private snapshot: Snapshot | null = null
  private loading: Promise<Snapshot> | null = null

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

  private async load(): Promise<Snapshot> {
    const record = await this.deps.store.read()
    // Documento salvo que não valida mais (versão antiga) vira o padrão — nunca derruba a IA.
    const saved = record ? aiSettingsObjectSchema.partial().safeParse(record.document) : null
    return {
      settings: mergeSettings(this.defaults(), saved?.success ? saved.data : null),
      updatedAt: record?.updatedAt ?? null,
      updatedBy: record?.updatedBy ?? null,
      loadedAt: this.now(),
    }
  }

  async current(): Promise<Snapshot> {
    const snap = this.snapshot
    if (snap && this.now() - snap.loadedAt < this.deps.cacheMs) return snap
    if (!this.loading) {
      this.loading = this.load()
        .then((s) => {
          this.snapshot = s
          return s
        })
        .catch(() => {
          // Banco fora: segue com a última configuração conhecida (ou o padrão) e tenta de novo
          // no próximo pedido, sem guardar o padrão como se fosse o salvo.
          return (
            this.snapshot ?? {
              settings: this.defaults(),
              updatedAt: null,
              updatedBy: null,
              loadedAt: 0,
            }
          )
        })
        .finally(() => {
          this.loading = null
        })
    }
    return this.loading
  }

  async save(input: unknown, updatedBy: string): Promise<Snapshot> {
    const parsed = aiSettingsSchema.safeParse(input)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      throw new AiSettingsInvalidError(
        `Configuração inválida${issue ? ` (${issue.path.join('.')}: ${issue.message})` : ''}`,
      )
    }
    const record = await this.deps.store.write(parsed.data, updatedBy.slice(0, 120))
    const snap: Snapshot = {
      settings: mergeSettings(this.defaults(), parsed.data),
      updatedAt: record.updatedAt,
      updatedBy: record.updatedBy,
      loadedAt: this.now(),
    }
    this.snapshot = snap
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
