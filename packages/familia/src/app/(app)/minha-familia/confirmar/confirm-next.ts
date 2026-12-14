import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/** Áreas que pedem a confirmação: Minha família e a Conta (a mensalidade, em Compras). */
const CONFIRM_ROOTS = [FAMILIA_ROUTES.minhaFamilia, FAMILIA_ROUTES.conta] as const

/**
 * Para onde voltar depois de confirmar: só caminhos internos de Minha família ou da Conta (nada
 * de outro site, `//`, barra invertida ou da própria página de confirmar). O resto volta ao Resumo.
 */
export function safeConfirmNext(value: unknown): string {
  const fallback = FAMILIA_ROUTES.minhaFamilia
  if (
    typeof value !== 'string' ||
    value.length > 512 ||
    value.includes('\\') ||
    value.startsWith('//')
  )
    return fallback
  if (/[\r\n\t]/.test(value)) return fallback
  const path = value.split(/[?#]/, 1)[0] ?? ''
  if (/%(?:2e|2f|5c)/i.test(path) || path.split('/').some((part) => part === '.' || part === '..'))
    return fallback
  const root = CONFIRM_ROOTS.find((item) => value.startsWith(item))
  if (!root) return fallback
  const rest = value.slice(root.length)
  if (rest && !/^[/?#]/.test(rest)) return fallback
  if (root === fallback && /^\/confirmar(?:[/?#]|$)/.test(rest)) return fallback
  return value
}
