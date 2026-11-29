import {
  buildClassicShellPage,
  CLASSIC_SHELL_PATH,
  classicShellHeaders,
  classicShellUrlFromEnv,
  parseClassicShellParentOrigins,
} from '@sistemazero/core/studio/classic-shell'

/** A página pública fixa usa o mesmo caminho do Worker; só sua origem muda. */
export const CLASSIC_SHELL_HOST_PATH = CLASSIC_SHELL_PATH

/** Escolha de entrega do host. Não participa dos contratos imutáveis do executor. */
export function classicShellUrlForHost(
  env: Record<string, string | undefined>,
  userAgent = '',
): string | null {
  const remote = classicShellUrlFromEnv(env)
  if (!remote) return null
  // WebKit recusa Element.focus em frames de outra origem sem interação anterior.
  // iOS CriOS/FxiOS também usam essa engine; nenhum isolamento de CPU é prometido ali.
  const webkit =
    /AppleWebKit/i.test(userAgent) && !/(?:Chrome|Chromium|Edg|OPR)\/|Android/i.test(userAgent)
  return webkit ? CLASSIC_SHELL_HOST_PATH : remote
}

/** Política só da página fixa confiável; nunca aplicar ao host ou ao documento autoral. */
export function classicShellHostHeaders(): Record<string, string> {
  return {
    ...classicShellHeaders([]),
    'content-security-policy': "frame-ancestors 'self'",
    'cross-origin-resource-policy': 'same-origin',
    'x-frame-options': 'SAMEORIGIN',
  }
}

/**
 * Entrega os mesmos bytes do Core, sem ler sessão, projeto ou corpo da requisição.
 * O proxy TLS do host já usa forwarded-host/proto; valores não canônicos são recusados.
 */
export function classicShellHostResponse(
  request: Request,
  env: Record<string, string | undefined>,
): Response {
  const headers = classicShellHostHeaders()
  if (!classicShellUrlFromEnv(env)) return new Response(null, { status: 404, headers })
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response(null, { status: 405, headers: { ...headers, allow: 'GET, HEAD' } })
  const url = new URL(request.url)
  if (url.pathname !== CLASSIC_SHELL_HOST_PATH) return new Response(null, { status: 404, headers })
  const protocol = request.headers.get('x-forwarded-proto') ?? url.protocol.slice(0, -1)
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host
  const origins = parseClassicShellParentOrigins(protocol + '://' + host)
  if (origins.length !== 1 || origins[0] !== protocol + '://' + host)
    return new Response(null, { status: 400, headers })
  return new Response(request.method === 'HEAD' ? null : buildClassicShellPage(origins), {
    headers,
  })
}
