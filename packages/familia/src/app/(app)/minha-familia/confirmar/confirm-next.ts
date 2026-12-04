import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/** Áreas que pedem a confirmação: Minha família e a Conta (a mensalidade, em Compras). */
const CONFIRM_ROOTS = [FAMILIA_ROUTES.minhaFamilia, FAMILIA_ROUTES.conta] as const

/**
 * Para onde voltar depois de confirmar: só caminhos internos de Minha família ou da Conta (nada
 * de outro site, `//`, barra invertida ou da própria página de confirmar). O resto volta ao Resumo.
 */
export function safeConfirmNext(value: string | undefined | null): string {
  const fallback = FAMILIA_ROUTES.minhaFamilia
  if (!value || value.length > 512 || value.includes('\\') || value.startsWith('//'))
    return fallback
  const root = CONFIRM_ROOTS.find((item) => value.startsWith(item))
  if (!root) return fallback
  const rest = value.slice(root.length)
  if (rest && !/^[/?#]/.test(rest)) return fallback
  if (root === fallback && /^\/confirmar(?:[/?#]|$)/.test(rest)) return fallback
  return value
}
