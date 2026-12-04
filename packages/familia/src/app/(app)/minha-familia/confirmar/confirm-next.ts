import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/**
 * Para onde voltar depois de confirmar: só caminhos internos da área da família (nada de outro
 * site, `//`, barra invertida ou da própria página de confirmar). O resto volta ao Resumo.
 */
export function safeConfirmNext(value: string | undefined | null): string {
  const fallback = FAMILIA_ROUTES.minhaFamilia
  if (!value || value.length > 512) return fallback
  if (!value.startsWith(`${fallback}`) || value.includes('\\') || value.startsWith('//'))
    return fallback
  const rest = value.slice(fallback.length)
  if (rest && !/^[/?#]/.test(rest)) return fallback
  if (/^\/confirmar(?:[/?#]|$)/.test(rest)) return fallback
  return value
}
