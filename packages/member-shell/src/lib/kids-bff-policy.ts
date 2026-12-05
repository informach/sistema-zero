import { type KidsSessionClaim, normalizePolicyPath } from '@sistemazero/core/security'

/**
 * Rotas que dispensam a prova da sessão do documento (`x-sz-session`) e valem para os DOIS
 * públicos. O beacon de erro de cliente sai também do `global-error` e de páginas sem a meta
 * da sessão; recusado, o erro da área dos pais nunca chegava ao Sentry. A mesma origem
 * continua obrigatória (anti-CSRF do proxy).
 */
export function kidsBffRouteSkipsSessionProof(rawPath: string, method: string): boolean {
  return method === 'POST' && normalizePolicyPath(rawPath) === '/api/client-error'
}

/** Superfície HTTP do app. Também cobre handlers que usam serviços por HMAC. */
export function kidsMayUseBff(
  kids: KidsSessionClaim,
  rawPath: string,
  method: string,
  subject: string,
): boolean {
  // Caminho canônico, como no Gateway: `//` e `%xx` não podem mudar de área.
  const pathname = normalizePolicyPath(rawPath)
  if (!pathname) return false
  if (kidsBffRouteSkipsSessionProof(pathname, method)) return true
  // Lote K: o tablet da escola (`/api/escola/*`) não usa a sessão do Kids: cada handler confere o
  // aparelho e a sessão do crachá nos cookies próprios. Uma sessão do Kids esquecida no navegador
  // não abre nem fecha nada lá.
  if (
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/api/study/') ||
    pathname.startsWith('/api/escola/') ||
    pathname === '/api/onboarding/events'
  )
    return true
  if (pathname.startsWith('/api/profiles')) {
    return kids.kind === 'parent' || (method === 'PATCH' && pathname === `/api/profiles/${subject}`)
  }
  const parentOnly =
    pathname.startsWith('/api/parents/') ||
    pathname.startsWith('/api/payments/') ||
    pathname === '/api/commerce' ||
    pathname.startsWith('/api/commerce/') ||
    pathname.startsWith('/api/helpdesk/portal/')
  // Cursos para pais (14/11/2026): a aula dos pais usa os mesmos endereços da aula da criança
  // (curso, aula, blocos, anexos, livro e as dúvidas). O members só abre curso para pais na conta.
  const parentLearning =
    /^\/api\/(members\/(courses|catalog|lessons|teacher-threads)|cursos)(\/|$)/.test(pathname)
  return kids.kind === 'parent' ? parentOnly || parentLearning : !parentOnly
}
