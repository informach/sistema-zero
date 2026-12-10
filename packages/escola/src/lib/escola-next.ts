import { ESCOLA_PROTECTED_PREFIXES } from './escola-menu'

const ORIGIN = 'http://escola.invalid'

/**
 * O destino depois de entrar (`?next=` que o proxy e as páginas mandam ao login). Puro: o login,
 * o formulário e as páginas decidem por aqui.
 *
 * Só caminho INTERNO da área logada do Escola (anti open-redirect): uma barra só no começo, sem
 * barra invertida nem caractere de controle, na mesma origem depois de normalizado, e na raiz ou
 * numa área do menu (os mesmos prefixos que o proxy protege). Fora disso, `null`: a pessoa vai
 * para a primeira tela da função.
 */
export function safeEscolaNext(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string' || raw.length > 512) return null
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return null
  if (/\p{Cc}/u.test(raw)) return null
  let url: URL
  try {
    url = new URL(raw, ORIGIN)
  } catch {
    return null
  }
  if (url.origin !== ORIGIN) return null
  const { pathname, search } = url
  const inside =
    pathname === '/' ||
    ESCOLA_PROTECTED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  return inside ? `${pathname}${search}` : null
}

/** O login levando o destino, quando ele vale e não é a própria raiz. */
export function escolaLoginHref(next: string | null | undefined): string {
  const safe = safeEscolaNext(next)
  return safe && safe !== '/' ? `/login?next=${encodeURIComponent(safe)}` : '/login'
}
