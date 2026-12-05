import {
  AI_BILLED_USES,
  AI_PROVIDERS,
  type AiModelPrice,
  type AiProvider,
  type AiProviderSpend,
  type AiSettings,
  type AiUse,
} from '@sistemazero/ai-contracts'

/** Troca um fornecedor de lugar na ordem (setas da tela). */
export function moveProvider(
  order: readonly AiProvider[],
  index: number,
  direction: -1 | 1,
): AiProvider[] {
  const next = [...order]
  const target = index + direction
  if (target < 0 || target >= next.length) return next
  const item = next[index]
  const other = next[target]
  if (!item || !other) return next
  next[index] = other
  next[target] = item
  return next
}

/** Completa a ordem com os fornecedores que ficaram de fora (no fim), sem repetir. */
export function fullOrder(order: readonly AiProvider[]): AiProvider[] {
  const seen = new Set(order)
  return [...order, ...AI_PROVIDERS.filter((p) => !seen.has(p))]
}

/** Modelos com preço conhecido de um fornecedor (a lista de sugestões da tela). */
export function knownModels(prices: Record<string, AiModelPrice>, provider: AiProvider): string[] {
  const prefix = `${provider}:`
  return Object.keys(prices)
    .filter((key) => key.startsWith(prefix))
    .map((key) => key.slice(prefix.length))
    .sort((a, b) => a.localeCompare(b))
}

/**
 * Aviso de modelo sem preço: no uso que desconta das famílias (Zappy e montador), o serviço não
 * usa modelo direto sem preço conhecido (o OpenRouter informa o custo, então ele não precisa).
 */
export function missingPriceWarning(
  prices: Record<string, AiModelPrice>,
  use: AiUse,
  provider: AiProvider,
  model: string,
): string | null {
  if (!model.trim() || provider === 'openrouter') return null
  if (prices[`${provider}:${model.trim()}`]) return null
  return AI_BILLED_USES.has(use)
    ? 'Sem preço conhecido: não será usado no Estúdio. Cadastre o preço abaixo.'
    : 'Sem preço conhecido: o gasto deste modelo não entra no teto. Cadastre o preço abaixo.'
}

/** Texto do campo de modelos (até dois, o segundo é a reserva no mesmo fornecedor). */
export function modelsToText(models: string[] | null): string {
  return models === null ? '' : models.join(', ')
}

/**
 * Lê o campo de modelos: vazio = padrão das variáveis (null); "-" = não usar este fornecedor
 * neste uso ([]); senão até dois nomes separados por vírgula.
 */
export function textToModels(text: string): string[] | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  if (trimmed === '-') return []
  return trimmed
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean)
    .slice(0, 2)
}

/** Gasto que conta no teto (confirmado + não confirmado + reservado), em US$. */
export function committedUsd(spend: AiProviderSpend): number {
  return spend.confirmedUsd + spend.uncertainUsd + spend.reservedUsd
}

/** Fração do teto já usada (0 a 1); sem teto, null. */
export function limitFraction(spend: AiProviderSpend): number | null {
  if (spend.limitUsd === null) return null
  if (spend.limitUsd === 0) return 1
  return Math.min(1, committedUsd(spend) / spend.limitUsd)
}

export function formatUsd(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: value > 0 && value < 0.01 ? 4 : 2,
  })
}

/** Lê o teto digitado (vírgula ou ponto); vazio = sem teto; inválido = undefined. */
export function parseLimit(text: string): number | null | undefined {
  const trimmed = text.trim().replace(',', '.')
  if (!trimmed) return null
  const value = Number(trimmed)
  return Number.isFinite(value) && value >= 0 && value <= 100_000 ? value : undefined
}

/** Igualdade estrutural para "há mudança não salva". */
export function sameSettings(a: AiSettings, b: AiSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
