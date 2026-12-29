import {
  AI_PROVIDERS,
  AI_USES,
  type AiLink,
  type AiProvider,
  type AiSettings,
  type AiUse,
  type AiUseSettings,
} from '@sistemazero/ai-contracts'

/** O que o serviço sabe das variáveis de ambiente para montar a configuração padrão. */
export interface SettingsEnv {
  defaultOrder: AiProvider[]
  /** Slug do OpenRouter de cada uso (já resolvido pelo encadeamento de antes). */
  slugs: Record<AiUse, string[]>
  limits: Record<AiProvider, number | null>
  resetDays: Record<AiProvider, number>
}

/**
 * Nome do modelo no fornecedor direto a partir do slug do OpenRouter. `openai/gpt-4.1` →
 * `gpt-4.1`; `anthropic/claude-sonnet-4.5` → `claude-sonnet-4-5` (a Anthropic usa hífen na
 * versão). Slug de outro dono (ou apelido `~…`) não tem equivalente direto.
 */
export function directModel(slug: string, provider: 'openai' | 'anthropic'): string | null {
  const [owner, name] = slug.split('/', 2)
  if (!name || owner !== provider) return null
  if (provider === 'openai') return name
  return /^claude-[a-z]+-\d+(\.\d+)?$/.test(name) ? name.replace('.', '-') : null
}

/** Modelos padrão (das variáveis) de um fornecedor num uso. */
export function envModels(env: SettingsEnv, use: AiUse, provider: AiProvider): string[] {
  const slugs = env.slugs[use]
  if (provider === 'openrouter') return [...slugs]
  return slugs.map((s) => directModel(s, provider)).filter((m): m is string => m !== null)
}

const emptyUse = (): AiUseSettings => ({
  order: null,
  models: { openai: null, anthropic: null, openrouter: null },
})

/** A configuração que vale sem nada salvo no Admin. */
export function defaultSettings(env: SettingsEnv): AiSettings {
  return {
    providers: Object.fromEntries(
      AI_PROVIDERS.map((p) => [
        p,
        { enabled: true, monthlyLimitUsd: env.limits[p], creditResetDay: env.resetDays[p] },
      ]),
    ) as AiSettings['providers'],
    defaultOrder: [...env.defaultOrder],
    uses: Object.fromEntries(AI_USES.map((u) => [u, emptyUse()])) as AiSettings['uses'],
    prices: {},
  }
}

/**
 * Junta o que foi salvo no Admin com o padrão: o salvo vence; uso ou fornecedor que não existia
 * quando salvaram (versão nova do serviço) cai no padrão.
 */
export type SavedSettings = Partial<Omit<AiSettings, 'providers' | 'uses'>> & {
  providers?: Partial<AiSettings['providers']>
  uses?: Partial<AiSettings['uses']>
}
export function mergeSettings(defaults: AiSettings, saved: SavedSettings | null): AiSettings {
  if (!saved) return defaults
  return {
    providers: Object.fromEntries(
      AI_PROVIDERS.map((p) => [p, saved.providers?.[p] ?? defaults.providers[p]]),
    ) as AiSettings['providers'],
    defaultOrder: saved.defaultOrder?.length ? saved.defaultOrder : defaults.defaultOrder,
    uses: Object.fromEntries(
      AI_USES.map((u) => [u, saved.uses?.[u] ?? defaults.uses[u]]),
    ) as AiSettings['uses'],
    prices: saved.prices ?? {},
  }
}

/**
 * Fila configurada de um uso (antes de cortar o que está indisponível agora): ordem do uso (ou a
 * padrão) × modelos de cada fornecedor (os do Admin ou os das variáveis).
 */
export function configuredChain(settings: AiSettings, env: SettingsEnv, use: AiUse): AiLink[] {
  const useSettings = settings.uses[use]
  const order = useSettings.order ?? settings.defaultOrder
  const links: AiLink[] = []
  for (const provider of order) {
    const models = useSettings.models[provider] ?? envModels(env, use, provider)
    for (const model of models) links.push({ provider, model })
  }
  return links
}
